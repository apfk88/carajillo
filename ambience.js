(() => {
  function startAmbience() {
    const canvas = document.querySelector("#ambience");
    const scene = canvas?.closest(".scene");
    const brush = canvas?.getContext("2d");
    if (!scene || !brush) return;

    const artwork = scene.querySelector("#cafe-art");
    const song = document.getElementById("song");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tau = 2 * Math.PI;
    let seed = 43;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const glints = Array.from({ length: 34 }, () => ({
      x: random(),
      y: random(),
      length: 0.002 + random() * 0.009,
      phase: random() * tau,
      rate: 0.55 + random() * 1.1,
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
    const flock = [
      { x: 0, y: 0, size: 1, phase: 0 },
      { x: 0.046, y: -0.019, size: 0.72, phase: 1.6 },
      { x: 0.086, y: 0.007, size: 0.56, phase: 3.3 },
    ];
    let width = 0;
    let height = 0;
    let portrait = false;
    let visible = true;
    let frame = 0;
    let previous = null;
    let elapsed = 0;
    let musicLight = 0;
    let artWidth = 0;
    let artHeight = 0;
    let artLeft = 0;
    let artTop = 0;
    let patches = [];
    let patchSource = "";
    let twilight = 0;
    let nightPainting = null;

    // These coordinates refer to the two paintings, before the responsive crop.
    const landscapeSet = {
      water: [0.411, 0.615, 0.457, 0.519],
      sky: [0.494, 0.777, 0.324],
      spout: [0.891, 0.49],
      glass: [0.647, 0.646, 0.14, 0.19],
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
        {
          x: 0.743,
          y: 0.224,
          w: 0.25,
          h: 0.21,
          sway: 0.0044,
          lift: 0.0009,
          rate: 0.27,
        },
        {
          x: 0.531,
          y: 0.096,
          w: 0.19,
          h: 0.19,
          sway: 0.0016,
          lift: 0.001,
          rate: 0.91,
        },
        {
          x: 0.39,
          y: 0.406,
          w: 0.068,
          h: 0.23,
          sway: 0.0018,
          lift: 0.0009,
          rate: 0.78,
        },
        {
          x: 0.883,
          y: 0.706,
          w: 0.068,
          h: 0.15,
          sway: 0.0009,
          lift: 0.0005,
          rate: 0.6,
        },
      ],
    };
    const portraitSet = {
      water: [0.151, 0.511, 0.572, 0.617],
      sky: [0.184, 0.762, 0.493],
      spout: [0.889, 0.601],
      glass: [0.547, 0.745, 0.318, 0.138],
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
          x: 0.736,
          y: 0.428,
          w: 0.34,
          h: 0.123,
          sway: 0.006,
          lift: 0.0008,
          rate: 0.27,
        },
        {
          x: 0.514,
          y: 0.327,
          w: 0.22,
          h: 0.1,
          sway: 0.0039,
          lift: 0.001,
          rate: 0.91,
        },
        {
          x: 0.214,
          y: 0.44,
          w: 0.135,
          h: 0.077,
          sway: 0.0035,
          lift: 0.0007,
          rate: 0.78,
        },
        {
          x: 0.942,
          y: 0.752,
          w: 0.107,
          h: 0.097,
          sway: 0.0016,
          lift: 0.0004,
          rate: 0.6,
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

    function cachePatches() {
      if (!artwork?.naturalWidth) return;
      const source = artwork.currentSrc || artwork.src;
      if (source === patchSource) return;
      patchSource = source;
      nightPainting = null;
      patches = set.patches.map((patch) => ({
        ...patch,
        tile: makeTile(artwork, patch),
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
      pen.scale(tile.width / 2, tile.height / 2);
      const fade = pen.createRadialGradient(1, 1, 0, 1, 1, 1);
      fade.addColorStop(0, "#000");
      fade.addColorStop(0.52, "#000");
      fade.addColorStop(1, "transparent");
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 2, 2);
      return tile;
    }

    function paintedLayers(time) {
      if (twilight > 0 && artwork?.naturalWidth) {
        if (!nightPainting) {
          nightPainting = nightPlate();
          for (const patch of patches)
            patch.nightTile = makeTile(nightPainting, patch);
        }
        brush.globalAlpha = twilight;
        brush.drawImage(nightPainting, artLeft, artTop, artWidth, artHeight);
      }
      for (const patch of patches) {
        const phase = time * patch.rate + patch.x;
        const x = patch.x - patch.w / 2 + patch.sway * Math.sin(phase);
        const y = patch.y - patch.h / 2 + patch.lift * Math.sin(phase * 1.3);
        const px = artLeft + x * artWidth;
        const py = artTop + y * artHeight;
        brush.globalAlpha = 1 - twilight;
        brush.drawImage(
          patch.tile,
          px,
          py,
          patch.w * artWidth,
          patch.h * artHeight,
        );
        if (twilight > 0 && patch.nightTile) {
          brush.globalAlpha = twilight;
          brush.drawImage(
            patch.nightTile,
            px,
            py,
            patch.w * artWidth,
            patch.h * artHeight,
          );
        }
      }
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
          artWidth * glint.length * (0.12 + distance * 0.35) * shimmer;
        brush.globalAlpha = shimmer * (0.35 + musicLight * 0.15);
        brush.lineWidth = 0.6 + glint.y * 0.8;
        brush.beginPath();
        brush.moveTo(x - size, y);
        brush.quadraticCurveTo(x, y - 1, x + size, y);
        brush.stroke();
      }
    }

    function birds(time) {
      // The flock crosses the window, and then leaves the sky empty for a while.
      const pass = ((time + 7) % 32) / 19;
      if (pass > 1) return;
      const [left, right, altitude] = set.sky;
      const x = right - pass * (right - left);
      const y = altitude - 0.028 * Math.sin(pass * Math.PI);
      brush.fillStyle = "#544f50";
      for (const bird of flock) {
        const fade = Math.min(pass * 9, (1 - pass) * 10, 1);
        brush.globalAlpha = fade * 0.78;
        const span = Math.max(4.6, Math.min(width * 0.0085, 10)) * bird.size;
        const flap = Math.sin(time * 2.7 + bird.phase);
        const tip = span * (0.02 + 0.45 * flap);
        brush.save();
        brush.translate(
          artLeft + artWidth * (x + bird.x),
          artTop +
            artHeight * (y + bird.y) +
            Math.sin(time * 0.72 + bird.phase) * 2,
        );
        brush.rotate(-0.11 + 0.1 * Math.sin(time * 0.45 + bird.phase));
        brush.beginPath();
        brush.moveTo(-span, -tip);
        brush.quadraticCurveTo(-span * 0.5, -span * 0.19, 0, span * 0.11);
        brush.quadraticCurveTo(
          span * 0.38,
          -span * 0.28,
          span * 0.88,
          -tip - span * 0.15,
        );
        brush.quadraticCurveTo(span * 0.45, -tip * 0.12, 0, span * 0.33);
        brush.quadraticCurveTo(-span * 0.42, span * 0.02, -span, -tip);
        brush.fill();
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

    function condensation(time) {
      const [left, top, w, h] = set.glass;
      for (let i = 0; i < 3; i++) {
        const slide = (time / (11 + i * 4) + i * 0.35) % 1;
        const strength = Math.min(1, slide * 8, (1 - slide) * 7);
        const x =
          artLeft +
          (left + (0.15 + i * 0.31 + 0.004 * Math.sin(slide * 7)) * w) *
            artWidth;
        const y =
          artTop + (top + (0.08 + slide * slide * 0.71) * h) * artHeight;
        const r =
          Math.max(0.7, Math.min(1.7, w * artWidth * 0.007)) *
          (0.65 + slide * 0.45);
        brush.globalAlpha = strength * 0.5;
        brush.fillStyle = "#793e28";
        brush.beginPath();
        brush.ellipse(x, y, r, r * 1.5, 0, 0, tau);
        brush.fill();
        brush.fillStyle = "#fff4c9";
        brush.beginPath();
        brush.arc(x - r * 0.2, y - r * 0.35, r * 0.52, 0, tau);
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
        brush.globalAlpha = light * (0.5 + 0.22 * musicLight);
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
      eveningLights();
      water(time);
      birds(time);
      brush.globalAlpha = 1;
      steam(time);
      condensation(time);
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
      const scale = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(2200000 / Math.max(1, width * height)),
      );
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      brush.setTransform(scale, 0, 0, scale, 0, 0);
      paint(elapsed);
    }

    function tick(now) {
      if (previous === null) previous = now;
      const delta = now - previous;
      if (delta >= 1000 / 30) {
        const seconds = Math.min(delta / 1000, 0.1);
        elapsed += seconds;
        musicLight +=
          (Number(document.body.classList.contains("is-playing")) -
            musicLight) *
          seconds;
        // Pausing the song holds the light; seeking or replaying sets it directly.
        if (song && Number.isFinite(song.duration) && song.duration > 0) {
          twilight = smooth(
            ((song.ended ? 1 : song.currentTime / song.duration) - 0.017) /
              0.983,
          );
        }
        paint(elapsed);
        previous = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function updatePlayback() {
      cancelAnimationFrame(frame);
      previous = null;
      if (
        visible &&
        !document.hidden &&
        !motion.matches &&
        !document.documentElement.classList.contains("motion-paused")
      ) {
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
    window.addEventListener("cafe-motion-change", updatePlayback);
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
