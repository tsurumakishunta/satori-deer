import * as T from 'three';

// Section coordinates share the 1536 × 1024 summer coat atlas. The animal faces -X.
// Each row gives the distance along the bone, center, and two elliptical radii.
// Limbs also have an offset from the sagittal plane and their own atlas center.
export const origin = 820,
  ground = 1002,
  scale = 1 / 620;
const torso = [
  [419, 412, 4, 4],
  [437, 420, 57, 48],
  [470, 428, 102, 79],
  [502, 437, 131, 98],
  [536, 439, 144, 111],
  [580, 435, 150, 115],
  [633, 430, 155, 120],
  [688, 434, 154, 127],
  [754, 436, 154, 132],
  [834, 432, 162, 132],
  [892, 424, 165, 127],
  [957, 409, 155, 111],
  [1009, 397, 151, 111],
  [1074, 390, 155, 126],
  [1128, 386, 145, 123],
  [1173, 382, 127, 108],
  [1214, 379, 102, 83],
  [1240, 373, 75, 61],
  [1254, 368, 43, 38],
  [1261, 364, 4, 4],
];
const throat = [
  [149, 336, 5, 6],
  [169, 340, 33, 32],
  [192, 344, 48, 44],
  [226, 355, 57, 53],
  [260, 366, 68, 61],
  [286, 387, 82, 75],
  [318, 415, 96, 83],
  [364, 446, 108, 93],
  [395, 474, 115, 100],
  [435, 508, 111, 105],
  [481, 538, 94, 98],
  [534, 557, 73, 68],
  [570, 571, 22, 26],
  [576, 574, 4, 4],
];
function foreleg(side) {
  const far = side < 0,
    start = side * 76;
  return [
    [328, 593, 6, 5, start],
    [366, 594, 54, 28, start],
    [418, 589, 80, 50, start],
    [480, 590, 79, 57, start],
    [535, 600, 64, 51, start],
    [590, 597, 48, 38, start, 607],
    [636, far ? 615 : 587, 37, 31, start, 602],
    [686, far ? 625 : 577, 28, 26, start, 598],
    [722, far ? 631 : 569, 27, 25, start, 594],
    [746, far ? 633 : 567, 27, 24, start, 592],
    [781, far ? 638 : 564, 20, 19, start, 590],
    [850, far ? 645 : 556, 17, 16, start, 587],
    [905, far ? 650 : 550, 18, 17, start, 585],
    [936, far ? 650 : 547, 22, 20, start, 582],
    [952, far ? 644 : 541, 20, 19, start, 577],
    [980, far ? 631 : 528, 19, 18, start, 571],
    [988, far ? 627 : 524, 7, 9, start, 568],
  ];
}
const nearHind = [
  [279, 1092, 6, 8],
  [314, 1096, 73, 46],
  [373, 1100, 109, 65],
  [438, 1105, 125, 74],
  [485, 1103, 117, 71],
  [525, 1094, 105, 65],
  [564, 1105, 93, 61],
  [606, 1146, 80, 50, 0, 1171],
  [643, 1190, 63, 40, 0, 1220],
  [674, 1228, 49, 32, 0, 1254],
  [708, 1249, 33, 25, 0, 1266],
  [743, 1261, 24, 21, 0, 1276],
  [812, 1271, 19, 18, 0, 1286],
  [891, 1283, 19, 18, 0, 1300],
  [934, 1286, 22, 20, 0, 1304],
  [950, 1282, 21, 19, 0, 1300],
  [978, 1272, 19, 18, 0, 1290],
  [989, 1267, 7, 9, 0, 1284],
];
const farHind = [
  [279, 1092, 6, 8],
  [314, 1096, 73, 46],
  [373, 1100, 109, 65],
  [438, 1105, 125, 74],
  [485, 1103, 117, 71],
  [525, 1084, 102, 65],
  [562, 1070, 76, 60],
  [602, 1078, 56, 48, 0, 1070],
  [655, 1118, 43, 36, 0, 1107],
  [692, 1142, 40, 30, 0, 1123],
  [728, 1142, 30, 22, 0, 1124],
  [775, 1133, 23, 20, 0, 1110],
  [827, 1116, 20, 18, 0, 1090],
  [898, 1091, 20, 18, 0, 1062],
  [934, 1080, 23, 20, 0, 1044],
  [954, 1067, 22, 19, 0, 1029],
  [980, 1047, 19, 17, 0, 1011],
  [988, 1041, 8, 9, 0, 1005],
];
const legs = [
  foreleg(1),
  foreleg(-1),
  nearHind.map((r) => [...r.slice(0, 4), 83, r[5]]),
  farHind.map((r) => [...r.slice(0, 4), -83, r[5]]),
];
export const hooves = legs.map((l) => [l.at(-2)[1] - origin, l.at(-2)[4]]);
const unit = 8.25,
  nx = 134,
  ny = 113,
  nz = 43,
  slice = nx * ny;
const X = (i) => i * unit + 250,
  Y = (i) => i * unit - 2,
  Z = (i) => (i - 21) * unit;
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
  const u = mix(a[5] ?? a[1], b[5] ?? b[1], f);
  return { x, r, w, zz, end, u };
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
  const [frontL, frontR, backL, backR] = legs;
  for (let j = 0; j < ny; j++) {
    const y = ground - Y(j),
      neck = section(throat, y);
    const fore = [section(frontL, y), section(frontR, y)],
      hind = [section(backL, y), section(backR, y)];
    for (let k = 0; k < nz; k++) {
      const z = Z(k),
        s = z > 0 ? 0 : 1;
      for (let i = 0; i < nx; i++) {
        const x = X(i);
        let d = distance(spine[i], y, z);
        if (x < 700) d = blend(d, distance(neck, x, z), 57);
        d = blend(d, distance(x < origin ? fore[s] : hind[s], x, z), 42);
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
        points.push(X(i + x / n) - origin, Y(j + y / n), Z(k + z / n));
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

  const uv = [],
    tint = [];
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i) + origin,
      y = ground - verts.getY(i),
      z = verts.getZ(i);
    const neck = section(throat, y),
      spine = section(torso, x);
    // Leave a margin around the fur for the mip filters at small screen sizes.
    let u = mix(x, 1090, 0.014),
      v = mix(y, spine.x, 0.101);
    const neckMask = clamp((586 - x) / 130) * clamp((546 - y) / 139);
    const nx = neck.x + (x - neck.x) * 0.76;
    u = mix(u, Math.max(neck.x - neck.r + 13, Math.min(neck.x + neck.r - 13, nx)), neckMask);
    v = mix(v, Math.max(184, y + 5), neckMask);
    if (x > 1140) u -= clamp((x - 1140) / 90) * 35;
    if (y > 476) {
      const leg = section(legs[(x < origin ? 0 : 2) + (z < 0 ? 1 : 0)], y);
      const weight = clamp((y - 484) / 106) * clamp((leg.r + 32 - Math.abs(x - leg.x)) / 32);
      const width = x < origin ? Math.min(leg.r * 0.68, 17) : leg.r * 0.68;
      u = mix(u, leg.u + width * ((0.9 * (x - leg.x)) / leg.r + (0.17 * (z - leg.zz)) / leg.w), weight);
      v = mix(v, Math.min(y, 970), weight);
    }
    uv.push(u, v);
    const under = clamp((y - 469) / 116) * clamp((104 - Math.abs(z)) / 72);
    const shadow = clamp((344 - y) / 108) * clamp((442 - x) / 84);
    const depth = clamp((y - 400) / 190) * clamp(-z / 63);
    const shade =
      (1 - 0.29 * under) * (1 - 0.43 * shadow) * (1 - 0.18 * depth) * (1 - 0.27 * clamp((y - 767) / 185));
    tint.push(shade, shade, shade);
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('tint', new T.Float32BufferAttribute(tint, 3));
  return geo;
}
let base;
export function deerskin() {
  return (base ??= surfaceNet());
}
