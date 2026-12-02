// Local coordinates place the nozzle at the origin and the nose above it.
const shells = {
  60: {bands: 1, trim: '#43bca9', shadow: '#247e78'},
  100: {bands: 2, trim: '#f1ad43', shadow: '#ad6e25'},
  140: {bands: 3, trim: '#aa88ca', shadow: '#725b98'},
};
const fins = {
  low: {path: 'M8 -30 Q12 -21 18 -13 L18 -7 L9 -10 Z', color: '#37b3a7'},
  medium: {path: 'M8 -32 L22 -16 L23 -4 L9 -10 Z', color: '#ff9756'},
  high: {path: 'M8 -32 Q17 -31 27 -20 L29 -6 Q29 -2 25 -3 L9 -10 Z', color: '#ad91da'},
};
const mouths = {narrow: 3, standard: 6, wide: 9};
const outline = '#254853';
const bottle = new Path2D('M-6 -58 Q-13 -56 -13 -47 L-13 -22 Q-13 -16 -7 -10 L7 -10 Q13 -16 13 -22 L13 -47 Q13 -56 6 -58 Z');

export function paintRocket(ctx, design, water) {
  const shell = shells[design.mass];
  const fin = fins[design.drag];
  const mouth = mouths[design.nozzle];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = outline;
  function shape(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
    ctx.stroke(path);
  }
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side, 1);
    shape(new Path2D(fin.path), fin.color);
    ctx.restore();
  }
  const glass = ctx.createLinearGradient(-13, 0, 13, 0);
  glass.addColorStop(0, '#b1d7d8');
  glass.addColorStop(.38, '#f9ffff');
  glass.addColorStop(1, '#a0c5cc');
  shape(bottle, glass);
  ctx.save();
  ctx.clip(bottle);
  const level = -10 - 48 * water / 100;
  ctx.fillStyle = '#38aacf';
  ctx.fillRect(-13, level, 26, 48);
  ctx.fillStyle = '#b7f3ff';
  ctx.fillRect(-13, level, 26, water ? 1.4 : 0);
  ctx.fillStyle = '#ffffffb5';
  ctx.fillRect(-8, -50, 2.6, 28);
  for (let i = 0; i < shell.bands; i++) {
    const y = -48 + i * 6;
    ctx.fillStyle = shell.shadow;
    ctx.fillRect(-14, y, 28, 3.7);
    ctx.fillStyle = shell.trim;
    ctx.fillRect(-14, y, 28, 2.2);
  }
  ctx.restore();
  shape(new Path2D('M-12 -55 Q-7 -69 0 -75 Q7 -69 12 -55 Q0 -52 -12 -55 Z'), shell.trim);
  shape(new Path2D('M-8 -11 L8 -11 L8 -7 L-8 -7 Z'), '#526973');
  shape(new Path2D(`M-7 -7 H7 L${mouth} 0 H${-mouth} Z`), '#e6dabe');
  ctx.fillStyle = outline;
  ctx.fillRect(-mouth - 1, -1.4, 2 * mouth + 2, 2.5);
  ctx.restore();
}

export function paintPreview(canvas, design, water) {
  const ctx = canvas.getContext('2d');
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(2, 2);
  ctx.translate(34, 62);
  ctx.rotate(Math.PI * .43);
  ctx.scale(1.7, 1.7);
  paintRocket(ctx, design, water);
}
