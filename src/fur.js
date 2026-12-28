import * as T from 'three';

// Short tapered guard hairs break up the silhouettes. Sample the rest surface
// once. Root, tip and the underlying skin follow the same vertex deformation.
const cache = new Map();
function comb(geo, part, count) {
  const { position, normal, uv, tint } = geo.attributes;
  let seed = 7081;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const points = [],
    normals = [],
    st = [],
    colors = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    dir = new T.Vector3(),
    edge = new T.Vector3();
  const tris = geo.index.array;
  for (let i = 0; i < count; i++) {
    const a = 3 * Math.floor((random() * tris.length) / 3);
    const j = tris[a],
      k = tris[a + 1],
      l = tris[a + 2];
    const u = Math.sqrt(random()),
      v = random() * u;
    const read = (attr, axis) =>
      (1 - u) * attr.array[j * attr.itemSize + axis] +
      (u - v) * attr.array[k * attr.itemSize + axis] +
      v * attr.array[l * attr.itemSize + axis];
    p.set(read(position, 0), read(position, 1), read(position, 2));
    n.set(read(normal, 0), read(normal, 1), read(normal, 2)).normalize();
    const { x, y } = p;
    const jitter = random() - 0.5;
    let length, width;
    if (part === 'body') {
      if (y < 320) continue;
      const neck = x < -310;
      const chest = y < 535;
      length = neck ? 13 : chest ? 11 : 9;
      width = 0.97;
      dir.set(neck ? 0.31 : chest ? 0.53 : 1, neck ? -0.95 : chest ? -0.71 : -0.39, jitter * 0.32);
    } else if (part === 'face') {
      if (x < -365 || (x < -97 && y > -43 && y < 106)) continue;
      length = y < -103 ? 20 : 13;
      width = 1.78;
      dir.set(0.82, y > 78 ? 0.38 : -0.56, jitter * 0.47);
    } else if (part === 'ear') {
      if (y < 15) continue;
      length = 19;
      width = 1.55;
      dir.set(0.22, 0.85, 0.31 + jitter * 0.76);
    } else {
      length = 17;
      width = 1.17;
      dir.set(jitter * 0.24, -1, jitter * 0.43);
    }
    dir
      .addScaledVector(n, -dir.dot(n))
      .normalize()
      .addScaledVector(n, 0.28 + random() * 0.54);
    edge
      .crossVectors(n, dir)
      .normalize()
      .lerp(n, jitter * 0.7)
      .multiplyScalar(width * (0.52 + random() * 0.85));
    dir.multiplyScalar(length * (0.42 + random() * 0.81));
    p.addScaledVector(n, -width * 0.73);
    const tone = 0.86 + random() * 0.29;
    for (const side of [-1, 1, 0]) {
      const v = side ? edge : dir,
        m = side || 1;
      points.push(p.x + v.x * m, p.y + v.y * m, p.z + v.z * m);
      normals.push(n.x, n.y, n.z);
      st.push(read(uv, 0), read(uv, 1));
      const light = tone * (side ? 0.97 : 1.09);
      colors.push(read(tint, 0) * light, read(tint, 1) * light, read(tint, 2) * light);
    }
  }
  const fur = new T.BufferGeometry();
  for (const [key, data, n] of [
    ['position', points, 3],
    ['normal', normals, 3],
    ['uv', st, 2],
    ['tint', colors, 3],
  ]) {
    fur.setAttribute(key, new T.Float32BufferAttribute(data, n));
  }
  return fur;
}

export function guardHairs(mesh, part, count) {
  if (!cache.has(part)) cache.set(part, comb(mesh.geometry, part, count));
  const base = mesh.material;
  const material = new T.ShaderMaterial({
    vertexShader: base.vertexShader,
    fragmentShader: base.fragmentShader,
    uniforms: base.uniforms,
    side: T.DoubleSide,
    defines: { FIBER: 1 },
  });
  mesh.add(new T.Mesh(cache.get(part), material));
  return mesh;
}
