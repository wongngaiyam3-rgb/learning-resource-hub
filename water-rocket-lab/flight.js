import {defaults} from './flight-settings.js';

const gravity = 9.81;
const rulerLength = 70;
const heightLimit = 34;
const dragRates = {low: 0.04, medium: 0.1, high: 0.2};
const nozzleFlow = {narrow: 0.65, standard: 1, wide: 1.6};
const nozzleWidth = {narrow: 0.6, standard: 1, wide: 1.45};

export function model(water, angle, design) {
  const baseSpeed = 8 + 17 * Math.sin(Math.PI * (water / 100) ** 0.75);
  const heading = angle * Math.PI / 180;

  if (!design?.version) {
    const horizontal = baseSpeed * Math.cos(heading);
    const vertical = baseSpeed * Math.sin(heading);
    const time = 2 * vertical / gravity;
    return {
      time,
      distance: Math.round(horizontal * time * 10) / 10,
      sprayDuration: time * 0.2,
      sprayWidth: 1,
      at(fraction) {
        const t = fraction * time;
        return {x: horizontal * t, y: Math.max(0, vertical * t - gravity * t * t / 2),
          angle: Math.atan2(vertical - gravity * t, horizontal)};
      },
    };
  }

  const {mass, drag, nozzle} = design;
  // Approximate the mass effect using the same reference launch energy.
  const effectiveWater = 4 * water;
  const speed = baseSpeed * Math.sqrt((defaults.mass + effectiveWater) / (mass + effectiveWater));
  const sprayDuration = (0.12 + 0.35 * water / 100) / nozzleFlow[nozzle];
  const horizontal = speed * Math.cos(heading);
  const vertical = Math.max(0.75, speed * Math.sin(heading) - gravity * sprayDuration / 2);
  const startX = horizontal * sprayDuration / 2;
  const startY = vertical * sprayDuration / 2;
  const dragRate = dragRates[drag] * defaults.mass / mass;
  const terminalSpeed = gravity / dragRate;

  // After a brief powered phase, use linear drag and constant gravity.
  const driftTime = t => (1 - Math.exp(-dragRate * t)) / dragRate;
  const altitude = t => startY + (vertical + terminalSpeed) * driftTime(t) - terminalSpeed * t;
  let lower = 0;
  let upper = 20;
  for (let i = 0; i < 40; i++) {
    const mid = (lower + upper) / 2;
    if (altitude(mid) > 0) lower = mid;
    else upper = mid;
  }
  const coastTime = (lower + upper) / 2;
  const time = sprayDuration + coastTime;
  return {
    time,
    distance: Math.round((startX + horizontal * driftTime(coastTime)) * 10) / 10,
    sprayDuration,
    sprayWidth: nozzleWidth[nozzle],
    at(fraction) {
      const t = fraction * time;
      if (t < sprayDuration) {
        const accelerationFactor = t * t / (2 * sprayDuration);
        return {x: horizontal * accelerationFactor, y: vertical * accelerationFactor, angle: heading};
      }
      const coast = t - sprayDuration;
      const decay = Math.exp(-dragRate * coast);
      return {
        x: startX + horizontal * driftTime(coast),
        y: Math.max(0, altitude(coast)),
        angle: Math.atan2((vertical + terminalSpeed) * decay - terminalSpeed, horizontal * decay),
      };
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
      drawPath(model(attempt.water, attempt.angle, attempt.design), 1, color);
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
        state.active.fraction * flight.time < flight.sprayDuration ? flight.sprayWidth : 0, 0);
    } else {
      drawRocket(start, base - 22, state.angle * Math.PI / 180, false, state.water);
    }
  }

  function drawScale(distance) {
    const end = start + rulerLength * scale;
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
    const step = width < 460 ? 20 : 10;
    const lastTick = Math.floor(rulerLength / step) * step;
    for (let meters = 0; meters <= lastTick; meters += step) {
      const x = start + meters * scale;
      context.beginPath();
      context.moveTo(x, base + 8);
      context.lineTo(x, base + 15);
      context.stroke();
      context.fillText(meters === lastTick ? `${meters} 米` : String(meters), x, base + 31);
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

  function drawRocket(x, y, angle, sprayWidth, water) {
    context.save();
    context.translate(x, y);
    context.rotate(Math.PI / 2 - angle);
    if (sprayWidth && images.spray.naturalWidth) {
      const jetWidth = 38 * sprayWidth;
      context.drawImage(images.spray, -jetWidth / 2, 4, jetWidth, 44);
    }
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
    scale = Math.min((width - start - 36) / rulerLength, (base - 95) / heightLimit);
    draw();
  }).observe(canvas);
  return draw;
}
