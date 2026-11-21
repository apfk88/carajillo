(() => {
  function startAmbience() {
    const canvas = document.querySelector("#ambience");
    const scene = canvas?.closest(".scene");
    const brush = canvas?.getContext("2d");
    if (!scene || !brush) return;

    const artwork = scene.querySelector("#cafe-art");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tau = 2 * Math.PI;
    let seed = 43;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const glints = Array.from({ length: 45 }, () => ({
      x: random(),
      y: random(),
      length: 0.002 + random() * 0.014,
      phase: random() * tau,
      rate: 0.78 + random() * 1.25,
    }));
    const motes = Array.from({ length: 11 }, () => ({
      x: 0.08 + 0.87 * random(),
      y: 0.23 + 0.56 * random(),
      size: 0.45 + random() * 1.15,
      phase: random() * tau,
    }));
    const petals = [
      { offset: 0.11, height: 0.13, period: 23, color: "#e3a283" },
      { offset: 0.62, height: 0.07, period: 29, color: "#edc5a0" },
      { offset: 0.84, height: 0.24, period: 35, color: "#c97d65" },
    ];
    // One bird passes close to the café. Three lighter birds travel across
    // the harbor in a loose formation, on a slower, separate flight path.
    const gulls = [
      { depth: 0.34, lag: 1.65, lift: 0.035, beat: 3.1 },
      { depth: 0.46, lag: 0.82, lift: 0.016, beat: 1.4 },
      { depth: 0.59, lag: 0, lift: 0.042, beat: 0.5 },
      { depth: 1, lag: 0, lift: 0, beat: 1 },
    ];
    let width = 0;
    let height = 0;
    let density = 1;
    let portrait = false;
    let visible = true;
    let frame = 0;
    let previous = null;
    let elapsed = 0;
    let artWidth = 0;
    let artHeight = 0;
    let artLeft = 0;
    let artTop = 0;
    let patches = [];
    let sprigs = [];
    let patchSource = "";
    let twilight = 0;
    let nightPainting = null;

    // These coordinates refer to the two paintings, before the responsive crop.
    const landscapeSet = {
      water: [0.411, 0.615, 0.457, 0.519],
      flight: [0.372, 0.944, 0.275, 0.085],
      sprigs: [
        {
          box: [0.579, 0.096, 0.083, 0.091],
          outline: [
            [0.579, 0.096],
            [0.608, 0.096],
            [0.659, 0.127],
            [0.659, 0.18],
            [0.638, 0.18],
            [0.586, 0.141],
          ],
          travel: 0.014,
        },
        {
          box: [0.477, 0.136, 0.079, 0.141],
          outline: [
            [0.481, 0.144],
            [0.507, 0.136],
            [0.545, 0.145],
            [0.556, 0.18],
            [0.554, 0.233],
            [0.517, 0.276],
            [0.489, 0.275],
            [0.477, 0.205],
          ],
          travel: 0.014,
        },
        {
          box: [0.397, 0.345, 0.045, 0.098],
          outline: [
            [0.402, 0.347],
            [0.433, 0.345],
            [0.442, 0.382],
            [0.426, 0.44],
            [0.401, 0.443],
            [0.398, 0.391],
          ],
          travel: 0.01,
        },
      ],
      wall: [0.024, 0.171, 0.34, 0.558],
      spout: [0.891, 0.49],
      windows: [
        [0.6872, 0.492],
        [0.6645, 0.5579],
        [0.5018, 0.577],
        [0.5837, 0.6004],
        [0.5939, 0.5962],
        [0.6962, 0.4931],
      ],
      stars: [
        [0.601, 0.201],
        [0.666, 0.137],
        [0.547, 0.265],
        [0.819, 0.191],
        [0.628, 0.271],
      ],
      patches: [
        // The cloud crown, the lower shelf and the thin streak over the sun.
        { kind: "cloud", x: 0.761, y: 0.208, w: 0.32, h: 0.22, travel: 0.016 },
        { kind: "cloud", x: 0.643, y: 0.274, w: 0.23, h: 0.13, travel: 0.011 },
        {
          kind: "cloud",
          x: 0.523,
          y: 0.319,
          w: 0.166,
          h: 0.085,
          travel: 0.0075,
        },
        { kind: "vine", x: 0.058, y: 0.188, w: 0.135, h: 0.29, travel: 0.0052 },
        {
          kind: "vine",
          x: 0.026,
          y: 0.424,
          w: 0.064,
          h: 0.228,
          travel: 0.0056,
        },
        {
          kind: "vine",
          x: 0.531,
          y: 0.096,
          w: 0.185,
          h: 0.182,
          travel: 0.0061,
        },
        { kind: "vine", x: 0.626, y: 0.146, w: 0.071, h: 0.12, travel: 0.0057 },
        { kind: "vine", x: 0.447, y: 0.206, w: 0.09, h: 0.17, travel: 0.0053 },
        { kind: "vine", x: 0.405, y: 0.374, w: 0.056, h: 0.2, travel: 0.0042 },
        { kind: "cloth", x: 0.882, y: 0.71, w: 0.058, h: 0.15, travel: 0.0018 },
      ],
    };
    const portraitSet = {
      water: [0.151, 0.511, 0.572, 0.617],
      flight: [0.071, 1.006, 0.478, 0.049],
      sprigs: [
        {
          box: [0.489, 0.35, 0.124, 0.059],
          outline: [
            [0.492, 0.35],
            [0.534, 0.35],
            [0.612, 0.375],
            [0.61, 0.409],
            [0.56, 0.401],
            [0.492, 0.379],
          ],
          travel: 0.022,
        },
        {
          box: [0.296, 0.39, 0.123, 0.065],
          outline: [
            [0.301, 0.39],
            [0.36, 0.39],
            [0.4, 0.394],
            [0.419, 0.43],
            [0.399, 0.454],
            [0.336, 0.447],
            [0.3, 0.429],
          ],
          travel: 0.021,
        },
        {
          box: [0.106, 0.442, 0.151, 0.058],
          outline: [
            [0.109, 0.445],
            [0.162, 0.442],
            [0.221, 0.445],
            [0.256, 0.463],
            [0.248, 0.497],
            [0.185, 0.5],
            [0.113, 0.488],
          ],
          travel: 0.018,
        },
      ],
      wall: [0.07, 0.048, 0.493, 0.174],
      spout: [0.889, 0.601],
      windows: [
        [0.5894, 0.596],
        [0.5576, 0.6344],
        [0.3, 0.6503],
        [0.4388, 0.6649],
        [0.4576, 0.6636],
        [0.6071, 0.5967],
      ],
      stars: [
        [0.603, 0.399],
        [0.675, 0.369],
        [0.454, 0.456],
        [0.875, 0.428],
        [0.574, 0.461],
      ],
      patches: [
        {
          kind: "cloud",
          x: 0.723,
          y: 0.424,
          w: 0.391,
          h: 0.139,
          travel: 0.023,
        },
        {
          kind: "cloud",
          x: 0.546,
          y: 0.471,
          w: 0.284,
          h: 0.078,
          travel: 0.017,
        },
        {
          kind: "cloud",
          x: 0.322,
          y: 0.477,
          w: 0.205,
          h: 0.071,
          travel: 0.012,
        },
        { kind: "vine", x: 0.079, y: 0.106, w: 0.148, h: 0.189, travel: 0.01 },
        { kind: "vine", x: 0.819, y: 0.11, w: 0.192, h: 0.152, travel: 0.008 },
        { kind: "vine", x: 0.538, y: 0.323, w: 0.22, h: 0.101, travel: 0.011 },
        { kind: "vine", x: 0.332, y: 0.37, w: 0.208, h: 0.108, travel: 0.01 },
        { kind: "vine", x: 0.165, y: 0.445, w: 0.155, h: 0.079, travel: 0.009 },
        {
          kind: "vine",
          x: 0.121,
          y: 0.525,
          w: 0.096,
          h: 0.109,
          travel: 0.0075,
        },
        {
          kind: "cloth",
          x: 0.943,
          y: 0.755,
          w: 0.093,
          h: 0.094,
          travel: 0.0022,
        },
      ],
    };
    let set = landscapeSet;

    function smooth(value) {
      const x = Math.max(0, Math.min(1, value));
      return x * x * (3 - 2 * x);
    }

    function nightPlate() {
      const plate = document.createElement("canvas");
      const scale = Math.min(
        1,
        1400 / Math.max(artwork.naturalWidth, artwork.naturalHeight),
      );
      plate.width = Math.round(artwork.naturalWidth * scale);
      plate.height = Math.round(artwork.naturalHeight * scale);
      const pen = plate.getContext("2d");
      const w = plate.width;
      const h = plate.height;
      pen.drawImage(artwork, 0, 0, w, h);
      // Repaint hue and light separately, retaining the brushwork in the source.
      const hue = pen.createLinearGradient(0, 0, 0, h);
      hue.addColorStop(0, "#6a789c");
      hue.addColorStop(set.water[2] - 0.12, "#7f91bb");
      hue.addColorStop(set.water[2], "#a294aa");
      hue.addColorStop(set.water[3] + 0.06, "#7798ae");
      hue.addColorStop(1, "#a49590");
      pen.globalCompositeOperation = "color";
      pen.globalAlpha = 0.91;
      pen.fillStyle = hue;
      pen.fillRect(0, 0, w, h);
      const dim = pen.createLinearGradient(0, 0, 0, h);
      dim.addColorStop(0, "#59658d");
      dim.addColorStop(set.water[2] - 0.07, "#7787ac");
      dim.addColorStop(set.water[2], "#9c9cb0");
      dim.addColorStop(1, "#aca7ba");
      pen.globalCompositeOperation = "multiply";
      pen.globalAlpha = 1;
      pen.fillStyle = dim;
      pen.fillRect(0, 0, w, h);
      // Leave the lamp-lit bar and the drink warm when the village cools down.
      pen.save();
      pen.translate(w * (portrait ? 0.67 : 0.734), h * (portrait ? 0.86 : 0.8));
      pen.scale(w * (portrait ? 0.89 : 0.42), h * 0.43);
      const lantern = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      lantern.addColorStop(0, "rgba(0,0,0,.83)");
      lantern.addColorStop(0.4, "rgba(0,0,0,.60)");
      lantern.addColorStop(1, "transparent");
      pen.globalCompositeOperation = "destination-out";
      pen.fillStyle = lantern;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();
      pen.globalCompositeOperation = "destination-over";
      pen.drawImage(artwork, 0, 0, w, h);
      return plate;
    }

    function prepareSprig(spec) {
      const [left, top, w, h] = spec.box;
      const sw = Math.ceil(artwork.naturalWidth * w);
      const sh = Math.ceil(artwork.naturalHeight * h);
      const surface = () => {
        const c = document.createElement("canvas");
        c.width = sw;
        c.height = sh;
        return c;
      };
      const sample = surface();
      const ctx = sample.getContext("2d", { willReadFrequently: true });
      ctx.beginPath();
      for (let i = 0; i < spec.outline.length; i++) {
        const [x, y] = spec.outline[i];
        const px = ((x - left) / w) * sw,
          py = ((y - top) / h) * sh;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      const outline = ctx.getImageData(0, 0, sw, sh).data;
      function pixels(image) {
        const iw = image.naturalWidth || image.width,
          ih = image.naturalHeight || image.height;
        ctx.clearRect(0, 0, sw, sh);
        ctx.drawImage(image, left * iw, top * ih, w * iw, h * ih, 0, 0, sw, sh);
        return ctx.getImageData(0, 0, sw, sh);
      }
      let source;
      try {
        source = pixels(artwork);
      } catch (error) {
        if (error.name === "SecurityError") return null;
        throw error;
      }
      const count = sw * sh;
      const mask = new Uint8ClampedArray(count);
      const nearest = new Int32Array(count).fill(-1);
      const queue = new Uint32Array(count);
      let head = 0,
        tail = 0;
      for (let i = 0; i < count; i++) {
        const [r, g, b] = source.data.subarray(4 * i, 4 * i + 3);
        // These shoots are in front of open, peach-colored sky. Petals are
        // magenta and leaves olive; keep the pigment edges fractional.
        const foliage = Math.min(
          (g - b - 12) / 19,
          (191 - g) / 30,
          (225 - r) / 28,
        );
        const petal = Math.min(
          (r - g - 43) / 30,
          (158 - g) / 22,
          (b - g + 22) / 24,
        );
        mask[i] = Math.min(1, Math.max(0, foliage, petal)) * outline[4 * i + 3];
        if (mask[i] < 14 && r > 136 && g > 94 && b > 65) {
          nearest[i] = i;
          queue[tail++] = i;
        }
      }
      if (!tail) return null;
      // Recover the handful of background pixels exposed as a leaf swings.
      // Only pixels hidden by that leaf are painted back into the sky.
      function visit(i, from) {
        if (nearest[i] !== -1) return;
        nearest[i] = nearest[from];
        queue[tail++] = i;
      }
      while (head < tail) {
        const i = queue[head++],
          x = i % sw;
        if (x) visit(i - 1, i);
        if (x < sw - 1) visit(i + 1, i);
        if (i >= sw) visit(i - sw, i);
        if (i < count - sw) visit(i + sw, i);
      }
      function plates(rgba) {
        const clean = surface(),
          leaves = surface();
        const cleanPen = clean.getContext("2d"),
          leafPen = leaves.getContext("2d");
        const background = cleanPen.createImageData(sw, sh);
        const cutout = leafPen.createImageData(sw, sh);
        for (let i = 0; i < count; i++) {
          const a = mask[i];
          if (!a) continue;
          const q = 4 * i,
            donor = 4 * nearest[i];
          for (let channel = 0; channel < 3; channel++) {
            cutout.data[q + channel] = rgba.data[q + channel];
            background.data[q + channel] = rgba.data[donor + channel];
          }
          background.data[q + 3] = a;
          cutout.data[q + 3] = a;
        }
        cleanPen.putImageData(background, 0, 0);
        leafPen.putImageData(cutout, 0, 0);
        return { leaves, clean };
      }
      const day = plates(source);
      const shade = surface(),
        shadePen = shade.getContext("2d");
      shadePen.shadowColor = "rgba(58,38,34,.94)";
      shadePen.shadowBlur = Math.max(2, sw * 0.048);
      shadePen.shadowOffsetX = sw * 2;
      shadePen.drawImage(day.leaves, -sw * 2, 0);
      return {
        ...spec,
        day,
        shade,
        atNight: () => plates(pixels(nightPainting)),
      };
    }

    function sprigBend(spec, time, v) {
      const phase = spec.box[0] * 5.2;
      const wind = 0.5 + 0.5 * Math.sin(time * 1.49 - phase * 0.71 + 1.35);
      const gust = wind * wind * (0.74 + 0.26 * Math.sin(time * 0.62 - phase));
      const tip = v * v * (2.15 - 1.15 * v);
      // A wave travels from the stem into the small leaves. The tips ring on
      // their own for a moment as the gust passes.
      const angle = time * 2.62 - phase - v * 0.91;
      const reach = spec.travel * artWidth;
      const x =
        reach *
        tip *
        (0.52 * Math.sin(angle) +
          gust * (0.84 + 0.4 * Math.sin(2 * angle - 1.1)));
      const y =
        -reach *
        tip *
        (0.18 * gust +
          0.09 * Math.sin(angle - 0.7) +
          0.07 * Math.cos(angle * 1.87));
      return [x, y];
    }

    function dapple(time) {
      if (!sprigs.length) return;
      const [l, t, w, h] = set.wall;
      const sx = artLeft + l * artWidth,
        sy = artTop + t * artHeight,
        sw = w * artWidth,
        sh = h * artHeight;
      brush.save();
      brush.beginPath();
      brush.rect(sx, sy, sw, sh);
      brush.clip();
      const sun = brush.createRadialGradient(
        sx + sw * 0.66,
        sy + sh * 0.43,
        0,
        sx + sw * 0.66,
        sy + sh * 0.43,
        sw * 0.64,
      );
      sun.addColorStop(0, "rgba(255,193,102,.12)");
      sun.addColorStop(1, "transparent");
      brush.fillStyle = sun;
      brush.globalAlpha = 1 - twilight;
      brush.fillRect(sx, sy, sw, sh);
      for (let i = 0; i < sprigs.length; i++) {
        const rig = sprigs[i];
        const [dx, dy] = sprigBend(rig, time, 1);
        brush.save();
        brush.translate(
          sx + sw * (0.84 - i * 0.19) + dx * 0.59,
          sy + sh * (0.24 + i * 0.13) + dy * 0.55,
        );
        brush.rotate(0.78 - i * 0.13 + 0.028 * Math.sin(time * 1.36 - i));
        brush.globalAlpha = (0.3 - i * 0.022) * (1 - twilight);
        brush.drawImage(rig.shade, -sw * 0.29, 0, sw * 0.43, sh * 0.38);
        brush.restore();
      }
      brush.restore();
    }

    function hangingLeaves(time) {
      dapple(time);
      for (const spec of sprigs) {
        const [l, t, w, h] = spec.box;
        const x = artLeft + l * artWidth,
          y = artTop + t * artHeight;
        const width = w * artWidth,
          height = h * artHeight;
        if (twilight > 0 && !spec.night) spec.night = spec.atNight();
        brush.globalAlpha = 1;
        brush.drawImage(spec.day.clean, x, y, width, height);
        if (twilight > 0) {
          brush.globalAlpha = twilight;
          brush.drawImage(spec.night.clean, x, y, width, height);
        }
        const rows = 10,
          sw = spec.day.leaves.width,
          sh = spec.day.leaves.height;
        let previousY = Math.round(y * density) / density,
          previousX = 0;
        for (let row = 1; row <= rows; row++) {
          const v = row / rows;
          const [dx, dy] = sprigBend(spec, time, v);
          const bottom = Math.round((y + v * height + dy) * density) / density;
          const strip = bottom - previousY;
          if (strip <= 0) continue;
          brush.save();
          brush.translate(x + previousX, previousY);
          brush.transform(1, 0, (dx - previousX) / strip, 1, 0, 0);
          const sourceTop = ((row - 1) * sh) / rows;
          brush.globalAlpha = 1 - twilight;
          brush.drawImage(
            spec.day.leaves,
            0,
            sourceTop,
            sw,
            sh / rows,
            0,
            0,
            width,
            strip,
          );
          if (twilight > 0) {
            brush.globalAlpha = twilight;
            brush.drawImage(
              spec.night.leaves,
              0,
              sourceTop,
              sw,
              sh / rows,
              0,
              0,
              width,
              strip,
            );
          }
          brush.restore();
          previousY = bottom;
          previousX = dx;
        }
      }
      brush.globalAlpha = 1;
    }

    function cachePatches() {
      if (!artwork?.naturalWidth) return;
      const source = artwork.currentSrc || artwork.src;
      if (source === patchSource) return;
      patchSource = source;
      nightPainting = null;
      sprigs = set.sprigs.map(prepareSprig).filter(Boolean);
      patches = set.patches.map((patch) => ({
        ...patch,
        layers: [{ night: false, tile: makeTile(artwork, patch) }],
      }));
    }

    function makeTile(image, patch) {
      const sourceWidth = image.naturalWidth || image.width;
      const sourceHeight = image.naturalHeight || image.height;
      const tile = document.createElement("canvas");
      tile.width = Math.ceil(sourceWidth * patch.w);
      tile.height = Math.ceil(sourceHeight * patch.h);
      const pen = tile.getContext("2d");
      pen.drawImage(
        image,
        sourceWidth * (patch.x - patch.w / 2),
        sourceHeight * (patch.y - patch.h / 2),
        sourceWidth * patch.w,
        sourceHeight * patch.h,
        0,
        0,
        tile.width,
        tile.height,
      );
      // Feather into the matching brushstrokes around each element.
      pen.globalCompositeOperation = "destination-in";
      if (patch.kind === "cloud") {
        // Keep the brass lever in front of the moving sky perfectly still.
        const cutoff = portrait ? 0.897 : 0.882;
        const sourceLeft = patch.x - patch.w / 2;
        if (sourceLeft + patch.w > cutoff - 0.03) {
          const feather = pen.createLinearGradient(
            ((cutoff - 0.03 - sourceLeft) / patch.w) * tile.width,
            0,
            ((cutoff - sourceLeft) / patch.w) * tile.width,
            0,
          );
          feather.addColorStop(0, "#000");
          feather.addColorStop(1, "transparent");
          pen.fillStyle = feather;
          pen.fillRect(0, 0, tile.width, tile.height);
        }
      }
      pen.scale(tile.width / 2, tile.height / 2);
      const fade = pen.createRadialGradient(1, 1, 0, 1, 1, 1);
      fade.addColorStop(0, "#000");
      fade.addColorStop(0.52, "#000");
      fade.addColorStop(1, "transparent");
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 2, 2);
      return tile;
    }

    // Cloud bands slide past one another at different speeds. Vines remain
    // attached at the stem; their tips bend first with the breeze and then
    // spring back. Shearing each adjoining strip keeps painted outlines whole.
    function drawWind(patch, time) {
      const isCloud = patch.kind === "cloud";
      const left = artLeft + (patch.x - patch.w / 2) * artWidth;
      const top = artTop + (patch.y - patch.h / 2) * artHeight;
      const w = patch.w * artWidth;
      const h = patch.h * artHeight;
      const rows = isCloud ? 7 : 9;
      const phase = patch.x * 8;
      const gust = Math.pow(
        0.5 + 0.5 * Math.sin(time * 0.72 - phase * 0.34 + 0.8),
        2,
      );
      const bend = (v) => {
        if (isCloud) {
          const drift =
            1.03 * Math.sin(time * 0.205 + phase * 0.12 - v * 0.42) +
            0.2 * Math.sin(time * 0.056 - phase);
          return (
            patch.travel *
            artWidth *
            drift *
            (0.65 + 0.45 * Math.sin(v * Math.PI))
          );
        }
        const sway =
          0.53 * Math.sin(time * 1.92 + phase - 1.75 * v) +
          gust * (1.13 + 0.46 * Math.sin(time * 4.5 + phase - 3 * v));
        return patch.travel * artWidth * sway * (0.1 + 1.2 * v * v);
      };

      let from = bend(0);
      let stripTop = Math.round(top * density) / density;
      for (let i = 0; i < rows; i++) {
        const v = i / rows;
        const next = (i + 1) / rows;
        const to = bend(next);
        // Align adjoining translucent strips to the backing-store pixel grid.
        // Subpixel coverage or overlap would leave a line in the feathered edge.
        const stripBottom = Math.round((top + next * h) * density) / density;
        const stripHeight = stripBottom - stripTop;
        if (stripHeight <= 0) continue;
        brush.save();
        brush.translate(left + from, stripTop);
        brush.transform(1, 0, (to - from) / stripHeight, 1, 0, 0);
        for (const layer of patch.layers) {
          const opacity = layer.night ? twilight : 1 - twilight;
          if (!opacity) continue;
          brush.globalAlpha = opacity;
          const tile = layer.tile;
          brush.drawImage(
            tile,
            0,
            tile.height * v,
            tile.width,
            tile.height / rows,
            0,
            0,
            w,
            stripHeight,
          );
        }
        brush.restore();
        from = to;
        stripTop = stripBottom;
      }
    }

    function paintedLayers(time) {
      if (twilight > 0 && artwork?.naturalWidth) {
        if (!nightPainting) {
          nightPainting = nightPlate();
          for (const patch of patches) {
            patch.layers.push({
              night: true,
              tile: makeTile(nightPainting, patch),
            });
          }
        }
        brush.globalAlpha = twilight;
        brush.drawImage(nightPainting, artLeft, artTop, artWidth, artHeight);
        brush.globalAlpha = 1;
      }
      for (const patch of patches) drawWind(patch, time);
      hangingLeaves(time);
      brush.globalAlpha = 1;
    }

    function eveningLights() {
      if (twilight < 0.4) return;
      const unit = Math.max(
        0.7,
        Math.min(2.5, artWidth * (portrait ? 0.0031 : 0.00165)),
      );
      for (let i = 0; i < set.windows.length; i++) {
        const strength = smooth((twilight - 0.42 - i * 0.067) / 0.14);
        if (!strength) continue;
        const [x, y] = set.windows[i];
        const px = artLeft + artWidth * x;
        const py = artTop + artHeight * y;
        brush.fillStyle = "#ffb45f";
        brush.globalAlpha = 0.19 * strength;
        brush.beginPath();
        brush.arc(px, py, 3.2 * unit, 0, tau);
        brush.fill();
        brush.globalAlpha = 0.89 * strength;
        brush.fillStyle = "#ffda8f";
        brush.fillRect(px - unit * 0.6, py - unit, unit * 1.2, unit * 2);
      }
      brush.fillStyle = "#fff5dd";
      for (let i = 0; i < set.stars.length; i++) {
        const strength = smooth((twilight - 0.73 - i * 0.037) / 0.105);
        if (!strength) continue;
        const [x, y] = set.stars[i];
        brush.globalAlpha = strength * (0.8 - i * 0.06);
        brush.beginPath();
        brush.arc(
          artLeft + artWidth * x,
          artTop + artHeight * y,
          Math.max(0.65, unit * (0.75 - i * 0.05)),
          0,
          tau,
        );
        brush.fill();
      }
      brush.globalAlpha = 1;
    }

    function water(time) {
      const [left, right, horizon, shore] = set.water;
      brush.strokeStyle = "#fff1b3";
      brush.lineCap = "round";
      for (const glint of glints) {
        const shimmer = Math.cos(time * glint.rate + glint.phase);
        if (shimmer < 0.05) continue;
        const x =
          artLeft +
          artWidth *
            (left +
              (right - left) * glint.x +
              0.0018 * Math.sin(time * 0.38 + glint.phase));
        const distance = 0.5 * glint.x + (1 - 0.5 * glint.x) * glint.y;
        const y = artTop + artHeight * (horizon + (shore - horizon) * distance);
        const size =
          artWidth * glint.length * (0.21 + distance * 0.45) * shimmer;
        brush.globalAlpha = shimmer * (0.69 - twilight * 0.22);
        brush.lineWidth = 0.6 + glint.y * 1.05;
        brush.beginPath();
        brush.moveTo(x - size, y);
        brush.quadraticCurveTo(x, y - 1, x + size, y);
        brush.stroke();
      }
    }

    // Draw the two wings independently. The wrists trail the shoulder and
    // the dark primary feathers trail the wrists, then flatten into a glide.
    function gullWing(side, shoulder, wrist, tips, depth) {
      const near = side < 0;
      const reach = (near ? 1.03 : 0.82) * (1 - 0.16 * Math.abs(shoulder));
      const elbow = (near ? -0.09 : -0.22) - 0.3 * shoulder;
      const tip = (near ? -0.08 : -0.26) - 0.47 * wrist - 0.105 * tips;
      brush.save();
      brush.scale(side * reach, 1);
      // Rounded leading edge up to the wrist, long pointed hand-wing beyond
      // it, then a broad fan of secondaries returning to the shoulder.
      brush.beginPath();
      brush.moveTo(-0.09, -0.005);
      brush.bezierCurveTo(
        0.1,
        -0.035,
        0.28,
        elbow - 0.033,
        0.45,
        elbow - 0.047,
      );
      brush.bezierCurveTo(
        0.62,
        elbow - 0.068,
        0.78,
        tip - 0.008,
        1.04,
        tip - 0.02,
      );
      brush.bezierCurveTo(
        0.91,
        tip + 0.018,
        0.81,
        tip + 0.086,
        0.7,
        elbow + 0.095,
      );
      brush.quadraticCurveTo(0.6, elbow + 0.13, 0.51, elbow + 0.152);
      brush.bezierCurveTo(0.34, elbow + 0.168, 0.17, 0.109, 0.013, 0.077);
      brush.closePath();
      const plumage = brush.createLinearGradient(0.08, 0, 1.04, 0);
      if (near) {
        plumage.addColorStop(0, depth > 0.7 ? "#ebd9b7" : "#bcb0a5");
        plumage.addColorStop(0.49, depth > 0.7 ? "#dfcbaa" : "#ac9e94");
        plumage.addColorStop(0.74, depth > 0.7 ? "#c6b79d" : "#a29690");
      } else {
        plumage.addColorStop(0, "#8d8582");
        plumage.addColorStop(0.46, "#b2a595");
        plumage.addColorStop(0.74, "#a2958b");
      }
      plumage.addColorStop(0.82, "#696569");
      plumage.addColorStop(1, "#515158");
      brush.fillStyle = plumage;
      brush.fill();
      brush.strokeStyle = depth > 0.7 ? "#776e65" : "#615a5b";
      brush.lineWidth = depth > 0.7 ? 0.021 : 0.036;
      brush.lineJoin = "round";
      brush.stroke();
      if (depth > 0.7) {
        brush.beginPath();
        brush.moveTo(0.09, -0.006);
        brush.quadraticCurveTo(0.31, elbow - 0.053, 0.46, elbow - 0.035);
        brush.quadraticCurveTo(0.55, elbow - 0.051, 0.63, elbow - 0.023);
        brush.strokeStyle = "#f3dfbb";
        brush.lineWidth = 0.018;
        brush.stroke();
        brush.beginPath();
        brush.moveTo(0.71, elbow + 0.061);
        brush.quadraticCurveTo(0.84, tip + 0.044, 0.96, tip - 0.002);
        brush.strokeStyle = "#a1978c";
        brush.lineWidth = 0.014;
        brush.stroke();
      }
      brush.restore();
    }

    function birds(time) {
      const [left, right, altitude, arc] = set.flight;
      const wingSpan = Math.max(
        21,
        Math.min(44, artWidth * (portrait ? 0.048 : 0.026)),
      );
      for (const gull of gulls) {
        const close = gull.depth === 1;
        const duration = close ? 9.2 : 12.5;
        const clock = time + (close ? 2.3 : 5.1) - gull.lag;
        const period = duration + (close ? 3.7 : 1.3);
        const passage = Math.floor(clock / period);
        const t = (clock % period) / duration;
        if (t < 0 || t > 1) continue;
        const east = (passage % 2 === 0) !== close;
        const position = east ? t : 1 - t;
        const x = left + (right - left) * position;
        const bank = Math.sin(t * Math.PI * 2 + gull.beat * 0.44);
        const y =
          altitude +
          gull.lift +
          arc * (0.53 - 0.78 * Math.sin(t * Math.PI) + 0.27 * bank) +
          (close ? 0.009 : 0.005) * Math.sin(t * tau * 1.4 + gull.beat);
        const rhythm = (clock + gull.beat * 1.7 + 1.5) % 5.1;
        const muscle = smooth(rhythm / 0.4) * smooth((3.3 - rhythm) / 0.58);
        const beat = clock * (close ? 5.9 : 6.6) + gull.beat;
        const feather = (delay) =>
          -0.065 + muscle * 0.95 * Math.sin(beat - delay);
        const span = wingSpan * gull.depth * (1 + 0.17 * Math.sin(t * Math.PI));
        const emergence = smooth(t / 0.085) * smooth((1 - t) / 0.09);
        brush.save();
        brush.globalAlpha = emergence * (close ? 0.98 : 0.78);
        brush.translate(
          artLeft + artWidth * x,
          artTop +
            artHeight * y +
            span * 0.066 * Math.sin(beat - 0.32) * muscle,
        );
        brush.scale(east ? -span : span, span);
        brush.rotate(
          -0.09 + 0.19 * bank + 0.045 * muscle * Math.sin(beat - 0.35),
        );
        gullWing(1, feather(0), feather(0.54), feather(0.98), gull.depth);
        // The breast hangs below the shoulders; the slim tail fans out at
        // the back. The face is drawn last so a passing wing cannot erase it.
        brush.beginPath();
        brush.moveTo(-0.39, 0.093);
        brush.quadraticCurveTo(-0.405, -0.007, -0.289, -0.018);
        brush.quadraticCurveTo(-0.196, -0.031, -0.116, -0.015);
        brush.quadraticCurveTo(0.007, -0.08, 0.135, -0.038);
        brush.lineTo(0.409, -0.098);
        brush.quadraticCurveTo(0.385, -0.037, 0.354, -0.015);
        brush.lineTo(0.389, -0.024);
        brush.quadraticCurveTo(0.346, 0.012, 0.297, 0.027);
        brush.quadraticCurveTo(0.176, 0.017, 0.069, 0.075);
        brush.quadraticCurveTo(-0.073, 0.176, -0.226, 0.134);
        brush.quadraticCurveTo(-0.328, 0.14, -0.39, 0.093);
        brush.closePath();
        brush.fillStyle = close ? "#e0d3b9" : "#b9aa9c";
        brush.fill();
        brush.strokeStyle = "#706963";
        brush.lineWidth = close ? 0.024 : 0.034;
        brush.stroke();
        gullWing(-1, feather(0.09), feather(0.64), feather(1.12), gull.depth);
        brush.beginPath();
        brush.moveTo(-0.235, 0.086);
        brush.quadraticCurveTo(-0.29, 0.124, -0.363, 0.101);
        brush.quadraticCurveTo(-0.404, 0.089, -0.391, 0.049);
        brush.quadraticCurveTo(-0.381, -0.009, -0.291, -0.009);
        brush.quadraticCurveTo(-0.251, -0.006, -0.215, 0.023);
        brush.fillStyle = close ? "#f2e2c3" : "#c7b7a6";
        brush.fill();
        brush.beginPath();
        brush.moveTo(-0.38, 0.043);
        brush.lineTo(-0.53, 0.097);
        brush.lineTo(-0.463, 0.112);
        brush.lineTo(-0.378, 0.086);
        brush.fillStyle = close ? "#b68b52" : "#8d7661";
        brush.fill();
        if (close) {
          brush.beginPath();
          brush.arc(-0.34, 0.04, 0.014, 0, tau);
          brush.fillStyle = "#514b47";
          brush.fill();
        }
        brush.restore();
      }
    }

    function steam(time) {
      const [x, y] = set.spout;
      const rise = artHeight * (portrait ? 0.072 : 0.103);
      const baseX = artLeft + x * artWidth;
      const baseY = artTop + y * artHeight;
      const ribbon = Math.max(0.9, artWidth * 0.0014);
      const ink = brush.createLinearGradient(0, baseY, 0, baseY - rise);
      ink.addColorStop(0, "rgba(255,241,211,0)");
      ink.addColorStop(0.22, "rgba(255,241,211,.29)");
      ink.addColorStop(0.63, "rgba(255,236,205,.21)");
      ink.addColorStop(1, "rgba(255,236,205,0)");
      brush.fillStyle = ink;
      for (let strand = 0; strand < 2; strand++) {
        const phase = time * 0.9 + strand * 2;
        const wave = (p) =>
          baseX + p * (Math.sin(phase - 6 * p) * 0.08 - 0.09) * rise;
        brush.beginPath();
        for (let i = 0; i <= 18; i++) {
          const p = i / 18;
          const px = wave(p) + ribbon * (0.3 + p);
          if (i === 0) brush.moveTo(px, baseY);
          else brush.lineTo(px, baseY - p * rise);
        }
        for (let i = 18; i >= 0; i--) {
          const p = i / 18;
          brush.lineTo(wave(p) - ribbon * (0.3 + p), baseY - p * rise);
        }
        brush.fill();
      }
    }

    function dust(time) {
      for (const mote of motes) {
        const phase = mote.phase;
        const x = (mote.x + 0.029 * Math.sin(time * 0.14 + phase)) * width;
        const y = (mote.y + 0.023 * Math.sin(time * 0.21 + 2 * phase)) * height;
        const light = 0.5 + 0.5 * Math.sin(time * 0.76 + phase);
        brush.fillStyle = "#ffdf8b";
        brush.globalAlpha = 0.07 * light;
        brush.beginPath();
        brush.arc(x, y, mote.size * 2.9, 0, tau);
        brush.fill();
        brush.fillStyle = "#fff0b4";
        brush.globalAlpha = light * (0.52 + 0.18 * twilight);
        brush.beginPath();
        brush.arc(x, y, mote.size, 0, tau);
        brush.fill();
      }
    }

    function fallingPetals(time) {
      for (const petal of petals) {
        const progress = (time / petal.period + petal.offset) % 1;
        const drift = time * 0.58 + petal.offset * tau;
        const x = width * (0.97 - progress * 0.91 + 0.022 * Math.sin(drift));
        const y =
          height * (petal.height + 0.55 * progress + 0.018 * Math.cos(drift));
        const size = Math.max(2.6, Math.min(4.5, width * 0.0046));
        brush.globalAlpha =
          0.72 * Math.min(1, progress * 9, (1 - progress) * 8);
        brush.fillStyle = petal.color;
        brush.save();
        brush.translate(x, y);
        brush.rotate(drift + 0.58 * Math.sin(drift));
        brush.scale(0.35 + Math.abs(Math.sin(drift * 0.62)) * 0.65, 1);
        brush.beginPath();
        brush.moveTo(-size, 0);
        brush.quadraticCurveTo(-size * 0.17, -size, size, -size * 0.25);
        brush.quadraticCurveTo(size * 0.35, size * 0.89, -size, 0);
        brush.fill();
        brush.restore();
      }
    }

    function paint(time) {
      brush.clearRect(0, 0, width, height);
      paintedLayers(time);
      window.paintCafeDrink?.(
        brush,
        artwork,
        artLeft,
        artTop,
        artWidth,
        artHeight,
        portrait,
        time,
        twilight,
        nightPainting,
      );
      eveningLights();
      water(time);
      birds(time);
      brush.globalAlpha = 1;
      steam(time);
      dust(time);
      fallingPetals(time);
      brush.globalAlpha = 1;
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      portrait = artwork?.naturalWidth
        ? artwork.naturalWidth < artwork.naturalHeight
        : width < 700;
      set = portrait ? portraitSet : landscapeSet;
      const sourceAspect =
        artwork?.naturalWidth / artwork?.naturalHeight ||
        (portrait ? 0.58 : 16 / 9);
      const imageBounds = artwork?.getBoundingClientRect() || bounds;
      artWidth = Math.max(imageBounds.width, imageBounds.height * sourceAspect);
      artHeight = artWidth / sourceAspect;
      const position = artwork
        ? getComputedStyle(artwork).objectPosition.split(" ")
        : ["50%", "50%"];
      artLeft =
        imageBounds.left -
        bounds.left +
        ((imageBounds.width - artWidth) * parseFloat(position[0])) / 100;
      artTop =
        imageBounds.top -
        bounds.top +
        ((imageBounds.height - artHeight) * parseFloat(position[1])) / 100;
      cachePatches();
      density = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(2200000 / Math.max(1, width * height)),
      );
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      brush.setTransform(density, 0, 0, density, 0, 0);
      paint(elapsed);
    }

    function tick(now) {
      if (previous === null) previous = now;
      const delta = now - previous;
      if (delta >= 1000 / 30) {
        const seconds = Math.min(delta / 1000, 0.1);
        elapsed += seconds;
        // A long independent loop gives the village a brief blue hour.
        // The first twenty seconds stay in full golden light.
        twilight =
          0.93 *
          smooth(((1 - Math.cos((elapsed * tau) / 300)) / 2 - 0.045) / 0.955);
        paint(elapsed);
        previous = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function updatePlayback() {
      cancelAnimationFrame(frame);
      previous = null;
      if (visible && !document.hidden && !motion.matches) {
        frame = requestAnimationFrame(tick);
      }
    }

    resize();
    artwork?.addEventListener("load", resize);
    new ResizeObserver(resize).observe(scene);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(scene);
    document.addEventListener("visibilitychange", updatePlayback);
    motion.addEventListener("change", updatePlayback);
    updatePlayback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAmbience, {
      once: true,
    });
  } else {
    startAmbience();
  }
})();
