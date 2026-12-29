// Parts in brackets are set as stacked fractions. A leading ^ raises the next run.
const formulae = [
  ['E = mc²'],
  ['e', '^iπ', ' + 1 = 0'],
  ['F = ', ['G M m', 'r²']],
  ['a² + b² = c²'],
  ['E = hν'],
  ['λ = ', ['h', 'p']],
  ['A = πr²'],
  ['∫ x dx = ', ['x²', '2'], ' + C'],
  ['c = λν'],
  ['Δx Δp ≥ ', ['ℏ', '2']],
  ['V = ', ['4πr³', '3']],
  ['sin²θ + cos²θ = 1'],
  ['p = mv'],
  ['τ = 2π'],
  ['v = ', ['dx', 'dt']],
  ['F = ma'],
  ['∇ · B = 0'],
  ['K = ', ['mv²', '2']],
];
const tau = Math.PI * 2;
const { sin, cos, floor, abs, min, max } = Math;
const ease = (t) => {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
};
const wrap = (v, n) => ((v % n) + n) % n;

// Cache small, high-resolution plates. No font requests or text measurement in the frame loop.
function typeset(parts, warm) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d');
  const em = 46;
  function font(size) {
    c.font = 'italic ' + size + 'px "Times New Roman", "Cambria Math", serif';
  }
  const runs = [];
  let x = 0;
  for (const part of parts) {
    const fraction = Array.isArray(part),
      sup = !fraction && part.startsWith('^');
    const strings = fraction ? part : [sup ? part.slice(1) : part];
    const size = em * (fraction ? 0.78 : sup ? 0.68 : 1);
    font(size);
    const width = Math.max(...strings.map((s) => c.measureText(s).width)) + (fraction ? 11 : 0);
    runs.push({ x: x + width / 2, width, size, strings, sup });
    x += width + (sup ? 3 : 0);
  }
  canvas.width = Math.ceil(x + 54);
  canvas.height = em * 2.45;
  c.translate(27, canvas.height / 2);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.fillStyle = warm ? '#ffe5a8' : '#d2f1ff';
  c.strokeStyle = '#08112aba';
  for (const { x, width, size, strings, sup } of runs) {
    font(size);
    if (strings.length === 2) c.fillRect(x - width / 2, -1, width, 2.2);
    for (let j = 0; j < strings.length; j++) {
      const y = strings.length === 2 ? (j - 0.5) * em * 0.88 : sup ? -em * 0.39 : 0;
      c.shadowBlur = 0;
      c.lineWidth = 3.5;
      c.strokeText(strings[j], x, y);
      c.shadowColor = warm ? '#fdb64a' : '#60b5ff';
      c.shadowBlur = 10;
      c.fillText(strings[j], x, y);
    }
  }
  return canvas;
}
const shortForms = [0, 1, 2, 4, 5, 6, 8, 12, 13, 14, 15, 17];
const plates = new Map();
function formula(index, warm) {
  const key = index * 2 + Number(warm);
  if (!plates.has(key)) plates.set(key, typeset(formulae[index], warm));
  return plates.get(key);
}

// Signals travel between stars as more branches appear.
const nodes = [
  [-0.36, -0.25],
  [-0.55, -0.84],
  [-0.99, -0.6],
  [-1.37, -0.87],
  [-1.28, -0.1],
  [-0.91, 0.29],
  [-1.21, 0.73],
  [-0.63, 0.92],
  [0.04, -0.96],
  [0.58, -0.65],
  [0.97, -0.9],
  [1.31, -0.52],
  [0.96, -0.16],
  [1.49, 0.1],
  [1.18, 0.53],
  [0.69, 0.34],
  [0.66, 0.87],
  [0.2, 0.65],
];
const branches = [
  [0, 1, 2, 3, 4, 5, 6, 7],
  [1, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
  [0, 2, 4, 6],
  [8, 10],
  [9, 12, 15, 17],
  [11, 13],
  [14, 16],
  [5, 7],
];
function constellation(c, r, clock, power, alpha, id) {
  const positions = nodes.map(([x, y], i) => [
    (x + 0.067 * sin(clock * 0.83 + i * 2.3 + id)) * r,
    (y + 0.05 * cos(clock * 0.95 + i * 3.7 + id)) * r,
  ]);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = max(0.65, r * 0.0057);
  c.strokeStyle = '#95d5ff';
  const signal = clock * 4.55;
  const hot = new Float32Array(nodes.length);
  for (let branch = 0; branch < branches.length; branch++) {
    const path = branches[branch];
    const weight = branch < 2 ? 1 : ease((power - 0.17 - 0.06 * branch) * 4);
    if (!weight) continue;
    for (let j = 1; j < path.length; j++) {
      const [x, y] = positions[path[j - 1]],
        [u, v] = positions[path[j]];
      const phase = wrap(signal + 0.6 * branch - j, 5.35);
      const strength = alpha * weight;
      c.globalAlpha = strength * (0.28 + 0.14 * power);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      if (phase > 1.55) continue;
      const mix = min(1, phase),
        tail = max(0, phase - 0.55);
      const a = x + (u - x) * mix,
        b = y + (v - y) * mix;
      c.globalAlpha = strength * min(1, (1.55 - phase) * 2);
      c.beginPath();
      c.moveTo(x + (u - x) * tail, y + (v - y) * tail);
      c.lineTo(a, b);
      c.stroke();
      c.fillStyle = '#f0fdff';
      c.beginPath();
      c.arc(a, b, max(1.1, r * 0.011), 0, tau);
      c.fill();
      hot[path[j]] = max(hot[path[j]], 1 - abs(phase - 1) * 1.8);
    }
  }
  for (let i = 0; i < positions.length; i++) {
    const [x, y] = positions[i],
      pulse = hot[i];
    const size = max(1.3, r * 0.0105) * (1 + pulse * 0.66);
    c.globalAlpha = alpha * (0.6 + 0.4 * pulse);
    c.fillStyle = '#bde8ff';
    c.beginPath();
    c.arc(x, y, size, 0, tau);
    c.fill();
    if (pulse > 0) {
      c.globalAlpha = alpha * pulse * 0.7;
      c.beginPath();
      c.arc(x, y, size * (6 - 4 * pulse), 0, tau);
      c.stroke();
    }
  }
  c.restore();
}

export function drawThought(
  c,
  r,
  { age, progress, id, seed, menu, fade, compact, left = Infinity, right = Infinity }
) {
  const clock = menu ? age * 0.43 : age * (1 + progress * progress * 0.44);
  const power = menu ? 0.46 : progress;
  const strength = menu ? 0.72 : ease(age / 0.21) * fade;
  if (strength < 0.004) return;
  c.save();
  const span = compact ? 1.13 : menu ? 1.2 : 1.29;
  const extent = (space) => min(r * span, max(0.35 * r, space - 0.34 * r));
  const width = (extent(left) + extent(right)) / 2;
  const center = (extent(right) - extent(left)) / 2;
  c.scale(1 + 0.25 * (1 - fade), 1 + 0.19 * (1 - fade));
  constellation(c, r * (compact ? 0.87 : 1), clock, power, strength * (0.7 + power * 0.28), id);
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingQuality = 'medium';
  // Three curved paths pass behind the animal. Perspective, drift and fade vary by depth.
  const tracks = [
    [-0.63, 0.205, 0.38, 0.98],
    [-0.015, -0.148, 0.62, 1.08],
    [0.56, 0.14, 0.29, 0.9],
  ];
  for (let lane = 0; lane < tracks.length; lane++) {
    const [height, slope, speed, zoom] = tracks[lane];
    const gain = lane === 2 && compact ? ease((power - 0.46) * 4) : 1;
    if (!gain) continue;
    const shift = clock * speed + id * 0.175 + lane * 0.27 + 0.132;
    const step = floor(shift),
      phase = shift - step;
    for (let j = -1; j <= 1; j++) {
      const u = (j + phase - 0.5) * 1.054;
      if (abs(u) > 1.12) continue;
      const brightness = ease((1.12 - abs(u)) / 0.39);
      const sequence = seed + lane * 5 + (step - j) * 7;
      const idx = r < 93 ? shortForms[wrap(sequence, shortForms.length)] : wrap(sequence, formulae.length);
      const sprite = formula(idx, lane !== 1);
      const z = 1 - 0.18 * u * u;
      const size = min(
        min(width * 1.07, (compact ? 1.18 : 1.22) * r) / sprite.width,
        (max(14.8, r * (menu ? 0.135 : 0.178)) * z * zoom) / 46
      );
      const dx = center + width * u,
        dy = r * (height + slope * u + 0.095 * (u * u - 0.5));
      c.save();
      c.globalAlpha = strength * gain * brightness * (0.87 + 0.13 * power);
      c.translate(dx, dy);
      c.rotate(((slope + 0.19 * u) / span) * 0.7);
      if (!menu && power > 0.28) {
        const start = -sprite.width * size * 0.42;
        const trail = c.createLinearGradient(start - r * 0.5, 0, start, 0);
        trail.addColorStop(0, '#adcaff00');
        trail.addColorStop(1, lane === 1 ? '#afedff98' : '#ffda8c8c');
        c.fillStyle = trail;
        c.fillRect(start - r * 0.5, 0, r * 0.5, Math.min(1.35, (power - 0.28) * 2.2));
      }
      c.scale(size, size);
      c.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
      c.restore();
    }
  }
  c.restore();
}
