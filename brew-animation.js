(() => {
  // These coordinates are measured on the original 1536 × 1024 painting.
  // Each stream starts inside its metal outlet and ends on the crema, behind the front rim.
  const spouts = [
    { x: 578, impactX: 583, depth: 670, phase: 0.3 },
    { x: 783, impactX: 779, depth: 673, phase: 2.6 },
  ];
  const outletY = 489;

  function streamCenter(spout, depth, time) {
    const taper = Math.sin(depth * Math.PI);
    const quiver = 0.9 * Math.sin(13 * depth - time * 7 + spout.phase);
    return spout.x + depth * (spout.impactX - spout.x) + taper * quiver;
  }

  function drawStream(ctx, spout, time) {
    const phase = spout.phase;
    const pressure = 1 + 0.06 * Math.sin(time * 2.4 + phase);
    const length = spout.depth - outletY;

    // A syrupy head where the brass wets, then a narrowing column under gravity.
    function halfWidth(t) {
      return pressure * (3.9 + 6 * Math.exp(-25 * t) + 1.3 * (1 - t));
    }
    ctx.fillStyle = "#6d2d12";
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = streamCenter(spout, t, time) - halfWidth(t);
      if (i === 0) ctx.moveTo(x, outletY);
      else ctx.lineTo(x, outletY + t * length);
    }
    for (let i = 20; i >= 0; i--) {
      const t = i / 20;
      ctx.lineTo(
        streamCenter(spout, t, time) + halfWidth(t),
        outletY + t * length,
      );
    }
    ctx.closePath();
    ctx.fill();

    // The lit edge comes from the window on the right of the painting.
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = streamCenter(spout, t, time) + 0.44 * halfWidth(t);
      if (i === 0) ctx.moveTo(x, outletY + 1);
      else ctx.lineTo(x, outletY + t * length);
    }
    ctx.strokeStyle = "#c57632";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Vary the streaks as thicker, darker parts of an extraction travel down the stream.
    for (let i = 0; i < 4; i++) {
      const t = (time * 1.45 + phase / 7 + i / 4) % 1;
      const end = Math.min(1, t + 0.085 + 0.025 * (i % 2));
      ctx.globalAlpha = 0.68 * Math.min(1, t * 14, (1 - t) * 14);
      ctx.beginPath();
      ctx.moveTo(streamCenter(spout, t, time) + 0.7, outletY + t * length);
      ctx.lineTo(streamCenter(spout, end, time) - 0.6, outletY + end * length);
      ctx.strokeStyle = i % 2 ? "#f1b45c" : "#34190d";
      ctx.lineWidth = i % 2 ? 1.8 : 2.3;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function crema(ctx, spout, time) {
    const { impactX: x, depth: y, phase } = spout;
    const wobble = Math.sin(time * 3 + phase);
    ctx.fillStyle = "#773911";
    ctx.beginPath();
    ctx.ellipse(x, y + 0.5, 6.6 + wobble * 0.9, 2.4, -0.03, 0, 2 * Math.PI);
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      const t = (time * 0.78 + phase / 6 + i / 3) % 1;
      const radius = 6 + 37 * t;
      const angle = Math.sin(time * 0.7 + phase) * 0.4 + i * 2;
      ctx.globalAlpha = Math.sin(Math.PI * t) * (1 - t) * 0.94;
      ctx.strokeStyle = i === 1 ? "#ab5618" : "#ffe19a";
      ctx.lineWidth = 1.7 + (1 - t) * 1.1;
      ctx.beginPath();
      ctx.ellipse(
        x + t * 1.7,
        y + 0.9 * t,
        radius,
        radius * 0.14,
        -0.02,
        angle,
        angle + Math.PI * 1.58,
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function steam(ctx, time) {
    for (let i = 0; i < 2; i++) {
      const p = (time * 0.28 + i / 2) % 1;
      const x = 665 + i * 34 + Math.sin(p * 4.8 + i) * 8;
      const y = 658 - p * 70;
      ctx.globalAlpha = 0.14 * Math.sin(Math.PI * p);
      ctx.lineWidth = 2 + p * 3;
      ctx.strokeStyle = "#fff0d3";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x - 5, y - 11, x + 14, y - 21, x + 9, y - 37);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  window.cafeRecipeArt ??= {};
  window.cafeRecipeArt.brew = (ctx, time, width, height) => {
    ctx.save();
    ctx.scale(width / 1536, height / 1024);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const spout of spouts) {
      crema(ctx, spout, time);
      drawStream(ctx, spout, time);
    }
    steam(ctx, time);
    ctx.restore();
  };
})();
