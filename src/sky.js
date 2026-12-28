const PI = Math.PI,
  TAU = 2 * PI;
function star(c, x, y, r, color, ratio = 0.65) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + 0.1 * r, y - 0.12 * r, x + ratio * r, y);
  c.quadraticCurveTo(x + 0.1 * r, y + 0.1 * r, x, y + r);
  c.quadraticCurveTo(x - 0.1 * r, y + 0.12 * r, x - ratio * r, y);
  c.quadraticCurveTo(x - 0.1 * r, y - 0.12 * r, x, y - r);
  c.fill();
}
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
function ring(c, r, color, l = 1, a = 0, b = TAU) {
  c.beginPath();
  c.arc(0, 0, r, a, b);
  c.lineWidth = l;
  c.strokeStyle = color;
  c.stroke();
}
function radial(c, x, y, r, colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function haloArt() {
  const a = document.createElement('canvas');
  a.width = a.height = 1200;
  const c = a.getContext('2d');
  c.translate(600, 600);
  radial(c, 0, 0, 566, ['#ffec9b66', '#ffcf5e2c', '#ffc65412', '#ffdd5000']);
  c.shadowColor = '#ffb651';
  c.shadowBlur = 11;
  ring(c, 415, '#ffdd94c7', 2.2);
  ring(c, 399, '#ffdb995c', 1.35);
  ring(c, 310, '#ffdc924a', 1.4);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    ring(c, 443, '#fbe3a78a', 1.45, a + 0.059, a + 0.302);
  }
  for (let i = 0; i < 144; i++) {
    c.rotate(TAU / 144);
    const big = i % 12 === 11;
    c.beginPath();
    c.moveTo(0, 399);
    c.lineTo(0, big ? 367 : i % 3 === 2 ? 383 : 393);
    c.lineWidth = big ? 2.4 : 1.6;
    c.strokeStyle = big ? '#ffd88cc7' : '#ffe9a471';
    c.stroke();
    if (i % 18 === 17) {
      dot(c, 0, 415, 7, '#fff4c1');
      star(c, 0, 415, i % 36 === 35 ? 36 : 20, '#ffe3a0');
      dot(c, 0, 471, 2.6, '#ffe0a3');
    } else if (i % 6 === 5) {
      dot(c, 0, 415, 3, '#fff0ba');
    }
  }
  c.rotate(-0.37);
  c.beginPath();
  c.ellipse(0, 0, 548, 126, 0, 0, TAU);
  c.lineWidth = 1.9;
  c.strokeStyle = '#ffdf9cd6';
  c.stroke();
  for (const v of [0.36, 1.54, 2.97, 4.65]) {
    const x = Math.cos(v) * 548,
      y = Math.sin(v) * 126;
    radial(c, x, y, 44, ['#ffb752ad', '#ffbf6600']);
    dot(c, x, y, 6, '#fff8c3');
    star(c, x, y, 21, '#ffeba6');
  }
  return a;
}

export function sky(backCanvas, frontCanvas) {
  const back = backCanvas.getContext('2d');
  const front = frontCanvas.getContext('2d');
  let w, h, scale;
  const halo = haloArt();
  const dust = Array.from({ length: 107 }, () => Array.from({ length: 5 }, Math.random));
  const sparks = Array.from({ length: 70 }, () => Array.from({ length: 4 }, Math.random));
  const bits = [];
  function resize(width, height, ratio) {
    scale = ratio;
    w = width;
    h = height;
    for (const c of [back, front]) {
      c.canvas.width = Math.round(w * scale);
      c.canvas.height = Math.round(h * scale);
      c.setTransform(scale, 0, 0, scale, 0, 0);
    }
  }
  function begin(t, ascend) {
    back.clearRect(0, 0, w, h);
    front.clearRect(0, 0, w, h);
    if (ascend > 0) {
      back.fillStyle = 'rgba(18,3,62,' + ascend * 0.54 + ')';
      back.fillRect(0, 0, w, h);
    }
    back.globalCompositeOperation = 'lighter';
    for (const [x, y, r, p] of sparks) {
      const X = x * w,
        Y = y * 0.61 * h;
      const a = (0.5 + 0.5 * Math.sin(t * 1.9 + p * 10)) ** 3;
      back.globalAlpha = a * 0.85;
      star(back, X, Y, 1.8 + 3.4 * r, '#b0d2ff');
      dot(back, X, Y, 0.97, '#e8feff');
    }
    for (let i = 0; i < 2; i++) {
      const a = ((t + 4 * i) % 9) / 1.5;
      if (a > 1) continue;
      const x = w * (0.63 - 0.38 * i + 0.16 * Math.cos(Math.floor((t + 4 * i) / 9) * 14)) - 0.31 * h * a;
      const y = h * (0.058 + 0.12 * i + 0.183 * a);
      const trail = back.createLinearGradient(x, y, x + h * 0.168, y - h * 0.099);
      trail.addColorStop(0, '#fffde9');
      trail.addColorStop(1, '#8ea5ff00');
      back.globalAlpha = Math.sin(a * PI) * 0.93;
      back.strokeStyle = trail;
      back.lineWidth = 1.35;
      back.beginPath();
      back.moveTo(x, y);
      back.lineTo(x + h * 0.168, y - h * 0.099);
      back.stroke();
      star(back, x, y, 4, '#fffdeb');
    }
    back.globalAlpha = 1;
  }
  function aura(x, y, r, t, intensity, large = false, rapture = 0) {
    const c = back;
    if (intensity <= 0.006 || r <= 1) return;
    c.save();
    c.translate(x, y);
    c.globalAlpha = intensity;
    c.rotate(0.04 * Math.sin(t * 0.24));
    if (rapture) {
      c.globalAlpha = rapture;
      radial(c, 0, 0, r * 2, ['#ffeec1c4', '#f7bbff63', '#8d71ff21', '#34008c00']);
      c.save();
      c.rotate(t * 0.19);
      for (let i = 0; i < 60; i++) {
        c.rotate(TAU / 60);
        const d = r * (1.16 + 0.56 * Math.sin(i * 51 + t * 0.85) ** 2);
        c.strokeStyle = '#fff9c679';
        c.beginPath();
        c.moveTo(r * 0.76, 0);
        c.lineTo(d, 0);
        c.stroke();
      }
      c.restore();
      c.globalAlpha = intensity;
    }
    const size = ((r * 600) / 415) * (1 + 0.009 * Math.sin(t * 2));
    c.drawImage(halo, -size, -size, size * 2, size * 2);
    c.rotate(t * 0.145);
    for (let i = 0; i < 32; i++) {
      c.rotate(TAU / 32);
      const d = r * (0.76 + 0.65 * (0.5 + 0.5 * Math.sin(i * 436.91)));
      const f = 0.5 + 0.5 * Math.sin(t * 1.9 + i * 26.14);
      c.globalAlpha = intensity * f;
      const rad = (large ? 1 : 0.7) * (i % 5 === 0 ? 9 : 3.3);
      star(c, 0, d, rad, '#ffe5a5');
      dot(c, 0, d, rad * 0.29, '#fff6c5');
    }
    c.restore();
  }
  function burst(x, y, t, successful) {
    for (let j = 0; j < (successful ? 13 : 8); j++) {
      const a = Math.random() * TAU,
        v = (0.046 + 0.146 * Math.random()) * Math.min(w, h);
      bits.push({
        x,
        y,
        t,
        dx: v * Math.cos(a),
        dy: v * Math.sin(a) + h * 0.03,
        life: 0.39 + Math.random() * 0.38,
        r: 2 + Math.random() * 4,
        star: successful && j % 3 === 0,
      });
    }
  }
  // Separate the feedback from the face, so the smile stays visible while chewing.
  const affection = [];
  function hearts(x, y, unit, t) {
    for (const side of [-1, 1])
      affection.push({
        x: x + side * 0.529 * unit,
        y: y + 0.35 * unit,
        t: t + (side < 0 ? 0.12 : 0.04),
        side,
        radius: Math.max(6, unit * (side < 0 ? 0.055 : 0.078)),
      });
  }
  function drawHearts(c, t) {
    for (let i = affection.length - 1; i >= 0; i--) {
      const a = affection[i],
        f = (t - a.t) / 0.82;
      if (f > 1) {
        affection.splice(i, 1);
        continue;
      }
      if (f < 0) continue;
      const r = a.radius * Math.min(1, f * 6) * (1 + 0.15 * Math.sin(f * PI * 2));
      c.save();
      c.translate(a.x + (1.4 * f + 0.44 * Math.sin(f * PI)) * a.side * r, a.y - r * 2.87 * f);
      c.rotate(0.22 * a.side);
      c.globalAlpha = Math.min(1, (1 - f) * 3.8);
      const tint = c.createLinearGradient(0, -r, 0, r);
      tint.addColorStop(0, '#ffb2ae');
      tint.addColorStop(1, '#ff526f');
      c.fillStyle = tint;
      c.shadowColor = '#ff6283';
      c.shadowBlur = r;
      c.beginPath();
      c.moveTo(0, r * 0.89);
      c.bezierCurveTo(-0.26 * r, 0.69 * r, -1.09 * r, 0.06 * r, -r, -0.46 * r);
      c.bezierCurveTo(-0.9 * r, -r, -0.24 * r, -r, 0, -0.46 * r);
      c.bezierCurveTo(0.24 * r, -r, 0.9 * r, -r, r, -0.46 * r);
      c.bezierCurveTo(1.09 * r, 0.06 * r, 0.26 * r, 0.69 * r, 0, r * 0.89);
      c.fill();
      c.shadowBlur = 0;
      dot(c, -0.57 * r, -0.47 * r, 0.144 * r, '#fff2da');
      c.restore();
    }
  }
  function finish(t) {
    const c = front;
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, f, s] of dust) {
      const X = x * w + Math.sin(t * 0.31 + s * 20) * 22;
      const Y = (0.52 + y * 0.51) * h + Math.sin(t * 0.71 + x * 93) * 17;
      const size = (0.5 + r ** 4 * 2.45) * Math.min(1.45, h / 790);
      c.globalAlpha = (0.54 + 0.43 * Math.sin(t * 1.58 + f * 16)) * (0.33 + y * 0.67);
      radial(c, X, Y, 8 * size, ['#ffb936a0', '#ffa2182b', '#ffc10000']);
      dot(c, X, Y, size, '#ffdf7a');
    }
    c.globalCompositeOperation = 'source-over';
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i],
        age = t - b.t;
      if (age > b.life) {
        bits.splice(i, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, (1 - age / b.life) * 2);
      c.save();
      c.translate(b.x + b.dx * age, b.y + b.dy * age + h * 0.29 * age ** 2);
      c.rotate(age * 7);
      if (b.star) star(c, 0, 0, b.r * 2, '#fff6c5');
      else {
        c.fillStyle = i % 2 ? '#ffd28a' : '#b67739';
        c.fillRect(-b.r * 0.5, -b.r * 0.5, b.r, b.r * 0.89);
      }
      c.restore();
    }
    c.globalAlpha = 1;
    drawHearts(c, t);
  }
  return { begin, aura, finish, burst, hearts, resize };
}
