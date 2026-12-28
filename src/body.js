import * as T from 'three';

// Elliptical sections describe a sika's spine, neck and lower limbs in the bind pose.
// A compact surface net joins these profiles once at load time. All three deer share it.
// Short, broad proportions keep the feet readable even on a narrow screen.
export const pivot = new T.Vector3(-0.354, 0.865, 0);
export const headCenter = new T.Vector3(-0.536, 1.354, 0);
const torso = [
  [-0.648, 0.779, 0.009, 0.01],
  [-0.624, 0.777, 0.131, 0.119],
  [-0.569, 0.772, 0.218, 0.204],
  [-0.479, 0.766, 0.292, 0.264],
  [-0.365, 0.762, 0.337, 0.292],
  [-0.224, 0.749, 0.358, 0.312],
  [-0.062, 0.732, 0.359, 0.322],
  [0.074, 0.733, 0.348, 0.323],
  [0.198, 0.753, 0.345, 0.316],
  [0.31, 0.772, 0.346, 0.32],
  [0.419, 0.774, 0.326, 0.305],
  [0.529, 0.777, 0.282, 0.259],
  [0.616, 0.78, 0.211, 0.187],
  [0.669, 0.781, 0.136, 0.112],
  [0.693, 0.793, 0.007, 0.006],
];
const throat = [
  [0.655, -0.37, 0.048, 0.061],
  [0.778, -0.397, 0.216, 0.199],
  [0.872, -0.418, 0.263, 0.247],
  [0.979, -0.445, 0.236, 0.225],
  [1.072, -0.47, 0.21, 0.194],
  [1.188, -0.506, 0.196, 0.18],
  [1.284, -0.525, 0.179, 0.16],
  [1.37, -0.54, 0.134, 0.13],
  [1.425, -0.54, 0.028, 0.02],
];
export const foreX = (s) => (s > 0 ? -0.456 : -0.315);
export const hindX = (s) => (s > 0 ? 0.52 : 0.304);
function front(s) {
  const x = foreX(s);
  return [
    [0.046, x, 0.029, 0.03, s * 0.18],
    [0.085, x, 0.072, 0.072, s * 0.18],
    [0.15, x, 0.076, 0.073, s * 0.18],
    [0.235, mix(x, -0.393, 0.23), 0.078, 0.075, s * 0.182],
    [0.33, mix(x, -0.393, 0.43), 0.087, 0.081, s * 0.184],
    [0.446, mix(x, -0.393, 0.72), 0.11, 0.097, s * 0.181],
    [0.566, -0.397, 0.144, 0.117, s * 0.176],
    [0.714, -0.373, 0.172, 0.134, s * 0.158],
    [0.83, -0.362, 0.135, 0.102, s * 0.138],
    [0.947, -0.344, 0.02, 0.012, s * 0.12],
  ];
}
function rear(s) {
  const x = hindX(s);
  return [
    [0.045, x, 0.027, 0.026, s * 0.18],
    [0.088, x, 0.073, 0.071, s * 0.18],
    [0.154, x + 0.018, 0.074, 0.07, s * 0.181],
    [0.248, x + 0.048, 0.083, 0.077, s * 0.184],
    [0.309, x + 0.049, 0.087, 0.081, s * 0.183],
    [0.407, mix(x, 0.373, 0.31), 0.111, 0.092, s * 0.175],
    [0.519, mix(x, 0.307, 0.68), 0.151, 0.113, s * 0.172],
    [0.615, 0.344, 0.206, 0.148, s * 0.169],
    [0.747, 0.377, 0.233, 0.167, s * 0.15],
    [0.868, 0.383, 0.213, 0.145, s * 0.15],
    [0.977, 0.38, 0.13, 0.085, s * 0.135],
    [1.054, 0.371, 0.019, 0.017, s * 0.126],
  ];
}
const unit = 0.0175,
  nx = 92,
  ny = 88,
  nz = 46,
  slice = nx * ny;
const X = (i) => i * unit - 0.795,
  Y = (i) => i * unit - 0.008,
  Z = (i) => i * unit - 0.39375;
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
    uv.push((verts.getX(i) + 0.65) / 1.35, 0.166 + (0.883 - verts.getY(i)) * 0.54);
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
    const neck = clamp((-0.22 - x) * 4.8) * clamp((y - 0.79) * 2.3);
    const spine = clamp((y - 0.933) * 4) * clamp((0.28 - z) * 5.4);
    const bib = clamp((-0.527 - x + 0.018 * Math.cos(y * 28)) * 17) * clamp((y - 0.37) * 7);
    const chest = clamp((0.678 - y) * 5.8) * clamp((0.275 - z) * 12) * clamp((y - 0.278) * 7);
    const rump = clamp((x - 0.529) * 12) * clamp((0.918 - y) * 8) * clamp((y - 0.286) * 7);
    let col = blendColor(coat, deep, 0.4 * spine + 0.2 * neck);
    col = blendColor(col, white, Math.max(chest, bib, rump));
    col = blendColor(col, dark, clamp((0.35 - y) * 2.9));
    const shade =
      1 - 0.27 * clamp((0.721 - y) * 4) * clamp((0.22 - z) * 11) - 0.26 * clamp((y - 0.8) * 3.5) * neck;
    t.push(...col.map((c) => c * shade));
  }
  g.setAttribute('tint', new T.Float32BufferAttribute(t, 3));
  return g;
}
