(() => {
  // Each point sits among the painted pores along the near edge of the crema.
  const wide = {
    width: 1672, height: 941,
    points: [[1203, 614], [1138, 612], [1256, 614]],
  };
  const tall = {
    width: 850, height: 1510,
    points: [[600, 1132], [522, 1127], [654, 1132]],
  };
  const bubbles = [
    { start: 2.2, duration: 1.45, radius: 1.9 },
    { start: 9.6, duration: 1.1, radius: 1.5 },
    { start: 18.3, duration: 1.75, radius: 2.1 },
  ];

  window.paintCafeDrink = function (pen, left, top, width, height, portrait, time, twilight) {
    const t = time % 27;
    const index = bubbles.findIndex(({ start, duration }) => t >= start && t < start + duration);
    if (index === -1) return;

    const view = portrait ? tall : wide;
    const [x, y] = view.points[index];
    const bubble = bubbles[index];
    const life = (t - bubble.start) / bubble.duration;
    // A trapped bubble opens slowly and collapses into the foam at the same spot.
    const radius = bubble.radius * Math.min(1, life / 0.67) * Math.min(1, (1 - life) / 0.23);
    if (radius <= 0) return;
    pen.save();
    pen.translate(left, top);
    pen.scale(width / view.width, height / view.height);
    pen.globalAlpha = 0.52 * (1 - twilight * 0.3);
    pen.fillStyle = "#82512c";
    pen.beginPath();
    pen.ellipse(x, y, radius, radius * 0.68, 0, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  };
})();
