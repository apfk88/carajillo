(() => {
  // Paths use the artist's 1536 × 1024 painting coordinates. The front glass
  // lip crosses both pours at y = 365 and sits in front of the liquid.
  const paths = {
    licor: new Path2D(
      "M656 236 C676 252 682 282 688 306 C699 365 707 486 709 548 Q710 565 710 573",
    ),
    coffee: new Path2D(
      "M875 217 C844 225 831 250 825 279 C818 307 816 333 814 355 C809 413 806 476 802 527 Q801 548 800 558",
    ),
    amberOnIce: new Path2D(
      "M710 574 C712 590 676 594 661 615 C649 632 655 654 660 674 C666 696 685 704 681 726 Q676 740 699 755",
    ),
    coffeeOnIce: new Path2D(
      "M801 559 C802 572 835 574 835 592 C834 618 834 630 824 648 C813 668 804 693 781 710 Q768 720 750 749",
    ),
  };

  // Luminance travels down each painted stream. The soft edges let the
  // original glass reflections and copper brushstrokes show through.
  function flow(ctx, path, time, speed, color, width, dashes, opacity) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineDashOffset = -time * speed;
    ctx.setLineDash(dashes);
    ctx.globalAlpha = opacity;
    ctx.stroke(path);
  }

  const plume = { x: 619, y: 747, width: 275, height: 135 };
  const plumeCache = new WeakMap();

  function paintedPlume(canvas) {
    let layer = plumeCache.get(canvas);
    if (layer) return layer;
    const image = canvas.closest("figure")?.querySelector("img");
    if (!image?.complete || !image.naturalWidth) return null;

    // Keep the existing marbling and its paper grain. Only this small patch
    // below the ice moves, leaving the glass and the ice edges fixed in place.
    layer = document.createElement("canvas");
    layer.width = plume.width;
    layer.height = plume.height;
    const pen = layer.getContext("2d");
    const sx = image.naturalWidth / 1536;
    const sy = image.naturalHeight / 1024;
    pen.drawImage(
      image,
      plume.x * sx,
      plume.y * sy,
      plume.width * sx,
      plume.height * sy,
      0,
      0,
      plume.width,
      plume.height,
    );
    pen.globalCompositeOperation = "destination-in";
    pen.scale(plume.width, plume.height);
    const feather = pen.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    feather.addColorStop(0, "#000");
    feather.addColorStop(0.69, "#000");
    feather.addColorStop(1, "transparent");
    pen.fillStyle = feather;
    pen.fillRect(0, 0, 1, 1);
    plumeCache.set(canvas, layer);
    return layer;
  }

  function swirl(ctx, time) {
    const layer = paintedPlume(ctx.canvas);
    if (!layer) return;
    const bands = 23;
    const height = plume.height / bands;
    const wave = (p) => Math.sin(Math.PI * p) * Math.sin(p * 8.5 - time * 2.2);
    for (let i = 0; i < bands; i++) {
      const p = i / bands;
      const y = i * height;
      const sourceY = y + 4 * wave(p);
      const sourceEnd = (i + 1) * height + 4 * wave((i + 1) / bands);
      const drift = 11 * wave(p) + 2.5 * Math.sin(15 * p - 2.9 * time);
      ctx.drawImage(
        layer,
        0,
        sourceY,
        plume.width,
        sourceEnd - sourceY,
        plume.x + drift,
        plume.y + y,
        plume.width,
        height + 0.28,
      );
    }
  }

  const openPour = new Path2D();
  openPour.rect(630, 190, 265, 172);
  openPour.rect(630, 372, 265, 207);

  window.cafeRecipeArt ||= {};
  window.cafeRecipeArt.mix = function mix(ctx, time, width, height) {
    ctx.save();
    ctx.scale(width / 1536, height / 1024);
    swirl(ctx, time);
    ctx.lineCap = "round";
    ctx.save();
    ctx.clip(openPour);
    flow(
      ctx,
      paths.licor,
      time,
      167,
      "#ffed9e",
      3.8,
      [14, 27, 5, 37, 21, 50],
      0.8,
    );
    flow(
      ctx,
      paths.licor,
      time + 0.4,
      139,
      "#b75d09",
      2.6,
      [8, 71, 13, 57],
      0.53,
    );
    flow(
      ctx,
      paths.coffee,
      time,
      156,
      "#bb642a",
      3.5,
      [18, 43, 6, 27, 14, 49],
      0.83,
    );
    flow(
      ctx,
      paths.coffee,
      time + 0.7,
      122,
      "#341207",
      3,
      [12, 55, 6, 69],
      0.78,
    );
    ctx.restore();

    flow(ctx, paths.amberOnIce, time, 124, "#ffe495", 4, [15, 29, 7, 36], 0.6);
    flow(
      ctx,
      paths.coffeeOnIce,
      time + 0.3,
      106,
      "#b26a37",
      3.6,
      [17, 54, 8, 21],
      0.58,
    );
    ctx.restore();
  };
})();
