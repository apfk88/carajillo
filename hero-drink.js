(() => {
  // These points sit in the painted foam along the front edge of each glass.
  const wide = {
    width: 1672, height: 941,
    points: [[1203, 614], [1138, 612], [1256, 614], [1180, 615]],
  };
  const tall = {
    width: 850, height: 1510,
    points: [[600, 1132], [522, 1127], [654, 1132], [567, 1131]],
  };
  const bubbles = [
    { start: 0.8, swell: 0.92, radius: 4.2, point: 0 },
    { start: 5.6, swell: 0.78, radius: 2.9, point: 2 },
    { start: 9.9, swell: 1.10, radius: 3.6, point: 1 },
    { start: 15.8, swell: 1.02, radius: 4.3, point: 3 },
    { start: 21.9, swell: 0.81, radius: 3.1, point: 2 },
  ];
  const collapse = 0.42;
  const fullCircle = Math.PI * 2;

  window.paintCafeDrink = function (pen, left, top, width, height, portrait, time, twilight) {
    const t = time % 27;
    const bubble = bubbles.find(({ start, swell }) => t > start && t < start + swell + collapse);
    if (!bubble) return;

    const view = portrait ? tall : wide;
    const [x, y] = view.points[bubble.point];
    const age = t - bubble.start;
    const light = 1 - 0.34 * twilight;
    pen.save();
    pen.translate(left + x * width / view.width, top + y * height / view.height);
    pen.scale(width / view.width, height / view.height);
    pen.lineCap = "round";

    if (age < bubble.swell) {
      const progress = age / bubble.swell;
      const radius = bubble.radius * (1 - (1 - progress) ** 2);
      pen.globalAlpha = light * Math.min(1, progress * 3);
      pen.fillStyle = "#905022";
      pen.beginPath();
      pen.ellipse(0, 0, radius, radius * 0.64, 0, 0, fullCircle);
      pen.fill();

      // A thin film catches the warm light just before it breaks.
      pen.strokeStyle = "#f6ce83";
      pen.lineWidth = radius * 0.29;
      pen.beginPath();
      pen.ellipse(0, -0.1, radius * 0.84, radius * 0.51, 0, 3.38, 4.86);
      pen.stroke();
    } else {
      // The dome disappears first. Its broken edge spreads and fades in place.
      const progress = (age - bubble.swell) / collapse;
      const radius = bubble.radius * (1 + 0.62 * (1 - (1 - progress) ** 2));
      pen.globalAlpha = light * 0.8 * (1 - progress) ** 1.3;
      pen.strokeStyle = "#ac662e";
      pen.lineWidth = 1.1;
      pen.beginPath();
      pen.ellipse(0, 0, radius, radius * 0.49, 0, 0.25, 2.73);
      pen.stroke();
      pen.strokeStyle = "#fada96";
      pen.beginPath();
      pen.ellipse(0, 0, radius, radius * 0.49, 0, 3.25, 5.5 - progress);
      pen.stroke();
    }
    pen.restore();
  };
})();
