// The two paintings use different cameras. These are points on the original
// canvases, so the solar limb and the sea meet at every responsive crop.
window.prepareCafeSunset = function (artwork, portrait) {
  const [cx, cy, radius, horizon, reflectionBottom] = portrait
    ? [219, 836, 27.6, 857.8, 948]
    : [787.9, 405.1, 25.1, 426.1, 503];
  const sourceWidth = artwork.naturalWidth;
  const sourceHeight = artwork.naturalHeight;
  const left = Math.floor(cx - radius * 1.65);
  const top = Math.floor(cy - radius - 5);
  const width = 2 * Math.ceil(radius * 1.65);
  const skyHeight = Math.ceil(horizon - top);
  const height = reflectionBottom - top;
  const clamp = (n) => Math.min(1, Math.max(0, n));

  function surface(h) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = h;
    return canvas;
  }

  const sky = surface(skyHeight);
  const skyPen = sky.getContext("2d");
  const source = surface(height);
  const sampler = source.getContext("2d", { willReadFrequently: true });
  sampler.drawImage(artwork, -left, -top);
  const original = sampler.getImageData(0, 0, width, height).data;
  const clean = skyPen.createImageData(width, skyHeight);
  const clouds = surface(skyHeight);
  const maskPen = clouds.getContext("2d");
  const mask = maskPen.createImageData(width, skyHeight);
  const shine = surface(skyHeight);
  const glow = shine.getContext("2d");

  // Continue each horizontal sky stroke from the two sides of the painted
  // disc. Its excess light tells us which fixed cloud streaks show through.
  for (let y = 0; y < skyHeight; y++) {
    const dy = top + y + 0.5 - cy;
    const row = y * width;
    const leftSample = (row + Math.round(cx - left - radius - 4)) * 4;
    const rightSample = (row + Math.round(cx - left + radius + 4)) * 4;
    let weightedLight = 0;
    let totalWeight = 0;
    for (let x = 0; x < width; x++) {
      const dx = left + x + 0.5 - cx;
      const distance = Math.hypot(dx, dy);
      const i = 4 * (row + x);
      const mix = clamp((dx + radius + 4) / (2 * radius + 8));
      // The headland enters from the right at the skyline. Sample the open
      // sky to the left there, rather than dragging its blue edge into the sun.
      const rightWeight = mix * clamp((horizon - top - y - 2) / 8);
      const removal = clamp((radius + 3.3 - distance) / 3.3);
      for (let c = 0; c < 3; c++) {
        const outside = original[leftSample + c] * (1 - rightWeight)
          + original[rightSample + c] * rightWeight;
        clean.data[i + c] = original[i + c] + removal * (outside - original[i + c]);
      }
      clean.data[i + 3] = Math.round(255 * clamp((radius + 5.3 - distance) / 2));
      const weight = clamp((radius - distance - 1) / 3);
      const light = clamp((original[i + 1] - clean.data[i + 1]) / (238 - clean.data[i + 1]));
      mask.data[i + 3] = Math.round(light * 255);
      weightedLight += light * weight;
      totalWeight += weight;
    }

    const rowLight = totalWeight ? weightedLight / totalWeight : 0.82;
    for (let x = 0; x < width; x++) {
      const i = 4 * (row + x);
      const distance = Math.hypot(left + x + 0.5 - cx, dy);
      const known = clamp((radius - distance - 1) / 4);
      const light = known * mask.data[i + 3] / 255 + (1 - known) * rowLight;
      // A broken lower cloud bank softens the rim. Leave a band of clear
      // coastal haze underneath it, so the last sliver reaches the sea.
      const haze = 0.49 * clamp((dy - radius * 0.32) / (radius * 0.36));
      mask.data[i + 3] = Math.round(255 * Math.max(light, haze));
    }
  }
  skyPen.putImageData(clean, 0, 0);
  maskPen.putImageData(mask, 0, 0);

  // The path on the water is painted into the original too. Only cool the
  // amber strokes as dusk arrives. Keep the blue water, boats and roofs intact.
  const waterHeight = height - skyHeight;
  const reflection = surface(waterHeight);
  const waterPen = reflection.getContext("2d");
  const water = waterPen.createImageData(width, waterHeight);
  for (let y = 0; y < waterHeight; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      const src = i + skyHeight * width * 4;
      const warm = clamp((original[src] - original[src + 2] - 27) / 93);
      const distance = Math.abs((left + x - cx) / (radius * 1.54));
      const feather = clamp(1 - distance * distance) * clamp((waterHeight - y) / 9);
      water.data[i] = 91;
      water.data[i + 1] = 112;
      water.data[i + 2] = 140;
      water.data[i + 3] = Math.round(197 * warm * feather);
    }
  }
  waterPen.putImageData(water, 0, 0);

  function transfer(pen, tile, x, y, w, h, sourceTop = top) {
    const sx = w / sourceWidth;
    const sy = h / sourceHeight;
    pen.drawImage(tile, x + left * sx, y + sourceTop * sy, width * sx, tile.height * sy);
  }

  return {
    clear(pen, x, y, w, h) {
      transfer(pen, sky, x, y, w, h);
    },
    coolReflection(pen, w, h) {
      transfer(pen, reflection, 0, 0, w, h, top + skyHeight);
    },
    draw(pen, x, y, w, h, progress) {
      if (progress >= 1) return;
      glow.clearRect(0, 0, width, skyHeight);
      const px = cx - left - 0.22 * radius * progress;
      const py = cy - top + (horizon + radius + 0.8 - cy) * progress;
      glow.save();
      glow.beginPath();
      glow.rect(0, 0, width, horizon - top);
      glow.clip();
      const ink = glow.createLinearGradient(0, py - radius, 0, py + radius);
      ink.addColorStop(0, '#fff0b4');
      ink.addColorStop(0.58, '#ffe29a');
      ink.addColorStop(1, '#ffbf84');
      glow.fillStyle = ink;
      glow.beginPath();
      glow.ellipse(px, py, radius, radius * 0.985, 0, 0, Math.PI * 2);
      glow.fill();
      glow.restore();
      glow.globalCompositeOperation = "destination-in";
      glow.drawImage(clouds, 0, 0);
      glow.globalCompositeOperation = "source-over";
      transfer(pen, shine, x, y, w, h);
    },
  };
};
