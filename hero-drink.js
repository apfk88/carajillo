// Paint the moving contents in the same coordinates as the original café illustration.
(() => {
  const tau = Math.PI * 2;
  const width = 256;
  const height = 126;
  const frames = 48;
  const cycle = 4.3;
  const wide = {
    artW: 1672,
    artH: 941,
    x: 1077,
    y: 542,
    w: 255,
    unitY: 1,
    rim: 31,
    foam: 70,
  };
  const tall = {
    artW: 850,
    artH: 1510,
    x: 458,
    y: 1045,
    w: 288,
    unitY: 1.16,
    rim: 35,
    foam: 75,
  };
  let scene;

  function surface() {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function sourceLayer(image, view) {
    const sw = (image.naturalWidth || image.width) / view.artW;
    const sh = (image.naturalHeight || image.height) / view.artH;
    const crop = surface();
    crop
      .getContext("2d")
      .drawImage(
        image,
        view.x * sw,
        view.y * sh,
        view.w * sw,
        height * view.unitY * sh,
        0,
        0,
        width,
        height,
      );
    return { crop, frames: [] };
  }

  // Trace the inside of the glass. The rim, both walls and the base are outside
  // this mask, so they stay absolutely still as the cubes roll behind them.
  function liquidMask(view) {
    const mask = surface();
    const pen = mask.getContext("2d");
    pen.fillStyle = "#fff";
    pen.beginPath();
    pen.moveTo(7, 14);
    pen.bezierCurveTo(37, 4, 203, 0, 248, 14);
    pen.lineTo(237, height);
    pen.lineTo(18, height);
    pen.closePath();
    pen.fill();
    pen.globalCompositeOperation = "destination-out";
    pen.lineWidth = 9;
    pen.beginPath();
    pen.moveTo(1, 13);
    pen.bezierCurveTo(12, view.rim + 6, 231, view.rim + 8, 254, 13);
    pen.stroke();
    pen.globalCompositeOperation = "destination-in";
    const fade = pen.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(0.07, "#000");
    fade.addColorStop(0.85, "#000");
    fade.addColorStop(1, "transparent");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, width, height);
    return mask;
  }

  function weights(x) {
    const left = Math.exp(-Math.pow((x - 83) / 49, 4));
    const right = Math.exp(-Math.pow((x - 173) / 44, 4));
    const edge = Math.sin((x / width) * Math.PI);
    return { left, right, edge };
  }

  function frontFoam(x, view) {
    return view.foam - 21 * Math.pow((x - 129) / 122, 2);
  }

  function waveHeight(x, phase) {
    return (
      Math.sin((x / width) * Math.PI) *
      (2.5 * Math.sin(phase - x * 0.024) +
        0.8 * Math.sin(2 * phase + x * 0.035))
    );
  }

  function iceFrame(layer, n, view, mask) {
    if (layer.frames[n]) return layer.frames[n];
    const frame = surface();
    const pen = frame.getContext("2d");
    const angle = (n / frames) * tau;
    const rollA = Math.sin(angle);
    const rollB = Math.sin(angle + 2.1);
    const bobA = Math.sin(angle + 0.8);
    const bobB = Math.sin(angle + 3.05);
    // Deform contiguous strips of the same painting. Each cube has a different
    // pivot and shares a waterline. Sampling the surrounding liquid fills the
    // newly exposed space without leaving a ghost of the original ice.
    for (let x = 3; x < width - 3; x += 3) {
      const mid = x + 1.5;
      const { left, right, edge } = weights(mid);
      const rim = view.rim - 17 * Math.pow((mid - 130) / 126, 2);
      const foam = frontFoam(mid, view);
      const lift =
        left * (4.1 * bobA + (mid - 83) * 0.09 * rollA) +
        right * (3.7 * bobB - (mid - 173) * 0.085 * rollB);
      const drift = edge * (3.0 * left * rollA + 2.4 * right * rollB);
      const wave = waveHeight(mid, angle);
      const rows = [
        1,
        (6 + rim) * 0.5,
        rim,
        foam - 19,
        foam,
        foam + 23,
        height,
      ];
      const offset = [0, lift * 0.65, 0, lift, wave, wave * 0.74, 0];
      for (let row = 0; row < rows.length - 1; row++) {
        const top = rows[row];
        const h = rows[row + 1] - top;
        const shift = row < 3 ? drift * 0.57 : drift;
        pen.drawImage(
          layer.crop,
          x + shift,
          top,
          3,
          h,
          x,
          top + offset[row],
          3,
          h + offset[row + 1] - offset[row] + 0.6,
        );
      }
    }
    pen.globalCompositeOperation = "destination-in";
    pen.drawImage(mask, 0, 0);
    layer.frames[n] = frame;
    return frame;
  }

  function ripples(pen, time, angle, view, brightness) {
    // A short crest catches the light along the near edge, then dissolves.
    for (let i = 0; i < 2; i++) {
      const p = (time * 0.27 + i * 0.52) % 1;
      const start = 30 + 158 * p;
      const span = 10 + 20 * Math.sin(p * Math.PI);
      const center = frontFoam(start, view) + waveHeight(start, angle);
      pen.globalAlpha = Math.sin(Math.PI * p) * brightness * (i ? 0.40 : 0.53);
      pen.strokeStyle = "#ffdf94";
      pen.lineWidth = i ? 0.9 : 1.5;
      pen.beginPath();
      pen.moveTo(start, center - 1.4);
      pen.quadraticCurveTo(
        start + span * 0.44,
        center + 2.4,
        start + span,
        frontFoam(start + span, view) + waveHeight(start + span, angle) - 0.8,
      );
      pen.stroke();
    }
  }

  const bubbles = [
    [52, 65, 3.3, 0.28, 2.0],
    [82, 53, 3.1, 0.71, 1.6],
    [105, 70, 4.2, 0.04, 2.4],
    [145, 66, 3.6, 0.56, 1.6],
    [173, 62, 3.35, 0.2, 2.0],
    [209, 54, 3.7, 0.84, 2.15],
  ];

  function effervescence(pen, time, angle, view, brightness) {
    for (const [lane, travel, period, phase, size] of bubbles) {
      const p = (time / (period * 1.15) + phase) % 1;
      const x = lane + 2.5 * Math.sin(6 * p + lane);
      const y =
        frontFoam(lane, view) +
        19 +
        (1 - p) * travel +
        waveHeight(lane, angle) * p;
      const r = size * (0.57 + p * 0.61);
      pen.globalAlpha = brightness * 0.8 * Math.min(0.84, p * 7, (1 - p) * 8);
      pen.fillStyle = "#653518";
      pen.beginPath();
      pen.ellipse(x, y, r * 0.83, r, -0.14, 0, tau);
      pen.fill();
      pen.lineWidth = 0.67;
      pen.strokeStyle = "#dc9653";
      pen.stroke();
      pen.beginPath();
      pen.arc(x, y - r * 0.12, r * 0.7, 3.4, 5.22);
      pen.strokeStyle = "#ffe8af";
      pen.stroke();
    }
    // Two beads on the exterior move independently of the current inside.
    for (const [x, phase] of [
      [28, 0.26],
      [224, 0.72],
    ]) {
      const p = (time / 8 + phase) % 1;
      const y = 91 + 83 * p * p;
      const opacity = brightness * Math.min(0.73, p * 5, (1 - p) * 5);
      pen.globalAlpha = opacity;
      pen.fillStyle = "#78391e";
      pen.beginPath();
      pen.ellipse(x, y, 1.3, 2.15, 0.07, 0, tau);
      pen.fill();
      pen.fillStyle = "#ffe4af";
      pen.beginPath();
      pen.ellipse(x - 0.3, y - 0.7, 0.7, 0.95, 0, 0, tau);
      pen.fill();
    }
  }

  window.paintCafeDrink = function (
    pen,
    artwork,
    artLeft,
    artTop,
    artW,
    artH,
    portrait,
    time,
    twilight,
    nightPainting,
  ) {
    if (!artwork?.naturalWidth || !artW || !artH) return;
    const view = portrait ? tall : wide;
    const source = artwork.currentSrc || artwork.src;
    if (scene?.source !== source || scene.view !== view) {
      scene = {
        source,
        view,
        day: sourceLayer(artwork, view),
        mask: liquidMask(view),
      };
    }
    if (nightPainting && scene.nightImage !== nightPainting) {
      scene.nightImage = nightPainting;
      scene.night = sourceLayer(nightPainting, view);
    }
    const phase = (time / cycle) % 1;
    const n = Math.floor(phase * frames) % frames;
    pen.save();
    pen.translate(
      artLeft + (artW * view.x) / view.artW,
      artTop + (artH * view.y) / view.artH,
    );
    pen.scale(
      (artW * view.w) / (view.artW * width),
      (artH * view.unitY) / view.artH,
    );
    pen.globalAlpha = 1;
    pen.drawImage(iceFrame(scene.day, n, view, scene.mask), 0, 0);
    if (twilight > 0 && scene.night) {
      pen.globalAlpha = twilight;
      pen.drawImage(iceFrame(scene.night, n, view, scene.mask), 0, 0);
    }
    pen.lineCap = "round";
    const brightness = 1 - 0.2 * twilight;
    ripples(pen, time, phase * tau, view, brightness);
    effervescence(pen, time, phase * tau, view, brightness);
    pen.restore();
  };
})();
