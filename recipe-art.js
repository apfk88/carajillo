(() => {
  function animateRecipe() {
    const canvas = document.getElementById("recipe-animation");
    const figure = canvas?.closest(".step-art");
    const ctx = canvas?.getContext("2d");
    if (!figure || !ctx) return;

    // Coordinates on the same 700 by 466.67 drawing board for all three shots.
    const artWidth = 700;
    const artHeight = (artWidth * 2) / 3;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shakeImage = document.getElementById("step-shake");
    let shakeLayer = null;
    const pours = {
      brew: {
        start: [334, 197],
        bend: [332, 243],
        end: [333, 302],
        width: 2.7,
        surface: 34,
      },
      serve: {
        start: [347.3, 134],
        bend: [348.3, 168],
        end: [347.5, 213],
        width: 4.6,
        surface: 36,
      },
    };
    let width = 0;
    let height = 0;
    let density = 1;
    let scale = 1;
    let frame = 0;
    let last = null;
    let time = 0;
    let visible = false;
    let step = figure.dataset.step;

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

    function runningLiquid(pour, speed, bands) {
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

    function crema(pour) {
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

    function cupSteam() {
      const rise = 64;
      for (let i = 0; i < 3; i++) {
        const x = 303 + i * 25;
        const y = 298 - (i === 1 ? 4 : 0);
        const ink = ctx.createLinearGradient(0, y, 0, y - rise);
        ink.addColorStop(0, "rgba(255,244,220,0)");
        ink.addColorStop(0.2, "rgba(255,244,220,0.38)");
        ink.addColorStop(0.5, "rgba(255,237,215,0.26)");
        ink.addColorStop(1, "rgba(255,237,215,0)");
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.7 + 0.25 * Math.sin(time * 1.3 + i);
        ctx.beginPath();
        const center = (p) =>
          x + p * (10 * Math.sin(5.3 * p - 1.2 * time + i) - 7);
        for (let j = 0; j <= 20; j++) {
          const p = j / 20;
          const px = center(p) + 0.5 + 1.8 * p;
          if (!j) ctx.moveTo(px, y);
          else ctx.lineTo(px, y - p * rise);
        }
        for (let j = 20; j >= 0; j--) {
          const p = j / 20;
          ctx.lineTo(center(p) - 0.5 - 1.8 * p, y - p * rise);
        }
        ctx.fill();
      }
    }

    function prepareShakeLayer() {
      if (shakeLayer || !shakeImage?.naturalWidth) return;

      // Follow the outer sleeve, both wrists and the tin. The inner contour
      // leaves the wedge of bar between the two arms attached to the room.
      const silhouette = new Path2D(
        "M -20 201 Q 28 236 38 277 L 67 284 Q 77 272 109 265 " +
          "Q 178 223 226 181 Q 233 159 238 107 Q 239 95 248 87 " +
          "L 271 56 Q 284 50 291 45 Q 311 35 327 39 L 347 46 " +
          "Q 356 48 352 57 L 345 60 Q 358 66 374 88 L 386 100 " +
          "Q 414 103 431 124 L 439 132 Q 467 192 483 246 " +
          "Q 486 229 498 240 L 507 253 L 508 269 Q 523 282 527 299 " +
          "Q 530 310 515 321 Q 509 350 491 370 L 481 382 " +
          "Q 461 393 420 397 Q 387 404 363 426 L 315 478 " +
          "L -20 478 Z " +
          "M 148 373 Q 165 366 166 348 Q 210 294 261 234 " +
          "Q 287 220 298 198 Q 319 249 379 311 L 372 306 " +
          "Q 363 315 364 345 Q 317 372 258 388 Q 220 365 198 381 " +
          "L 173 393 Q 162 379 148 373 Z",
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
    }

    function shaker() {
      prepareShakeLayer();
      if (!shakeLayer) return;
      // Two strokes into the tin, a moment at rest, then repeat.
      const phase = Math.min(1, (time % 1.96) / 1.14);
      const envelope = Math.sin(Math.PI * phase);
      const swing = envelope * Math.sin(4 * Math.PI * phase);
      if (Math.abs(swing) < 0.001) return;
      ctx.translate(72 - 4.4 * swing, 340 - 0.7 * swing);
      ctx.rotate(-0.025 * swing);
      ctx.translate(-72, -340);
      ctx.globalAlpha = Math.min(1, time / 0.35);
      const layerWidth =
        (artWidth * shakeLayer.width) / shakeImage.naturalWidth;
      ctx.drawImage(shakeLayer, 0, 0, layerWidth, artHeight);

      ctx.fillStyle = "#fff1bb";
      for (const [x, y, turn] of [
        [368, 65, 1],
        [457, 192, -1],
      ]) {
        const glow = Math.max(0, swing * turn) ** 2;
        if (glow < 0.02) continue;
        ctx.globalAlpha = glow * 0.9;
        const r = 2 + glow * 6;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x + 0.5, y - 1, x + r * 0.65, y);
        ctx.quadraticCurveTo(x + 0.5, y + 1, x, y + r);
        ctx.quadraticCurveTo(x - 0.5, y + 1, x - r * 0.65, y);
        ctx.quadraticCurveTo(x - 0.5, y - 1, x, y - r);
        ctx.fill();
      }
    }

    function draw() {
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.translate(-artWidth / 2, -artHeight / 2);
      ctx.lineCap = "round";
      if (step === "shake") {
        shaker();
      } else if (pours[step]) {
        runningLiquid(pours[step], step === "serve" ? 1.07 : 0.83, 9);
        if (step === "serve") {
          // The curved pour from the shaker to the mesh strainer.
          runningLiquid(
            { start: [386, 59], bend: [354, 64], end: [347, 80], width: 8 },
            1.3,
            5,
          );
        } else {
          cupSteam();
        }
        crema(pours[step]);
      }
      ctx.restore();
    }

    function resize() {
      // The paper frame is rotated. Measure its unrotated drawing surface.
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      density = Math.min(
        window.devicePixelRatio || 1,
        1.7,
        Math.sqrt(1600000 / Math.max(1, width * height)),
      );
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      scale = Math.max(width / artWidth, height / artHeight);
      draw();
    }

    function tick(now) {
      if (last === null) last = now;
      const delta = now - last;
      if (delta >= 1000 / 30) {
        time += Math.min(0.1, delta / 1000);
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }

    function playback() {
      cancelAnimationFrame(frame);
      last = null;
      if (
        visible &&
        !document.hidden &&
        !reduced.matches &&
        !document.documentElement.classList.contains("motion-paused")
      ) {
        frame = requestAnimationFrame(tick);
      }
    }

    resize();
    new ResizeObserver(resize).observe(figure);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      playback();
    }).observe(figure);
    new MutationObserver(() => {
      step = figure.dataset.step;
      time = 0;
      draw();
    }).observe(figure, { attributes: true, attributeFilter: ["data-step"] });
    document.addEventListener("visibilitychange", playback);
    window.addEventListener("cafe-motion-change", playback);
    reduced.addEventListener("change", playback);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", animateRecipe, {
      once: true,
    });
  } else {
    animateRecipe();
  }
})();
