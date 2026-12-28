import * as T from 'three';

const { sin, cos } = Math;
const tau = Math.PI * 2;
const vec = (x, y, z) => new T.Vector3(x, y, z);
export const rgb = (n) => [n >>> 16, (n >>> 8) & 255, n & 255].map((a) => a / 255);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
const position = (o, p, parent) => {
  o.position.set(...p);
  parent.add(o);
  return o;
};
export const joint = (p, parent) => position(new T.Group(), p, parent);

// A closed ring strip with a smooth normal across its UV seam.
export function surface(parent, mat, count, steps, point, reverse = false) {
  const p = [],
    t = [],
    uv = [],
    idx = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j <= steps; j++) {
      const u = i / (count - 1),
        v = j / steps;
      const [x, y, z, c = [1, 1, 1], tx = u, ty = v] = point(i, u, cos(v * tau), sin(v * tau), v);
      p.push(x, y, z);
      t.push(...c);
      uv.push(tx, ty);
      if (i + 1 < count && j < steps) {
        const a = i * (steps + 1) + j,
          b = a + steps + 1;
        if (reverse) idx.push(a, b, a + 1, a + 1, b, b + 1);
        else idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('tint', new T.Float32BufferAttribute(t, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const normal = geo.getAttribute('normal');
  for (let i = 0; i < count; i++) {
    const a = i * (steps + 1),
      b = a + steps;
    const n = vec().fromBufferAttribute(normal, a).add(vec().fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, n.x, n.y, n.z);
    normal.setXYZ(b, n.x, n.y, n.z);
  }
  const mesh = new T.Mesh(geo, mat);
  parent.add(mesh);
  return mesh;
}

export function stroke(parent, mat, rows, from, to = from, detail = 9) {
  const curve = new T.CatmullRomCurve3(rows.map(([x, y, z]) => vec(x, y, z)));
  const n = (rows.length - 1) * 3;
  const length = curve.getLength(),
    points = curve.getPoints(n),
    frames = curve.computeFrenetFrames(n, false);
  return surface(parent, mat, n + 1, detail, (i, u, c, s, v) => {
    const j = Math.min(rows.length - 2, Math.floor(i / 3));
    const r = T.MathUtils.lerp(rows[j][3], rows[j + 1][3], i / 3 - j);
    const p = points[i]
      .clone()
      .addScaledVector(frames.normals[i], r * c * (1 + 0.062 * cos(31 * v + 2 * u)))
      .addScaledVector(frames.binormals[i], r * s * (1 + 0.062 * cos(31 * v + 2 * u)));
    return [p.x, p.y, p.z, mix(from, to, Math.pow(u, 1.24)), u * length, v * 128];
  });
}
