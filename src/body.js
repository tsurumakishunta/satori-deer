import * as T from 'three';

// Elliptical sections describe a sika's spine, neck and lower limbs in the bind pose.
// A compact surface net joins these profiles once at load time. All three deer share it.
const torso = [
  [-0.732, 0.923, 0.032, 0.024],
  [-0.706, 0.912, 0.154, 0.11],
  [-0.651, 0.912, 0.243, 0.178],
  [-0.548, 0.921, 0.296, 0.21],
  [-0.424, 0.921, 0.313, 0.219],
  [-0.285, 0.917, 0.302, 0.227],
  [-0.13, 0.914, 0.284, 0.231],
  [0.025, 0.921, 0.275, 0.221],
  [0.166, 0.946, 0.253, 0.205],
  [0.274, 0.956, 0.248, 0.209],
  [0.386, 0.962, 0.265, 0.236],
  [0.5, 0.943, 0.282, 0.244],
  [0.613, 0.93, 0.264, 0.216],
  [0.71, 0.932, 0.219, 0.166],
  [0.766, 0.955, 0.133, 0.1],
  [0.79, 0.97, 0.003, 0.002],
];
const throat = [
  [0.75, -0.47, 0.012, 0.052],
  [0.86, -0.505, 0.181, 0.161],
  [0.956, -0.52, 0.217, 0.194],
  [1.068, -0.55, 0.207, 0.188],
  [1.164, -0.582, 0.18, 0.169],
  [1.27, -0.617, 0.148, 0.14],
  [1.371, -0.645, 0.129, 0.119],
  [1.459, -0.667, 0.115, 0.108],
  [1.55, -0.68, 0.103, 0.099],
  [1.602, -0.686, 0.062, 0.059],
  [1.635, -0.682, 0.003, 0.003],
];
function front(s) {
  const off = s > 0 ? -0.044 : 0.072;
  return [
    [0.053, -0.5 + off, 0.016, 0.016, 0.16 * s],
    [0.065, -0.499 + off, 0.029, 0.028, s * 0.16],
    [0.116, -0.473 + off, 0.034, 0.032, s * 0.16],
    [0.167, -0.474 + off, 0.027, 0.027, s * 0.16],
    [0.3, -0.476 + off * 0.87, 0.032, 0.029, s * 0.163],
    [0.342, -0.47 + off * 0.82, 0.045, 0.04, s * 0.163],
    [0.383, -0.47 + off * 0.72, 0.041, 0.037, s * 0.162],
    [0.47, -0.46 + off * 0.46, 0.044, 0.043, s * 0.157],
    [0.582, -0.479, 0.066, 0.057, s * 0.154],
    [0.666, -0.489, 0.087, 0.072, s * 0.16],
    [0.768, -0.507, 0.118, 0.092, s * 0.162],
    [0.889, -0.499, 0.15, 0.081, s * 0.153],
    [1.013, -0.472, 0.128, 0.064, s * 0.147],
    [1.118, -0.451, 0.015, 0.01, s * 0.14],
  ];
}
function rear(s) {
  const back = s > 0 ? 0.093 : -0.078;
  return [
    [0.05, 0.543 + back, 0.011, 0.011, s * 0.165],
    [0.061, 0.543 + back, 0.03, 0.027, s * 0.165],
    [0.113, 0.565 + back, 0.034, 0.032, s * 0.165],
    [0.164, 0.576 + back, 0.027, 0.027, s * 0.164],
    [0.302, 0.629 + back, 0.038, 0.032, s * 0.164],
    [0.337, 0.64 + back * 0.9, 0.049, 0.036, s * 0.163],
    [0.382, 0.606 + back * 0.85, 0.055, 0.039, s * 0.163],
    [0.464, 0.542 + back * 0.64, 0.076, 0.055, s * 0.162],
    [0.566, 0.442 + back * 0.42, 0.097, 0.07, s * 0.158],
    [0.626, 0.398, 0.127, 0.086, s * 0.155],
    [0.715, 0.423, 0.159, 0.105, s * 0.151],
    [0.832, 0.475, 0.196, 0.118, s * 0.146],
    [0.968, 0.48, 0.202, 0.115, s * 0.145],
    [1.102, 0.474, 0.143, 0.074, s * 0.14],
    [1.153, 0.454, 0.027, 0.022, s * 0.119],
  ];
}

const unit = 0.019,
  nx = 94,
  ny = 91,
  nz = 34,
  slice = nx * ny;
const X = (i) => i * unit - 0.896,
  Y = (i) => i * unit - 0.008,
  Z = (i) => i * unit - 0.312;
const axes = [1, nx, slice];
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, f) => a + (b - a) * f;
function section(rows, t) {
  let k = 0;
  while (k < rows.length - 2 && rows[k + 1][0] < t) k++;
  const a = rows[k],
    b = rows[k + 1],
    f = clamp((t - a[0]) / (b[0] - a[0]));
  const x = mix(a[1], b[1], f),
    r = mix(a[2], b[2], f),
    w = mix(a[3], b[3], f);
  const zz = mix(a[4] || 0, b[4] || 0, f);
  const end = Math.max(0, a[0] - t, t - b[0]);
  return { x, r, w, zz, end };
}
function distance(s, x, z) {
  const d = (x - s.x) / s.r,
    h = (z - s.zz) / s.w;
  return (Math.sqrt(d * d + h * h + (s.end * s.end) / (s.r * s.r)) - 1) * Math.min(s.r, s.w);
}
function blend(a, b, k) {
  const h = Math.max(0, k - Math.abs(a - b));
  return Math.min(a, b) - (h * h) / (4 * k);
}
function field() {
  const data = new Float32Array(slice * nz);
  const spine = Array.from({ length: nx }, (_, i) => section(torso, X(i)));
  const frontL = front(1),
    frontR = front(-1),
    backL = rear(1),
    backR = rear(-1);
  for (let j = 0; j < ny; j++) {
    const y = Y(j),
      neck = section(throat, y);
    const fore = [section(frontL, y), section(frontR, y)],
      hind = [section(backL, y), section(backR, y)];
    for (let k = 0; k < nz; k++) {
      const z = Z(k),
        s = z > 0 ? 0 : 1;
      for (let i = 0; i < nx; i++) {
        const x = X(i);
        let d = distance(spine[i], y, z);
        if (x < -0.1) d = blend(d, distance(neck, x, z), 0.117);
        d = blend(d, distance(x < 0 ? fore[s] : hind[s], x, z), 0.088);
        data[i + j * nx + k * slice] = d;
      }
    }
  }
  return data;
}

function surfaceNet() {
  const data = field();
  const vertices = new Int32Array(data.length);
  const points = [],
    faces = [];
  const offsets = [0, 1, nx, 1 + nx, slice, slice + 1, slice + nx, slice + nx + 1];
  const edges = [];
  for (let a = 0; a < 8; a++) for (let d = 0; d < 3; d++) if (!(a & (1 << d))) edges.push([a, d]);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const id = i + j * nx + k * slice;
        let mask = 0;
        for (let a = 0; a < 8; a++) if (data[id + offsets[a]] < 0) mask |= 1 << a;
        if (!mask || mask === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          n = 0;
        for (const [a, d] of edges) {
          const index = id + offsets[a],
            v = data[index],
            u = data[index + axes[d]];
          if (v < 0 === u < 0) continue;
          const f = v / (v - u);
          x += (a & 1) + (d === 0 ? f : 0);
          y += ((a >> 1) & 1) + (d === 1 ? f : 0);
          z += (a >> 2) + (d === 2 ? f : 0);
          n++;
        }
        const v = (vertices[id] = points.length / 3);
        points.push(X(i + x / n), Y(j + y / n), Z(k + z / n));
        for (let d = 0; d < 3; d++) {
          if (data[id] < 0 === data[id + axes[d]] < 0) continue;
          const du = axes[(d + 1) % 3],
            dv = axes[(d + 2) % 3];
          const b = vertices[id - du],
            c = vertices[id - du - dv],
            e = vertices[id - dv];
          if (data[id] < 0) faces.push(v, b, c, v, c, e);
          else faces.push(v, e, c, v, c, b);
        }
      }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(faces);
  // A mild neighbor average removes voxel quantization from knees and hooves.
  const adj = new Float32Array(points.length),
    count = new Uint8Array(points.length / 3);
  for (let i = 0; i < faces.length; i++) {
    const a = faces[i],
      b = faces[i % 3 === 2 ? i - 2 : i + 1];
    count[a]++;
    for (let k = 0; k < 3; k++) adj[a * 3 + k] += points[b * 3 + k];
  }
  const verts = geo.getAttribute('position');
  for (let i = 0; i < points.length; i++) {
    verts.array[i] = mix(points[i], adj[i] / count[Math.floor(i / 3)], 0.53);
  }
  geo.computeVertexNormals();
  const uv = [];
  for (let i = 0; i < verts.count; i++) {
    uv.push((verts.getX(i) + 0.75) / 1.54, 0.166 + (1.035 - verts.getY(i)) * 0.575);
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return geo;
}

let base;
export function deerskin(coat, blendColor, deep, white, dark) {
  base ??= surfaceNet();
  const g = new T.BufferGeometry();
  g.setIndex(base.index);
  for (const [key, attribute] of Object.entries(base.attributes)) g.setAttribute(key, attribute);
  const v = g.attributes.position,
    t = [];
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = Math.abs(v.getZ(i));
    const neck = clamp((-0.31 - x) * 4.7) * clamp((y - 0.75) * 2.5);
    const spine = clamp((y - 1.035) * 3.6) * clamp((0.2 - z) * 5);
    const throat = clamp((-0.713 - x + 0.077 * (1.6 - y)) * 15) * clamp((y - 0.875) * 3.5);
    const chest = clamp((0.95 - y) * 4.65) * clamp((0.2 - z) * 12) * clamp((y - 0.415) * 4);
    const rump = clamp((x - 0.602) * 9) * clamp((1.09 - y) * 7) * clamp((y - 0.56) * 6);
    let col = blendColor(coat, deep, 0.47 * spine + 0.44 * neck);
    col = blendColor(col, dark, clamp((y - 1.167) * 18) * clamp((0.067 - z) * 20) * clamp((x + 0.44) * 6));
    col = blendColor(col, white, Math.max(chest, throat, rump));
    col = blendColor(col, dark, clamp((0.53 - y) * 2.2));
    const shade =
      1 - 0.21 * clamp((0.92 - y) * 4) * clamp((0.16 - z) * 12) - 0.13 * clamp((1.65 - y) * 7) * neck;
    t.push(...col.map((c) => c * shade));
  }
  g.setAttribute('tint', new T.Float32BufferAttribute(t, 3));
  return g;
}
