import * as T from 'three';

export function meadow(scene) {
  const uniforms = {
    time: { value: 0 },
    feet: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] },
  };
  const common = `
    uniform float time;
    uniform vec3 feet[3];
    varying float height;
    varying float tint;
    varying vec3 loc;
  `;
  // Both the grass and the ground sample the same pools of moonlight and contact shadows.
  const lighting = `
    float shadow=0.,pool=0.;
    for(int i=0;i<3;i++){
      vec2 delta=(loc.xz-feet[i].xz)/max(feet[i].y,.05);
      float r=dot(delta,delta);
      shadow+=exp(-dot(delta*vec2(1.32,3.),delta*vec2(1.32,3.))*1.7);
      pool+=exp(-r*.86);
    }
    float farFade=smoothstep(-6.,-.65,loc.z);
    float cluster=sin(loc.x*3.+loc.z)*sin(loc.z*6.-loc.x*2.)*.5+.5;
    float light=.26+.7*min(pool,1.)+.13*cluster;
  `;
  const ground = new T.Mesh(
    new T.PlaneGeometry(40, 21),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        common +
        `
    void main(){
      vec4 pos=modelMatrix*vec4(position,1.);
      loc=pos.xyz;
      gl_Position=projectionMatrix*viewMatrix*pos;
    }`,
      fragmentShader:
        common +
        `
    void main(){${lighting}
      vec3 grass=mix(vec3(.025,.054,.096),vec3(.145,.165,.18),light);
      grass*=1.-min(shadow,.9);
      gl_FragColor=vec4(grass,farFade);
    }`,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -6;
  ground.renderOrder = -2;
  scene.add(ground);
  let seed = 12345;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pos = [],
    shade = [],
    index = [];
  for (let i = 0; i < 5800; i++) {
    const z = rnd() * 7.7 - 5.25,
      x = (rnd() - 0.5) * (6 - z) * 1.04;
    const d =
      (0.036 + rnd() ** 2 * 0.095) * (1 + 0.36 * Math.sin(3.8 * x + z * 5) + 0.25 * Math.sin(z * 7 - x * 2));
    const color = rnd();
    const petals = color > 0.984;
    for (let b = 0; b < (petals ? 2 : 4); b++) {
      const X = x + 0.045 * (rnd() - 0.5),
        Z = z + 0.047 * (rnd() - 0.5);
      const h = d * (0.46 + rnd() * 0.81) * (petals ? 1.6 : 1) * (z > 1.22 ? 0.59 : 1);
      const w = 0.0025 + rnd() * 0.008;
      const bend = h * (0.73 * (rnd() - 0.5) + 0.26 * Math.sin(x * 3 + z));
      const idx = pos.length / 3;
      pos.push(
        X - w,
        0,
        Z,
        X + w,
        0,
        Z,
        X + 0.34 * bend - w * 0.63,
        h * 0.58,
        Z,
        X + 0.34 * bend + w * 0.63,
        h * 0.58,
        Z,
        X + bend,
        h,
        Z + 0.01
      );
      for (let a = 0; a < 5; a++) shade.push([0, 0, 0.58, 0.58, 1][a], color);
      index.push(idx, idx + 1, idx + 2, idx + 2, idx + 1, idx + 3, idx + 2, idx + 3, idx + 4);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('blade', new T.Float32BufferAttribute(shade, 2));
  geo.setIndex(index);
  const grass = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        common +
        `
    attribute vec2 blade;
    void main(){
      loc=position;
      height=blade.x; tint=blade.y;
      loc.x+=height*position.y*.24*sin(position.x*1.64+position.z*2.3+time*1.8);
      gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
    }`,
      fragmentShader:
        common +
        `
    void main(){${lighting}
      float k=tint*.68+.22*cluster;
      vec3 col=mix(vec3(.018,.037,.09),mix(vec3(.11,.255,.39),vec3(.31,.48,.41),k),height*.94);
      col=mix(col,vec3(.78,.52,.19),smoothstep(.67,.99,k)*pool*height);
      if(tint>.984) col+=vec3(1.,.62,.28)*height*height*.8;
      col*=(light+.09)*(1.-.87*min(shadow,1.))+.18;
      col=mix(vec3(.052,.111,.18),col,farFade);
      gl_FragColor=vec4(col,farFade);
    }`,
    })
  );
  grass.renderOrder = 1;
  scene.add(grass);
  return uniforms;
}
