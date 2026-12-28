import * as T from 'three';

// The face, eyes and embroidered smile share a single parametric cheek surface.
// Local -X points out through the nose, Y is up, Z goes from cheek to cheek.
const height = 0.351;
const clamp = (x) => Math.min(1, Math.max(x, 0));
const sq = (x) => x * x;
function fade(lo, hi, v) {
  const f = clamp((v - lo) / (hi - lo));
  return f * f * (3 - 2 * f);
}
function widthAt(v) {
  return (
    0.394 * Math.sqrt(Math.max(0, 1 - v * v)) * (1 - 0.073 * v + 0.063 * Math.exp(-sq((v + 0.28) * 2.65)))
  );
}
function profile(v, z, c) {
  const ellipsoid = 0.335 * Math.sqrt(Math.max(0, 1 - v * v));
  const snout = 0.077 * Math.exp(-sq(z / 0.153) - sq((v + 0.39) / 0.31));
  return 0.012 * v - ellipsoid * c - snout * fade(0.3, 0.78, c);
}
export function faceX(y, z) {
  const v = y / height,
    w = widthAt(v);
  return profile(v, z, Math.sqrt(Math.max(0, 1 - sq(z / w))));
}

export function sculptFace(head, fur, coat, { surface, rgb, mix }) {
  const vanilla = rgb(0xffefcc),
    toffee = rgb(0xab532f);
  const rose = rgb(0xff796b);
  const lighter = rgb(0xffba74);
  surface(head, fur, 87, 160, (_i, u, c, s) => {
    const v = Math.sin((u - 0.5) * Math.PI);
    const y = v * height,
      z = widthAt(v) * s,
      r = Math.abs(z);
    const x = profile(v, z, c);
    const front = fade(-0.17, 0.46, c);
    let col = mix(coat, toffee, 0.37 * fade(0.3, 0.91, v) + 0.16 * (1 - front));
    col = mix(col, lighter, 0.37 * Math.exp(-sq((y + 0.08) / 0.18)) * front);
    const curve = -0.157 + 0.091 * Math.exp(-sq(r / 0.143)) + 0.024 * Math.exp(-sq((r - 0.29) / 0.103));
    const cheek = 1 - fade(curve - 0.033, curve + 0.017, y);
    col = mix(col, vanilla, cheek * fade(-0.42, 0.63, c));
    const blush = Math.exp(-1.13 * (sq((r - 0.249) / 0.079) + sq((y + 0.111) / 0.045)));
    col = mix(col, rose, 0.96 * front * blush);
    return [x, y, z, col];
  });
}

// A domed surface above the cheeks gives a real profile. The iris, pupil and
// two catchlights stay inside the eyelid, even when it curls into a happy arc.
const irisVertex = `
  varying vec2 local;
  void main(){
    local=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const irisFragment = `
  varying vec2 local;
  uniform float openness;
  void main(){
    vec2 p=local;
    float r=length(p);
    vec3 dark=vec3(.132,.068,.087);
    vec3 iris=mix(vec3(.54,.267,.132),vec3(.169,.079,.117),smoothstep(-1.,.27,p.y));
    float gold=(1.-smoothstep(-.84,-.21,p.y))*(1.-smoothstep(.74,.98,r));
    iris+=gold*vec3(.47,.32,.15);
    vec3 pupil=mix(vec3(.09,.041,.079),vec3(.18,.108,.168),smoothstep(.05,.72,p.y));
    vec3 col=mix(pupil,iris,smoothstep(.59,.72,length((p-vec2(.0,.12))*vec2(1.13,1.))));
    col=mix(col,dark,smoothstep(.81,.94,r));
    col+=vec3(.17,.153,.207)*(1.-smoothstep(.0,.58,length(p-vec2(-.14,.62))));
    col=mix(col,vec3(1.,.998,.966),1.-smoothstep(.219,.25,length(p-vec2(-.277,.364))));
    col=mix(col,vec3(1.,.94,.805),1.-smoothstep(.081,.113,length(p-vec2(.252,-.176))));
    col+=vec3(.32,.24,.21)*(1.-smoothstep(.0,.079,length(p-vec2(-.38,-.521))));
    gl_FragColor=vec4(mix(dark,col,smoothstep(.24,.82,openness)),1.);
  }`;

export function makeEyes(head, kind) {
  const openness = { value: 1 };
  const mat = new T.ShaderMaterial({
    vertexShader: irisVertex,
    fragmentShader: irisFragment,
    side: T.DoubleSide,
    uniforms: { openness },
  });
  const rings = 8,
    segments = 44,
    points = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j <= segments; j++) {
      const angle = (j / segments) * Math.PI * 2,
        r = i / rings;
      uv.push(r * Math.cos(angle), r * Math.sin(angle));
      points.push(0, 0, 0);
      if (i < rings && j < segments) {
        const a = i * (segments + 1) + j,
          b = a + segments + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const eyes = [-1, 1].map((side) => {
    const geo = new T.BufferGeometry();
    const position = new T.Float32BufferAttribute(points, 3);
    position.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('position', position);
    geo.setIndex(idx);
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    head.add(mesh);
    return { side, position };
  });
  let last = -1,
    lastJoy = -1;
  return (blink, joy) => {
    const f = clamp(1 - Math.max(blink, joy));
    if (Math.abs(f - last) < 0.002 && Math.abs(joy - lastJoy) < 0.002) return;
    last = f;
    lastJoy = joy;
    openness.value = f;
    for (const { side, position } of eyes) {
      for (let j = 0; j < position.count; j++) {
        const a = uv[2 * j],
          b = uv[2 * j + 1];
        const z = side * 0.166 + a * (kind === 0 ? 0.071 : 0.068);
        const y =
          -0.024 +
          b * (0.009 + 0.074 * f) +
          (0.044 * joy - 0.019 * (1 - f)) * (1 - 1.45 * a * a) -
          side * a * 0.004;
        const x = faceX(y, z) - 0.0021 - (0.005 + f * 0.02) * (1 - a * a - b * b);
        position.setXYZ(j, x, y, z);
      }
      position.needsUpdate = true;
    }
  };
}
