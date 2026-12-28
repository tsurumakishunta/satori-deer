import { deerskin } from './body.js';
import * as T from 'three';

const { sin, cos, PI, pow } = Math,
  tau = 2 * PI;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const rgb = (n) => [n >>> 16, (n >>> 8) & 255, n & 255].map((a) => a / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
const position = (o, p, parent) => {
  o.position.set(...p);
  parent.add(o);
  return o;
};
const joint = (p, parent) => position(new T.Group(), p, parent);
const white = rgb(0xffe6b9),
  black = rgb(0x211521);
const sat = (x) => Math.max(0, Math.min(1, x));
const skinVertex = `
  uniform float spots;
  uniform mat3 neckTurn;
  attribute vec3 tint;
  varying vec3 c,n,eye;
  varying vec2 st;
  void main(){
    c=tint;
    vec3 p=position, normalDir=normal;
    if(spots>.5) {
      vec3 pivot=vec3(-.47,1.01,0.);
      float weight=smoothstep(.84,1.33,p.y)*(1.-smoothstep(-.51,-.1,p.x));
      p=mix(p,pivot+neckTurn*(p-pivot),weight);
      normalDir=mix(normalDir,neckTurn*normalDir,weight);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    n=normalMatrix*normalDir;
    eye=-mv.xyz;
    st=uv;
    gl_Position=projectionMatrix*mv;
  }`;
const skinFragment = `
  varying vec3 c,n,eye;
  varying vec2 st;
  uniform float silk, clarity, gloss, spots;
  uniform sampler2D map;
  uniform sampler2D fleck;
  void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 V=normalize(eye);
    vec3 L=normalize(vec3(-.68,.76,.44));
    vec3 B=normalize(vec3(.6,.43,-.7));
    float dd=dot(L,N);
    float d=clamp(.44+.62*dd,0.,1.);
    float rim=pow(1.-max(0.,dot(N,V)),2.65);
    vec3 base=c;
    if(spots>.5) base=mix(base,vec3(1.,.922,.76),texture2D(map,st).a*.95*(1.-smoothstep(.29,.4,st.y))*smoothstep(.11,.29,st.x));
    float grain=texture2D(fleck,st*vec2(2.8,6.)).r-.5;
    base*=1.+silk*grain*.22;
    vec3 color=base*mix(vec3(.45,.39,.54),vec3(1.18,1.08,.93),d);
    color+=vec3(.085,.092,.18)*(.7-.45*dd);
    color+=vec3(.34,.34,.56)*pow(max(dot(N,B),0.),3.);
    color+=vec3(1.,.66,.29)*pow(max(dot(N,normalize(vec3(-.82,.6,-.38))),0.),6.)*.54;
    vec3 light=mix(vec3(1.,.64,.28),vec3(.54,.61,1.),smoothstep(-.36,.65,N.x));
    color+=light*rim*(.33+silk*.32+clarity*.48)*(.85+.45*N.y);
    color+=pow(max(dot(N,normalize(L+V)),0.),40.)*gloss*vec3(1.,.87,.76);
    color+=vec3(.125,.064,.012)*clarity;
    gl_FragColor=vec4(color,1.);
  }`;

function maps() {
  let seed = 3788;
  const rnd = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  for (let side of [1, -1]) {
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < 13; i++) {
        const u = 0.156 + 0.057 * i + rnd() * 0.024;
        const v = 0.061 + k * 0.046 + 0.011 * sin(i * 0.75) + rnd() * 0.015;
        if ((k >= 2 && (i < 2 || i > 11)) || rnd() < k * 0.105) continue;
        const r = 0.006 + rnd() * 0.006;
        ctx.fillStyle = 'rgba(255,248,225,' + (0.65 + rnd() * 0.35) + ')';
        ctx.beginPath();
        ctx.ellipse(u * 768, (side > 0 ? v : 1 - v) * 768, r * 990, r * 790, rnd() - 0.5, 0, tau);
        ctx.fill();
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  const bytes = Uint8Array.from({ length: 256 * 256 }, () => rnd() * 255);
  const fleck = new T.DataTexture(bytes, 256, 256, T.RedFormat);
  fleck.wrapS = fleck.wrapT = T.RepeatWrapping;
  fleck.generateMipmaps = true;
  fleck.minFilter = T.LinearMipmapLinearFilter;
  fleck.magFilter = T.LinearFilter;
  fleck.needsUpdate = true;
  return { map, fleck };
}

let textures;
function material(clarity, silk = 1, spots = 0, gloss = 0) {
  textures ??= maps();
  return new T.ShaderMaterial({
    vertexShader: skinVertex,
    fragmentShader: skinFragment,
    side: T.DoubleSide,
    uniforms: {
      neckTurn: { value: new T.Matrix3() },
      clarity,
      silk: { value: silk },
      spots: { value: spots },
      gloss: { value: gloss },
      map: { value: textures.map },
      fleck: { value: textures.fleck },
    },
  });
}

// Rings run along the back, up the neck, and down each limb. The seam lies on the midline.
function surface(parent, mat, count, steps, point, reverse = false) {
  const p = [],
    t = [],
    uv = [],
    idx = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j <= steps; j++) {
      const u = i / (count - 1),
        v = j / steps;
      const [x, y, z, c] = point(i, u, cos(v * tau), sin(v * tau), v);
      p.push(x, y, z);
      t.push(...c);
      uv.push(u, v);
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

function form(parent, mat, axis, rings, color, steps = 24) {
  const reverse = rings.at(-1)[axis === 'x' ? 0 : 1] < rings[0][axis === 'x' ? 0 : 1];
  return surface(
    parent,
    mat,
    rings.length,
    steps,
    (i, u, c, s) => {
      const [x, y, a, b, z = 0] = rings[i];
      const tint = typeof color === 'function' ? color(c, u, i, s) : color;
      return axis === 'x' ? [x, y + c * a, z + s * b, tint] : [x - c * a, y, z + s * b, tint];
    },
    reverse
  );
}
function oval(parent, mat, color, center, size, turn = [0, 0, 0]) {
  const geo = new T.SphereGeometry(1, 18, 12);
  const cols = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set(color, i);
  geo.setAttribute('tint', new T.BufferAttribute(cols, 3));
  const mesh = position(new T.Mesh(geo, mat), center, parent);
  mesh.scale.set(...size);
  mesh.rotation.set(...turn);
  return mesh;
}
function stroke(parent, mat, rows, from, to = from, detail = 9) {
  const curve = new T.CatmullRomCurve3(rows.map(([x, y, z]) => vec(x, y, z)));
  const n = (rows.length - 1) * 3;
  const points = curve.getPoints(n),
    frames = curve.computeFrenetFrames(n, false);
  return surface(parent, mat, n + 1, detail, (i, u, c, s) => {
    const j = Math.min(rows.length - 2, Math.floor(i / 3));
    const r = T.MathUtils.lerp(rows[j][3], rows[j + 1][3], i / 3 - j);
    const p = points[i]
      .clone()
      .addScaledVector(frames.normals[i], r * c)
      .addScaledVector(frames.binormals[i], r * s);
    return [p.x, p.y, p.z, mix(from, to, pow(u, 1.24))];
  });
}
function buildRack(parent, mat, side, young) {
  const root = joint([0.014, 0.112, side * 0.059], parent);
  root.scale.set(young ? 0.66 : 1, young ? 0.63 : 1, side * (young ? 0.72 : 1));
  const bottom = rgb(0x6c391f),
    mid = rgb(0xba7a43),
    tip = rgb(0xffe0a0);
  // Brow tine, swept main beam, and two upper tines.
  stroke(
    root,
    mat,
    [
      [0, -0.024, 0, 0.029],
      [0.022, 0.049, 0.019, 0.034],
      [0.05, 0.111, 0.056, 0.027],
      [0.111, 0.193, 0.112, 0.025],
      [0.178, 0.286, 0.157, 0.023],
      [0.22, 0.371, 0.193, 0.018],
      [0.24, 0.469, 0.19, 0.012],
      [0.221, 0.562, 0.167, 0.0008],
    ],
    bottom,
    tip,
    12
  );
  stroke(
    root,
    mat,
    [
      [0.048, 0.097, 0.056, 0.025],
      [0.044, 0.152, 0.119, 0.02],
      [-0.004, 0.198, 0.178, 0.016],
      [-0.037, 0.262, 0.201, 0.01],
      [-0.044, 0.319, 0.208, 0.0005],
    ],
    mid,
    tip
  );
  stroke(
    root,
    mat,
    [
      [0.174, 0.278, 0.154, 0.02],
      [0.157, 0.328, 0.212, 0.016],
      [0.127, 0.396, 0.251, 0.012],
      [0.126, 0.467, 0.256, 0.0005],
    ],
    mid,
    tip
  );
  if (!young)
    stroke(
      root,
      mat,
      [
        [0.22, 0.376, 0.194, 0.017],
        [0.274, 0.415, 0.218, 0.012],
        [0.33, 0.479, 0.246, 0.008],
        [0.349, 0.542, 0.247, 0.0004],
      ],
      mid,
      tip
    );
  oval(root, mat, mid, [0.014, 0.029, 0.012], [0.041, 0.019, 0.039], [0.27, 0, -0.38]);
}
function ear(parent, mat, side, coat) {
  const pivot = joint([0.034, 0.062, side * 0.113], parent);
  const group = joint([0, 0, 0], pivot);
  group.scale.z = side;
  // Folded pointed ears with a dark edge and a warm interior.
  const rows = [
    [0, 0, 0, 0.023],
    [0.007, 0.015, 0.032, 0.037],
    [0.013, 0.035, 0.076, 0.057],
    [0.027, 0.059, 0.121, 0.064],
    [0.04, 0.087, 0.169, 0.049],
    [0.059, 0.118, 0.21, 0.025],
    [0.067, 0.14, 0.236, 0.0007],
  ];
  surface(group, mat, rows.length, 24, (i, u, c, s) => {
    const [x, y, z, r] = rows[i];
    const hue =
      c < -0.57 ? mix(rgb(0x824047), rgb(0xffbc8b), u) : c < -0.1 ? white : mix(coat, black, u * 0.84);
    return [
      x + r * (c * 0.41 + 0.55 * Math.min(c, 0) ** 4) - s * r * 0.22,
      y + r * s * 0.87,
      z - r * s * 0.42,
      hue,
    ];
  });
  return pivot;
}

export function createDeer(kind = 1) {
  const root = new T.Group(),
    clarity = { value: 0 };
  const bodyMat = material(clarity, 1, 1),
    fur = material(clarity),
    horn = material(clarity, 0.44, 0, 0.04);
  const gloss = material(clarity, 0, 0, 0.36);
  const coat = rgb([0xca7838, 0xc46a2b, 0xd58a49][kind]);
  const deep = rgb(0x793d26),
    sand = rgb(0xe5a159),
    dark = rgb(0x42252a);
  const mane = rgb(0x9a502c);
  const body = joint([0, 0, 0], root);
  const skin = deerskin(coat, mix, deep, white, dark);
  body.add(new T.Mesh(skin, bodyMat));
  for (let s of [-1, 1]) {
    const off = s > 0 ? -0.044 : 0.072,
      back = s > 0 ? 0.093 : -0.078;
    for (const [x, z] of [
      [-0.502 + off, s * 0.16],
      [0.546 + back, s * 0.165],
    ]) {
      for (let k of [-1, 1])
        form(
          root,
          gloss,
          'y',
          [
            [x, 0.088, 0.021, 0.012, z + k * 0.012],
            [x - 0.008, 0.055, 0.043, 0.02, z + k * 0.017],
            [x - 0.022, 0.019, 0.058, 0.022, z + k * 0.021],
            [x - 0.022, 0.004, 0.055, 0.021, z + k * 0.022],
            [x - 0.022, 0.001, 0.001, 0.001, z + k * 0.02],
          ],
          rgb(0x2c1b21),
          12
        );
    }
  }
  const tail = joint([0.709, 1.102, 0], body);
  form(
    tail,
    fur,
    'y',
    [
      [0, 0, 0.014, 0.027],
      [0.068, -0.041, 0.052, 0.052],
      [0.09, -0.107, 0.038, 0.059],
      [0.092, -0.184, 0.002, 0.004],
    ],
    (c) => mix(white, deep, (-c - 0.27) * 2),
    18
  );
  const neck = joint([-0.47, 1.01, 0], body);
  const head = joint([-0.211, 0.54, 0], neck);
  form(
    head,
    fur,
    'x',
    [
      [-0.374, -0.109, 0.022, 0.041],
      [-0.35, -0.111, 0.056, 0.064],
      [-0.305, -0.097, 0.065, 0.069],
      [-0.257, -0.08, 0.067, 0.068],
      [-0.211, -0.053, 0.082, 0.078],
      [-0.172, -0.024, 0.099, 0.096],
      [-0.128, -0.004, 0.125, 0.12],
      [-0.074, 0.004, 0.143, 0.136],
      [-0.014, 0.012, 0.145, 0.139],
      [0.043, 0.015, 0.123, 0.13],
      [0.087, 0.008, 0.094, 0.101],
      [0.118, 0.001, 0.061, 0.063],
      [0.129, 0, 0.002, 0.002],
    ],
    (c, u) => {
      const mask = mix(mix(mane, coat, 0.54 + u * 0.43), dark, (c - 0.7) * 0.94);
      return mix(mask, white, Math.max((0.32 - u) * 3.48 - c * 0.45, (-c - 0.35) * 2.65));
    },
    36
  );
  const jaw = joint([-0.088, -0.069, 0], head);
  form(
    jaw,
    fur,
    'x',
    [
      [-0.276, -0.091, 0.007, 0.018],
      [-0.257, -0.093, 0.024, 0.055],
      [-0.207, -0.092, 0.03, 0.06],
      [-0.124, -0.081, 0.028, 0.06],
      [-0.052, -0.066, 0.044, 0.081],
      [0.014, -0.019, 0.051, 0.05],
      [0.04, 0, 0.002, 0.002],
    ],
    white
  );
  const eyeBasic = new T.MeshBasicMaterial({ color: 0xfff7cb });
  const eyes = [],
    ears = [];
  for (let s of [-1, 1]) {
    const eye = joint([-0.13, 0.025, s * 0.11], head);
    eye.rotation.y = -s * 0.39;
    oval(eye, fur, white, [-0.01, -0.009, s * 0.001], [0.066, 0.043, 0.017], [0, 0, 0.22]);
    oval(eye, fur, deep, [-0.002, 0.003, s * 0.01], [0.058, 0.042, 0.017], [0, 0, 0.21]);
    oval(eye, gloss, black, [0, 0, s * 0.018], [0.046, 0.037, 0.024], [0, 0, 0.21]);
    oval(eye, gloss, rgb(0x6e351b), [-0.004, -0.004, s * 0.022], [0.034, 0.032, 0.022]);
    oval(eye, gloss, rgb(0x090812), [-0.009, 0.001, s * 0.025], [0.028, 0.028, 0.022]);
    const shine = position(
      new T.Mesh(new T.SphereGeometry(0.0085, 10, 8), eyeBasic),
      [-0.019, 0.014, s * 0.046],
      eye
    );
    shine.scale.y = 0.89;
    position(new T.Mesh(new T.SphereGeometry(0.0034, 8, 6), eyeBasic), [0.011, -0.012, s * 0.042], eye);
    stroke(
      eye,
      fur,
      [
        [-0.059, -0.007, s * 0.017, 0.001],
        [-0.039, 0.023, s * 0.028, 0.005],
        [0.003, 0.037, s * 0.029, 0.006],
        [0.042, 0.025, s * 0.022, 0.004],
        [0.061, 0.024, s * 0.009, 0.0001],
      ],
      black
    );
    stroke(
      head,
      fur,
      [
        [-0.188, 0.039, s * 0.065, 0.004],
        [-0.145, 0.067, s * 0.094, 0.013],
        [-0.094, 0.081, s * 0.109, 0.016],
        [-0.036, 0.068, s * 0.124, 0.003],
      ],
      sand,
      coat
    );
    stroke(
      head,
      fur,
      [
        [-0.374, -0.148, s * 0.03, 0.003],
        [-0.342, -0.151, s * 0.054, 0.004],
        [-0.3, -0.144, s * 0.063, 0.0045],
        [-0.259, -0.139, s * 0.054, 0.001],
      ],
      black,
      deep
    );
    eyes.push(eye);
    ears.push(ear(head, fur, s, coat));
    if (kind !== 0) buildRack(head, horn, s, kind === 2);
  }
  oval(head, gloss, rgb(0x261c21), [-0.36, -0.089, 0], [0.045, 0.048, 0.071], [0, 0, 0.19]);
  for (let s of [-1, 1])
    oval(
      head,
      gloss,
      rgb(0x0a0912),
      [-0.389, -0.086, s * 0.046],
      [0.009, 0.014, 0.018],
      [0, s * 0.57, -0.55]
    );
  const mouth = joint([-0.403, -0.141, 0], head);
  const halo = joint([-0.043, 0.061, 0], head);
  // All actions are in-place. An independent face layer keeps the blink and chew alive.
  const offset = kind * 2.91;
  function animate(t, look, chew, yaw, turn, rapture) {
    const p = t + offset,
      idle = sin(p * 1.81),
      alert = look * look;
    const bob = sin(p * 1.63) * 0.006;
    body.position.y = bob;
    tail.rotation.x = 0.18 * sin(p * 4) + 0.38 * pow(Math.max(0, sin(p * 2.4)), 9);
    root.rotation.y = yaw;
    neck.rotation.z = 0.12 + idle * 0.017 - 0.34 * look + chew * 0.61;
    neck.rotation.y = 0.08 * turn + 0.032 * sin(p * 1.54);
    neck.updateMatrix();
    bodyMat.uniforms.neckTurn.value.setFromMatrix4(neck.matrix);
    head.rotation.order = 'YXZ';
    head.rotation.y = turn + 0.074 * sin(p * 0.88) - 0.075 * look;
    head.rotation.z = 0.08 + 0.027 * sin(p * 2.01) - 0.51 * look + 0.11 * chew;
    head.rotation.x = 0.073 * sin(p * 1.15) + 0.08 * chew;
    jaw.rotation.z = chew * (0.05 + 0.12 * (1 + sin(24 * p)));
    const blink = 1 - 0.965 * pow(sat(cos(1.73 * p + 0.28 * sin(t * 1.31))), 160);
    for (let i = 0; i < 2; i++) {
      eyes[i].scale.y = blink;
      ears[i].rotation.x =
        (i ? 1 : -1) * (0.12 * sin(p * 2.2 + i) + 0.57 * pow(sat(sin(p * 2.24 + i * 2.1)), 21) - 0.12 * look);
      ears[i].rotation.y = 0.15 * sin(p * 2.3 + i) + 0.09 * chew;
    }
    eyeBasic.color.set(rapture > 0.7 ? 0xffcf57 : 0xfff7cb);
    clarity.value = alert * 0.37 + rapture * 0.63;
  }
  return { root, halo, mouth, head, animate };
}
