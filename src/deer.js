import { deerskin, foreX, hindX, pivot, headCenter } from './body.js';
import { faceX, makeEyes, sculptFace } from './face.js';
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
const white = rgb(0xffe7bf);
const sat = (x) => Math.max(0, Math.min(1, x));
const skinVertex = `
  uniform float spots;
  uniform mat3 neckTurn;
  uniform vec3 pivot;
  uniform vec3 headPivot;
  attribute vec3 tint;
  varying float softShadow;
  varying vec3 localPoint;
  varying vec3 c,n,eye;
  varying vec2 st;
  void main(){
    c=tint;
    localPoint=position;
    softShadow=1.;
    vec3 p=position, normalDir=normal;
    if(spots>.5) {
      float weight=smoothstep(.73,1.165,p.y)*(1.-smoothstep(-.442,-.05,p.x));
      p=mix(p,pivot+neckTurn*(p-pivot),weight);
      normalDir=mix(normalDir,neckTurn*normalDir,weight);
      vec3 center=pivot+neckTurn*(headPivot-pivot);
      softShadow=.68+.32*smoothstep(.331,.522,length((center-p)*vec3(.97,1.,.91)));
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    n=normalMatrix*normalDir;
    eye=-mv.xyz;
    st=uv;
    gl_Position=projectionMatrix*mv;
  }`;
const skinFragment = `
  varying float softShadow;
  varying vec3 localPoint;
  varying vec3 c,n,eye;
  varying vec2 st;
  uniform float silk, clarity, gloss, spots;
  #ifdef FACE
    uniform float munch;
  #endif
  uniform sampler2D map;
  uniform sampler2D fleck;
  void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 V=normalize(eye);
    vec3 L=normalize(vec3(-.68,.76,.44));
    vec3 B=normalize(vec3(.6,.43,-.7));
    float dd=dot(L,N);
    float d=clamp(.54+.49*dd,0.,1.);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),2.65);
    vec3 base=c;
    if(spots>.5) base=mix(base,vec3(1.,.922,.76),texture2D(map,st).a*.95*(1.-smoothstep(.29,.4,st.y))*smoothstep(.11,.29,st.x));
    #ifdef FACE
      // Draw the smallest markings in face space to preserve soft curves at any scale.
      vec2 q=vec2(abs(localPoint.z),localPoint.y);
      float f=1.-smoothstep(-.18,-.12,localPoint.x);
      vec2 dBrow=(q-vec2(.173,.121))/vec2(.043,.014);
      dBrow.y+=.36*dBrow.x*dBrow.x+.24*dBrow.x;
      float brow=1.-smoothstep(.84,1.12,length(dBrow));
      float spot=1.-smoothstep(.85,1.13,length((q-vec2(0.,.191))/vec2(.021,.034)));
      spot+=1.-smoothstep(.84,1.14,length((q-vec2(.077,.214))/vec2(.0165,.019)));
      vec2 dash=q-vec2(.249,-.107);
      dash.x+=.28*dash.y;
      spot+=.78*(1.-smoothstep(.78,1.2,length(vec2(abs(dash.x)-.016,dash.y)/vec2(.006,.011))));
      base=mix(base,vec3(1.,.846,.58),brow*f);
      base=mix(base,vec3(1.,.964,.823),spot*f);
      vec2 eyeD=(q-vec2(.166,-.026))/vec2(.071,.084);
      base*=1.-.18*(1.-smoothstep(.78,1.24,length(eyeD)))*f;
      if(munch>.004){
        // Open the smile a little on each bite, with a pink tongue at the bottom.
        float drop=-q.y-.176;
        float top=.01-.014*exp(-pow(q.x/.016,2.));
        vec2 mp=vec2(q.x/(.04*sqrt(munch)),drop/(.058*munch));
        float open=f*smoothstep(top-.006,top,drop)*(1.-smoothstep(.90,1.,length(mp)));
        float tongue=1.-smoothstep(.48,.57,length(vec2(.64*mp.x,mp.y-.96)));
        base=mix(base,mix(vec3(.21,.066,.077),vec3(1.,.47,.48),tongue),open);
      }
    #endif
    float grain=texture2D(fleck,st*vec2(2.8,6.)).r-.5;
    base*=1.+silk*grain*.15;
    vec3 color=base*mix(vec3(.58,.47,.56),vec3(1.105,1.064,.987),d);
    color+=vec3(.082,.069,.127)*(.7-.45*dd);
    color+=vec3(.28,.32,.54)*pow(max(dot(N,B),0.),3.);
    color+=vec3(1.,.66,.29)*pow(max(dot(N,normalize(vec3(-.82,.6,-.38))),0.),6.)*.54;
    vec3 light=mix(vec3(1.,.64,.28),vec3(.54,.61,1.),smoothstep(-.36,.65,N.x));
    color+=light*rim*(.33+silk*.32+clarity*.48)*(.85+.45*N.y);
    color+=pow(max(dot(N,normalize(L+V)),0.),40.)*gloss*vec3(1.,.87,.76);
    color+=vec3(.107,.071,.032)*clarity;
    gl_FragColor=vec4(color*softShadow,1.);
  }`;

function maps() {
  let seed = 3788;
  const rnd = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  for (let side of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 10; i++) {
        const u = 0.195 + 0.069 * i + rnd() * 0.021 + (k % 2) * 0.029;
        const v = 0.073 + k * 0.058 + 0.011 * sin(i * 0.75) + rnd() * 0.015;
        if ((k >= 2 && i < 2) || rnd() < k * 0.105) continue;
        const r = 0.012 + rnd() * 0.0075;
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
      pivot: { value: pivot },
      headPivot: { value: headCenter },
      clarity,
      silk: { value: silk },
      spots: { value: spots },
      gloss: { value: gloss },
      map: { value: textures.map },
      fleck: { value: textures.fleck },
    },
  });
}

// Close the seam of each ring and average its normals for continuous shading.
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
// Branches are capped with rounded tips so the velvet antlers read at phone sizes.
function buildRack(head, mat, side, young) {
  const root = joint([0.012, 0.26, side * 0.184], head);
  root.scale.set(young ? 0.62 : 1, young ? 0.54 : 1, side * (young ? 0.72 : 1));
  const base = rgb(0x753826),
    mid = rgb(0xbc6e3e),
    tip = rgb(0xf6ba68);
  function branch(points, color, end) {
    stroke(root, mat, points, color, end, 16);
    const [x, y, z, r] = points.at(-1);
    oval(root, mat, end, [x, y, z], [r, r, r]);
  }
  branch(
    [
      [0, -0.026, 0, 0.058],
      [0.016, 0.077, 0.023, 0.055],
      [0.039, 0.157, 0.071, 0.049],
      [0.064, 0.228, 0.105, 0.043],
      [0.071, 0.324, 0.116, 0.036],
      [0.058, 0.407, 0.103, 0.031],
    ],
    base,
    tip
  );
  branch(
    [
      [0.038, 0.142, 0.061, 0.043],
      [0.018, 0.183, 0.105, 0.042],
      [-0.027, 0.222, 0.152, 0.036],
      [-0.046, 0.281, 0.164, 0.029],
    ],
    mid,
    tip
  );
  if (!young)
    branch(
      [
        [0.069, 0.253, 0.109, 0.038],
        [0.104, 0.297, 0.079, 0.034],
        [0.118, 0.353, 0.04, 0.027],
      ],
      mid,
      tip
    );
}

function ear(parent, mat, side, coat) {
  const pivot = joint([0.016, 0.126, 0.293 * side], parent);
  const shell = joint([0, 0, 0], pivot);
  shell.scale.z = side;
  const border = mix(coat, rgb(0x662a27), 0.34);
  const inner = rgb(0xed8984),
    petal = rgb(0xffba9d);
  surface(shell, mat, 34, 44, (_i, u, c, s) => {
    const r = 0.135 * pow(Math.max(0, sin(PI * u)), 0.65) * (1.09 - 0.23 * u);
    const curl = Math.max(0, -c);
    const x = 0.048 * u - 0.015 * sin(u * PI) + r * (0.58 * c + 0.49 * pow(curl, 4));
    const y = 0.004 + 0.268 * u - 0.039 * sin(u * PI) + r * s * 0.8;
    const z = 0.319 * u + 0.018 * sin(u * PI) - r * s * 0.622;
    const f = sat((curl - 0.52) * 6) * sat((u - 0.1) * 6) * sat((0.94 - u) * 9);
    const rim = mix(mix(coat, border, u), white, sat((curl - 0.14) * 3.55) * sat(u * 18) * sat((1 - u) * 14));
    return [x, y, z, mix(rim, mix(inner, petal, u * 0.84), f)];
  });
  return pivot;
}
function blossom(head, mat) {
  const flower = joint([-0.172, 0.223, 0.249], head);
  flower.scale.setScalar(1.08);
  flower.rotation.set(0.16, 0.59, -0.38);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    oval(flower, mat, rgb(0xff919a), [0, cos(a) * 0.055, sin(a) * 0.055], [0.022, 0.052, 0.037], [a, 0, 0]);
  }
  oval(flower, mat, rgb(0xffc848), [-0.022, 0, 0], [0.025, 0.033, 0.033]);
}
function forelock(head, mat, coat, kind) {
  const caramel = mix(coat, rgb(0xffca81), 0.28);
  const tuft = joint([-0.056, 0.318, 0], head);
  tuft.rotation.y = kind === 2 ? -0.54 : 0.18;
  tuft.scale.setScalar(kind === 0 ? 0.68 : kind === 2 ? 0.89 : 1);
  for (const side of [-1, 1]) {
    stroke(
      tuft,
      mat,
      [
        [0.021, -0.051, 0.033 * side, 0.058],
        [-0.039, -0.004, 0.054 * side, 0.041],
        [-0.041, 0.028, 0.099 * side, 0.027],
        [-0.04, 0.039, 0.133 * side, 0.001],
      ],
      coat,
      caramel,
      15
    );
  }
  stroke(
    tuft,
    mat,
    [
      [0.028, -0.038, 0, 0.077],
      [-0.025, 0.004, 0, 0.064],
      [-0.03, 0.06, 0.025, 0.044],
      [-0.005, 0.094, 0.064, 0.021],
      [0.009, 0.117, 0.077, 0.001],
    ],
    coat,
    caramel,
    18
  );
}

function snout(head, fur, gloss) {
  const walnut = rgb(0x321c26);
  const nose = joint([faceX(-0.109, 0), -0.109, 0], head);
  nose.scale.setScalar(0.942);
  form(
    nose,
    gloss,
    'y',
    [
      [-0.004, -0.042, 0.01, 0.006],
      [-0.006, -0.035, 0.019, 0.023],
      [-0.012, -0.016, 0.026, 0.053],
      [-0.015, 0.006, 0.028, 0.064],
      [-0.015, 0.023, 0.025, 0.061],
      [-0.013, 0.035, 0.015, 0.043],
      [-0.012, 0.041, 0.002, 0.005],
    ],
    walnut,
    32
  );
  oval(nose, fur, rgb(0xdfbc9c), [-0.041, 0.018, -0.022], [0.003, 0.005, 0.013], [0.3, 0, 0]);
  const smile = joint([0, 0, 0], head);
  const ink = new T.MeshBasicMaterial({ color: 0x532837, side: T.DoubleSide });
  for (const side of [-1, 1]) {
    const line = [
      [0, -0.169, 0.0074],
      [0.015, -0.181, 0.0077],
      [0.034, -0.185, 0.0074],
      [0.053, -0.179, 0.0065],
      [0.069, -0.163, 0.0048],
    ];
    stroke(
      smile,
      ink,
      line.map(([z, y, r]) => [faceX(y, z) - 0.003, y, side * z, r]),
      walnut
    );
  }
  stroke(
    smile,
    ink,
    [-0.134, -0.155, -0.171].map((y) => [faceX(y, 0) - 0.003, y, 0, 0.0059]),
    walnut
  );
  return { nose, smile, mouth: joint([faceX(-0.172, 0) - 0.016, -0.172, 0], head) };
}

export function createDeer(kind = 1) {
  const root = new T.Group(),
    clarity = { value: 0 };
  const fur = material(clarity),
    bodyMat = material(clarity, 1, 1),
    antler = material(clarity, 0.5, 0, 0.05);
  const gloss = material(clarity, 0, 0, 0.22);
  const coat = rgb([0xe19755, 0xd8813e, 0xb66032][kind]);
  const deep = rgb(0x944632),
    dark = rgb(0x6d3a32);
  const body = joint([0, 0, 0], root);
  body.add(new T.Mesh(deerskin(coat, mix, deep, white, dark), bodyMat));
  const hooves = rgb(0x4c2930);
  for (const side of [-1, 1]) {
    for (const x of [foreX(side), hindX(side)]) {
      form(
        root,
        fur,
        'y',
        [
          [x - 0.016, 0, 0.053, 0.043, side * 0.18],
          [x - 0.022, 0.011, 0.099, 0.079, side * 0.18],
          [x - 0.021, 0.038, 0.103, 0.086, side * 0.18],
          [x - 0.016, 0.078, 0.094, 0.081, side * 0.18],
          [x - 0.006, 0.104, 0.081, 0.076, side * 0.18],
          [x, 0.119, 0.059, 0.061, side * 0.18],
          [x, 0.123, 0.001, 0.001, side * 0.18],
        ],
        hooves,
        26
      );
    }
  }
  const tail = joint([0.577, 0.885, 0], body);
  form(
    tail,
    fur,
    'x',
    [
      [0, 0.02, 0.061, 0.072],
      [0.079, 0.036, 0.097, 0.105],
      [0.15, 0.074, 0.086, 0.087],
      [0.198, 0.126, 0.058, 0.052],
      [0.219, 0.172, 0.014, 0.014],
      [0.221, 0.18, 0.001, 0.001],
    ],
    (c, u) => mix(white, coat, sat((c - 0.4) * 2) * (1 - u)),
    28
  );
  const neck = joint(pivot.toArray(), body);
  const head = joint(headCenter.clone().sub(pivot).toArray(), neck);
  head.scale.setScalar(kind === 0 ? 1.035 : kind === 1 ? 1.028 : 1.009);
  const faceMat = material(clarity);
  faceMat.uniforms.munch = { value: 0 };
  faceMat.defines = { FACE: 1 };
  sculptFace(head, faceMat, coat, { surface, rgb, mix });
  const express = makeEyes(head, kind);
  const ears = [];
  for (const side of [-1, 1]) {
    ears.push(ear(head, fur, side, coat));
    if (kind !== 0) buildRack(head, antler, side, kind === 2);
  }
  forelock(head, fur, coat, kind);
  if (kind === 0) blossom(head, fur);
  const { mouth, nose, smile } = snout(head, fur, gloss);
  const halo = joint([-0.025, 0.122, 0], head);
  const offset = kind * 2.91;
  function animate(t, look, chew, yaw, turn, rapture) {
    const p = t + offset,
      idle = sin(p * 1.81);
    const munch = sin(p * 19.2),
      wag = sin(p * 3.1);
    const joy = chew * chew * (3 - 2 * chew);
    root.rotation.y = yaw;
    body.position.y = 0.008 * sin(p * 1.63) + 0.015 * joy * munch;
    tail.rotation.y = wag * 0.26 + 0.38 * joy * sin(p * 15);
    tail.rotation.z = sin(p * 2.7) * 0.088 + 0.25 * joy;
    neck.rotation.z = 0.038 + idle * 0.018 - 0.182 * look + chew * 0.29;
    neck.rotation.y = 0.065 * turn + 0.028 * sin(p * 1.54);
    neck.updateMatrix();
    bodyMat.uniforms.neckTurn.value.setFromMatrix4(neck.matrix);
    head.rotation.order = 'YXZ';
    head.rotation.y = turn + 0.054 * sin(p * 0.88) - 0.022 * look;
    head.rotation.z = 0.026 + 0.023 * sin(p * 2.01) - 0.357 * look - 0.086 * chew + 0.052 * joy * munch;
    head.rotation.x = 0.078 * sin(p * 1.15) + [0.071, -0.05, -0.1][kind] + 0.064 * joy * wag;
    const blink = pow(sat(cos(1.5 * p + 0.28 * sin(t * 1.31))), 183);
    express(blink, joy);
    faceMat.uniforms.munch.value = joy * (0.601 + 0.399 * munch);
    nose.position.y = -0.109 + 0.003 * sin(t * 6.2) + joy * munch * 0.004;
    smile.position.y = 0.003 * joy * munch;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      ears[i].rotation.x =
        side *
        (0.073 * sin(p * 2.2 + i) +
          0.34 * pow(sat(sin(p * 2.24 + i * 2.1)), 19) -
          0.086 * look +
          0.205 * chew +
          0.096 * joy * munch);
      ears[i].rotation.y = 0.115 * sin(p * 2.3 + i) + 0.085 * chew;
    }
    clarity.value = 0.2 * look * look + rapture * 0.57;
  }
  return { root, halo, mouth, head, animate };
}
