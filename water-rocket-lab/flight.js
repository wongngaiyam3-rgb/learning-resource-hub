const gravity = 9.81;

export function model(water, angle) {
  const speed = 8 + 17 * Math.sin(Math.PI * (water / 100) ** 0.75);
  const heading = angle * Math.PI / 180;
  const horizontal = speed * Math.cos(heading);
  const vertical = speed * Math.sin(heading);
  const time = 2 * vertical / gravity;
  return {
    time,
    distance: Math.round(horizontal * time * 10) / 10,
    at(fraction) {
      const t = fraction * time;
      return {x: horizontal * t, y: Math.max(0, vertical * t - gravity * t * t / 2),
        angle: Math.atan2(vertical - gravity * t, horizontal)};
    },
  };
}

export const routeColors = {recent: '#007461', previous: '#ad4b13'};

export function fieldView(canvas, currentState) {
  const context = canvas.getContext('2d');
  const images = {};
  for (const name of ['rocket', 'spray', 'flag']) {
    const art = new Image();
    art.onload = () => draw();
    art.src = `assets/${name}.webp`;
    images[name] = art;
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let base = 0;
  let start = 0;
  let scale = 1;

  function draw() {
    if (!width || !height) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    const state = currentState();
    drawScale(state.active ? null : state.paths.at(-1)?.distance);
    drawStand();

    for (const [index, attempt] of state.paths.entries()) {
      const color = index === 0 && (state.paths.length > 1 || state.active) ?
        routeColors.previous : routeColors.recent;
      drawPath(model(attempt.water, attempt.angle), 1, color);
    }
    state.paths.forEach((attempt, index) => {
      const overlapping = index === 1 && Math.abs(attempt.distance - state.paths[0].distance) * scale < 20;
      drawFlag(attempt, overlapping ? state.paths[0].number : null, index === 0 && state.paths.length > 1 ?
        routeColors.previous : routeColors.recent);
    });

    if (state.active) {
      const flight = state.active.flight;
      drawPath(flight, state.active.fraction, routeColors.recent);
      const point = flight.at(state.active.fraction);
      drawRocket(start + point.x * scale, base - point.y * scale - 19, point.angle,
        state.active.fraction < 0.2, 0);
    } else {
      drawRocket(start, base - 22, state.angle * Math.PI / 180, false, state.water);
    }
  }

  function drawScale(distance) {
    const end = start + 65 * scale;
    context.fillStyle = '#f8fff2ed';
    context.fillRect(start - 13, base + 7, end - start + 28, 33);
    if (distance !== null && distance !== undefined) {
      const length = distance * scale;
      context.fillStyle = '#f5d46e';
      context.fillRect(start, base + 8, length, 20);
      context.fillStyle = '#126a57';
      context.fillRect(start + length - 2, base + 6, 4, 25);
    }
    context.strokeStyle = '#2a6b60';
    context.lineWidth = 1.25;
    context.beginPath();
    context.moveTo(start, base + 8);
    context.lineTo(end, base + 8);
    context.stroke();
    context.font = '700 13px system-ui';
    context.textAlign = 'center';
    context.fillStyle = '#183f39';
    for (let meters = 0; meters <= 60; meters += width < 460 ? 20 : 10) {
      const x = start + meters * scale;
      context.beginPath();
      context.moveTo(x, base + 8);
      context.lineTo(x, base + 15);
      context.stroke();
      context.fillText(meters === 60 ? '60 米' : String(meters), x, base + 31);
    }
  }

  function drawStand() {
    context.strokeStyle = '#33544e';
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(start - 13, base);
    context.lineTo(start, base - 15);
    context.lineTo(start + 13, base);
    context.stroke();
  }

  function drawPath(flight, fraction, color) {
    const count = Math.max(1, Math.ceil(fraction * 100));
    context.beginPath();
    for (let step = 0; step <= count; step++) {
      const point = flight.at(fraction * step / count);
      const x = start + point.x * scale;
      const y = base - point.y * scale;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.setLineDash([7, 7]);
    context.strokeStyle = '#fffffff0';
    context.lineWidth = 6;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = 3.2;
    context.stroke();
    context.setLineDash([]);
  }

  function drawFlag(attempt, otherNumber, color) {
    const x = start + attempt.distance * scale;
    if (images.flag.naturalWidth) context.drawImage(images.flag, x - 10, base - 35, 35, 35);
    const label = otherNumber ? `#${otherNumber} · #${attempt.number}` : `#${attempt.number}`;
    context.font = '800 13px system-ui';
    const box = context.measureText(label).width + 14;
    context.fillStyle = color;
    context.fillRect(x - box / 2, base - 57, box, 20);
    context.textAlign = 'center';
    context.fillStyle = '#fff';
    context.fillText(label, x, base - 42);
  }

  function drawRocket(x, y, angle, spray, water) {
    context.save();
    context.translate(x, y);
    context.rotate(Math.PI / 2 - angle);
    if (spray && images.spray.naturalWidth) context.drawImage(images.spray, -19, 4, 38, 44);
    if (images.rocket.naturalWidth) context.drawImage(images.rocket, -21, -59, 42, 68);
    if (water) {
      context.save();
      context.beginPath();
      if (context.roundRect) context.roundRect(-9, -41, 18, 42, 7);
      else context.rect(-9, -41, 18, 42);
      context.clip();
      context.fillStyle = '#eafdffee';
      context.fillRect(-9, -41, 18, 42);
      context.fillStyle = '#118dcc';
      context.fillRect(-9, 1 - 42 * water / 100, 18, 42 * water / 100);
      context.restore();
    }
    context.restore();
  }

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    base = height * 0.857;
    start = width < 460 ? 30 : 51;
    scale = Math.min((width - start - 36) / 65, (base - 95) / 32);
    draw();
  }).observe(canvas);
  return draw;
}
