(() => {
  const artWidth = 700;
  const artHeight = (artWidth * 2) / 3;

  function streamPoint(pour, progress, shift) {
    const t = progress;
    const a = 1 - t;
    return [
      a * a * pour.start[0] +
        2 * a * t * pour.bend[0] +
        t * t * pour.end[0] +
        shift,
      a * a * pour.start[1] + 2 * a * t * pour.bend[1] + t * t * pour.end[1],
    ];
  }

  function runningLiquid(ctx, time, pour, speed, bands) {
    // Short ribbons of changing copper run down the painted stream.
    for (let i = 0; i < bands; i++) {
      const p = (i / bands + time * speed) % 1;
      const reach = 0.025 + 0.05 * ((i % 3) / 2);
      const wiggle = pour.width * 0.16 * Math.sin(p * 12 + time * 3);
      const a = streamPoint(pour, p, wiggle);
      const b = streamPoint(pour, Math.min(1, p + reach), -wiggle);
      ctx.globalAlpha = Math.min(1, p * 13, (1 - p) * 13) * 0.78;
      ctx.strokeStyle = i % 3 === 0 ? "#633120" : "#f3ac54";
      ctx.lineWidth = pour.width * (0.27 + 0.26 * Math.sin(Math.PI * p));
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.stroke();
    }
  }

  function crema(ctx, time, pour) {
    const [x, y] = pour.end;
    for (let i = 0; i < 4; i++) {
      const p = (time * 0.58 + i / 4) % 1;
      const radius = 2.5 + p * pour.surface;
      const angle = i * 1.7 + p * 0.7;
      const opacity = Math.sin(Math.PI * p) * (1 - p);
      ctx.globalAlpha = opacity * 0.78;
      ctx.lineWidth = 0.9 + 0.7 * (1 - p);
      ctx.strokeStyle = i % 2 ? "#ffe0a0" : "#aa551e";
      ctx.beginPath();
      ctx.ellipse(
        x + p * 1.8,
        y + 0.45 * p,
        radius,
        radius * 0.155,
        -0.015,
        angle,
        angle + 4.6,
      );
      ctx.stroke();
    }
    // A trace of light foam curls back towards the impact point.
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffe7a4";
    ctx.beginPath();
    const wobble = 2.2 * Math.sin(time * 1.8);
    ctx.moveTo(x - 1, y + 1);
    ctx.bezierCurveTo(
      x + 7 + wobble,
      y + 2,
      x + 17,
      y - 1.7,
      x + 11 + wobble,
      y - 2.4,
    );
    ctx.stroke();
  }

  function makeShaker(shakeImage) {
    let shakeLayer = null;
    let foamLayer = null;
    function prepareShakeLayer() {
      if (shakeLayer || !shakeImage?.naturalWidth) return;

      // Follow the outer sleeve, both wrists and the tin. The inner contour
      // leaves the wedge of bar between the two arms attached to the room.
      const silhouette = new Path2D(
        "M -18 192 Q 15 224 28 246 Q 35 256 36 278 L 60 284 " +
          "Q 79 264 105 262 Q 165 218 212 167 Q 224 153 230 100 L 235 65 " +
          "Q 238 56 250 49 L 280 25 Q 291 18 307 19 L 323 17 Q 333 17 341 22 " +
          "Q 355 25 352 33 Q 364 38 358 47 L 353 53 Q 367 65 383 95 " +
          "L 438 175 Q 444 176 446 184 L 484 278 Q 489 262 498 275 " +
          "L 511 290 Q 521 307 524 319 Q 527 328 516 338 L 512 350 " +
          "Q 514 358 504 370 L 496 387 Q 495 399 482 405 " +
          "Q 466 413 414 420 Q 383 428 347 454 L 318 480 L -18 480 Z " +
          "M 151 373 Q 166 364 164 349 Q 190 309 215 262 Q 239 213 258 187 " +
          "Q 280 177 285 144 L 289 122 Q 292 146 303 173 L 325 230 " +
          "Q 324 235 327 242 Q 348 284 375 323 Q 368 327 368 341 L 367 361 " +
          "Q 332 386 270 394 L 259 395 Q 223 367 196 382 L 169 396 " +
          "Q 162 383 151 378 Z",
      );
      const layer = document.createElement("canvas");
      layer.width = Math.ceil(shakeImage.naturalWidth * 0.8);
      layer.height = shakeImage.naturalHeight;
      const paint = layer.getContext("2d");
      if (!paint) return;
      paint.scale(shakeImage.naturalWidth / artWidth, layer.height / artHeight);
      paint.fill(silhouette, "evenodd");
      paint.lineJoin = "round";
      // A skirt of neighboring paint covers the part of the original pose
      // vacated on each stroke. Its feather dies out before the café props.
      for (const [width, opacity] of [
        [44, 0.12],
        [36, 0.28],
        [30, 0.55],
        [24, 1],
      ]) {
        paint.lineWidth = width;
        paint.globalAlpha = opacity;
        paint.stroke(silhouette);
      }
      paint.globalAlpha = 1;
      paint.globalCompositeOperation = "source-in";
      paint.drawImage(shakeImage, 0, 0, artWidth, artHeight);
      shakeLayer = layer;

      // Keep the liquid and ice on their own small feathered layer. The foam
      // lags the wrists as the bartender reverses each stroke.
      foamLayer = document.createElement("canvas");
      foamLayer.width = 132;
      foamLayer.height = 92;
      const foam = foamLayer.getContext("2d");
      const pixels = shakeImage.naturalWidth / artWidth;
      foam.drawImage(
        shakeImage,
        291 * pixels,
        113 * pixels,
        132 * pixels,
        92 * pixels,
        0,
        0,
        132,
        92,
      );
      foam.globalCompositeOperation = "destination-in";
      foam.fill(
        new Path2D(
          "M 7 24 L 30 6 L 59 11 L 91 9 L 120 52 L 117 65 L 56 86 L 22 66 Z",
        ),
      );
      foam.translate(65, 42);
      foam.scale(62, 37);
      const edge = foam.createRadialGradient(0, 0, 0.47, 0, 0, 1);
      edge.addColorStop(0, "#000");
      edge.addColorStop(1, "transparent");
      foam.fillStyle = edge;
      foam.fillRect(-1.2, -1.2, 2.4, 2.4);
    }

    function drawShaker(ctx, time, width, height) {
      ctx.scale(width / artWidth, height / artHeight);
      prepareShakeLayer();
      if (!shakeLayer) return;
      // Two strokes into the tin, a moment at rest, then repeat.
      const phase = Math.min(1, (time % 1.96) / 1.14);
      const envelope = Math.sin(Math.PI * phase);
      const swing = envelope * Math.sin(4 * Math.PI * phase);
      const slosh = envelope * Math.cos(4 * Math.PI * phase - 0.28);
      if (Math.abs(swing) + Math.abs(slosh) < 0.001) return;
      ctx.translate(72 - 4.4 * swing, 340 - 0.7 * swing);
      ctx.rotate(-0.025 * swing);
      ctx.translate(-72, -340);
      ctx.globalAlpha = Math.min(1, time / 0.35);
      const layerWidth =
        (artWidth * shakeLayer.width) / shakeImage.naturalWidth;
      ctx.drawImage(shakeLayer, 0, 0, layerWidth, artHeight);
      ctx.save();
      ctx.translate(354 - 0.7 * slosh, 155 + 1.8 * slosh);
      ctx.rotate(0.021 * slosh);
      ctx.drawImage(foamLayer, -63, -42);
      ctx.restore();

      ctx.fillStyle = "#fff1bb";
      for (const [x, y, turn] of [
        [328, 43, 1],
        [417, 184, -1],
      ]) {
        const glow = Math.max(0, swing * turn) ** 2;
        if (glow < 0.02) continue;
        ctx.globalAlpha = glow * 0.66;
        const r = 1.3 + glow * 3.2;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x + 0.5, y - 1, x + r * 0.65, y);
        ctx.quadraticCurveTo(x + 0.5, y + 1, x, y + r);
        ctx.quadraticCurveTo(x - 0.5, y + 1, x - r * 0.65, y);
        ctx.quadraticCurveTo(x - 0.5, y - 1, x, y - r);
        ctx.fill();
      }
    }

    return drawShaker;
  }

  const lowerPour = {
    start: [347.3, 134],
    bend: [348.3, 168],
    end: [347.5, 213],
    width: 4.6,
    surface: 36,
  };
  const upperPour = {
    start: [386, 59],
    bend: [354, 64],
    end: [347, 80],
    width: 8,
  };
  function drawServe(ctx, time, width, height) {
    ctx.scale(width / artWidth, height / artHeight);
    ctx.lineCap = "round";
    runningLiquid(ctx, time, lowerPour, 1.07, 9);
    runningLiquid(ctx, time, upperPour, 1.3, 5);
    crema(ctx, time, lowerPour);
  }

  // Only the illustrations on screen share a frame clock. Scrolling away from a
  // drawing holds its pose until the reader returns to that part of the recipe.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = new Map();
  const visible = new Set();
  let frame = 0;
  let last = null;

  function paint(scene) {
    if (!scene.width || !scene.img.complete || !scene.img.naturalWidth) return;
    const { ctx, canvas, width, height } = scene;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(canvas.width / width, canvas.height / height);
    scene.draw(ctx, scene.time, width, height);
    ctx.restore();
  }

  function tick(now) {
    if (last === null) last = now;
    const delta = now - last;
    if (delta >= 1000 / 30 - 0.7) {
      const seconds = Math.min(delta / 1000, 0.12);
      for (const scene of visible) {
        scene.time += seconds;
        paint(scene);
      }
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    last = null;
    if (visible.size && !document.hidden && !reduced.matches)
      frame = requestAnimationFrame(tick);
  }

  function resize(scene) {
    const { canvas } = scene;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    scene.width = width;
    scene.height = height;
    const density = Math.min(
      devicePixelRatio || 1,
      2,
      Math.sqrt(1500000 / Math.max(1, width * height)),
    );
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    paint(scene);
  }

  const intersection = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const scene = scenes.get(entry.target);
      if (entry.isIntersecting) visible.add(scene);
      else visible.delete(scene);
    }
    schedule();
  });
  const resizes = new ResizeObserver((entries) => {
    for (const entry of entries) resize(scenes.get(entry.target));
  });
  const painters = { ...window.cafeRecipeArt, serve: drawServe };
  for (const figure of document.querySelectorAll("figure[data-art]")) {
    const img = figure.querySelector("img");
    const canvas = figure.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const kind = figure.dataset.art;
    const draw = kind === "shake" ? makeShaker(img) : painters[kind];
    if (!ctx || !draw) continue;
    const scene = { img, canvas, ctx, draw, time: 0, width: 0, height: 0 };
    scenes.set(figure, scene);
    img.addEventListener("load", () => paint(scene));
    resizes.observe(figure);
    intersection.observe(figure);
  }
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
})();
