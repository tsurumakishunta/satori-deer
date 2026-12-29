import * as T from 'three';
import { createDeer } from './deer.js';
import { sky } from './sky.js';
import { meadow } from './meadow.js';

const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  clamp = T.MathUtils.clamp;
const ease = (v) => {
  v = clamp(v, 0, 1);
  return v * v * (3 - 2 * v);
};
const lerp = T.MathUtils.lerp;
const V = T.Vector3;
const eyeZ = 6,
  eyeY = 1.09,
  fov = 0.496;

function cracker() {
  const a = document.createElement('canvas');
  a.width = a.height = 256;
  const c = a.getContext('2d');
  c.fillStyle = '#e4a353';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4100; i++) {
    const r = 1 + Math.random() * 3.72;
    c.fillStyle = i % 3 ? '#ffe7a22b' : '#7a320434';
    c.beginPath();
    c.ellipse(Math.random() * 256, Math.random() * 256, r, r * 0.66, 0, 0, PI * 2);
    c.fill();
  }
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  const cap = new T.MeshBasicMaterial({ map });
  const crust = new T.MeshBasicMaterial({ color: 0xb56929 });
  const geo = new T.CylinderGeometry(0.103, 0.103, 0.017, 32);
  return () => new T.Mesh(geo, [crust, cap, cap]);
}

// In portrait the two closer heads are below the horizon. Draw their halos
// over the transparent grass, with depth testing against the solid deer.
function meadowHalo(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.minFilter = T.LinearFilter;
  map.generateMipmaps = false;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, transparent: true }));
  sprite.renderOrder = 2;
  scene.add(sprite);
  return {
    sprite,
    prepare(x, y, diameter) {
      const k = canvas.width / diameter;
      c.resetTransform();
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(k, 0, 0, k, 256 - x * k, 256 - y * k);
      c.globalCompositeOperation = 'lighter';
      map.needsUpdate = true;
      return c;
    },
  };
}

export function makeWorld(canvas, under, over) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera((360 / PI) * Math.atan(fov / 2), 1, 0.05, 42);
  camera.position.set(0, eyeY, eyeZ);
  camera.updateMatrixWorld();
  const field = meadow(scene),
    fx = sky(under, over);
  const deer = [0, 1, 2].map((i) => {
    const animal = createDeer(i);
    animal.look = 0;
    animal.bite = -10;
    animal.pulse = 0;
    scene.add(animal.root);
    return animal;
  });
  const makeDisc = cracker();
  const discs = Array.from({ length: 4 }, () => {
    const mesh = makeDisc();
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  let w = 0,
    h = 0,
    portrait = false,
    horizon = 0.5;
  let spots = [];
  const project = (p) => {
    const ndc = p.clone().project(camera);
    return { x: (w * (ndc.x + 1)) / 2, y: (h * (1 - ndc.y)) / 2 };
  };
  function worldAt(x, y, depth) {
    return new V(((x - 0.5) * depth * fov * w) / h, eyeY + (horizon - y) * depth * fov, eyeZ - depth);
  }
  function resize() {
    w = innerWidth;
    h = innerHeight;
    portrait = w / h < 0.91;
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(2600000 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fx.resize(w, h, Math.min(ratio, 1.65));
  }
  function layout(i, big, lose) {
    const ratio = w / h;
    if (big) {
      const x = portrait ? 0.578 : 0.742 + 0.032 * (1 - ease((ratio - 1.05) / 0.47));
      const y = portrait ? 0.717 : 0.868;
      const height = portrait ? Math.min(0.406, 0.83 * ratio) : Math.min(0.773, 0.642 * ratio);
      return [x, y, height * (lose ? 0.89 : 1), i === 0 ? -2.74 : 0.362, i === 0 ? 0.22 : 0.519];
    }
    if (portrait) {
      const k = Math.min(1, ratio / 0.581);
      const back = Math.min(1, ratio / 0.54);
      return [
        [0.214, 0.845, 0.301 * k, -0.874, 0.323],
        [0.53, 0.516, 0.356 * back, 0.87, 0.345],
        [0.786, 0.845, 0.31 * k, 0.97, 0.377],
      ][i];
    }
    const k = Math.min(1, ratio / 1.4);
    return [
      [0.181, 0.798, 0.509 * k, -0.29, 0.201],
      [0.5, 0.865, 0.552 * k, 0.95, 0.23],
      [0.82, 0.798, 0.506 * k, 0.34, 0.525],
    ][i];
  }
  function draw(t, dt, round, endAge, pointer) {
    const menu = !round,
      ending = !!round?.result,
      lose = ending && !round.result.won;
    const focus = ending ? round.result.id : 1;
    const shift = ending ? ease((endAge - 0.24) / 1.18) : menu ? 1 : 0;
    const ascend = lose ? ease(endAge / 0.95) : 0;
    horizon = portrait ? lerp(0.329, 0.412, shift) : 0.5;
    camera.setViewOffset(w, h, 0, (0.5 - horizon) * h, w, h);
    field.time.value = t;
    fx.begin(t, ascend);
    const shots = round?.shots ?? [];
    const halos = [];
    spots = [];
    for (let i = 0; i < 3; i++) {
      const d = deer[i],
        hero = i === focus;
      const { root } = d;
      if (d.meadowHalo) d.meadowHalo.sprite.visible = false;
      const f = round?.focus[i],
        p = round?.progress(i) || 0;
      const active = f && !f.incoming;
      const isAscended = hero && lose;
      root.visible = hero || shift < 0.999;
      if (!root.visible) {
        field.feet.value[i].set(100, 1, 100);
        continue;
      }
      const a = layout(i, false, false),
        b = layout(i, true, lose);
      if (!hero) b[0] = a[0] + (i < focus ? -1.1 : 1.1);
      const x = lerp(a[0], b[0], shift) + (menu ? pointer.x * 0.0055 : 0);
      const y = lerp(a[1], b[1], shift);
      const depth = eyeY / ((y - horizon) * fov);
      const size = (lerp(a[2], b[2], shift) * depth * fov) / 2.185;
      root.position.copy(worldAt(x, y, depth));
      if (isAscended) root.position.y = ascend * size * (0.224 + 0.043 * sin(t * 3.4));
      const flip = i === 0;
      root.scale.set(flip ? -size : size, size, size);
      field.feet.value[i].set(root.position.x, size * (1 - ascend * 0.51), root.position.z);
      const since = t - d.bite;
      const chew = ease(since / 0.266) * (1 - ease((since - 0.57) / 0.481));
      const goal = menu
        ? 0.563 + 0.075 * sin(0.9 * t) + 0.045 * pointer.y
        : ending
          ? isAscended
            ? 0.88
            : 0
          : f
            ? 0.214 + 0.66 * p
            : 0.035 + 0.054 * sin(1.43 * t + i * 3);
      d.look = menu ? goal : lerp(d.look, goal, 1 - Math.exp(-dt * (f ? 6 : 12)));
      const yaw = lerp(a[3], b[3], shift);
      const turn = lerp(a[4], b[4], shift) + (menu ? pointer.x * 0.076 : 0);
      d.animate(t, d.look, chew, yaw, turn, isAscended ? ascend : 0);
      root.updateMatrixWorld(true);
      const skull = d.halo.getWorldPosition(new V()),
        face = project(skull);
      const muzzle = d.mouth.getWorldPosition(new V());
      const base = project(root.position);
      const unit = (h * size) / (depth * fov);
      const body = project(root.localToWorld(new V(0, 0.884, 0)));
      const crown = project(root.localToWorld(new V(0, i === 0 ? 1.96 : i === 2 ? 2.154 : 2.31, 0)));
      const mx = project(muzzle);
      spots[i] = { face, body, base, crown, muzzle, mx, unit };
      const intensity = menu ? 0.94 : ending ? (isAscended ? 1 : 0) : active ? 0.63 + p * 0.37 : f ? 0.32 : 0;
      const arriving = f?.incoming ? shots.find((s) => s.target === f) : null;
      const thought =
        menu || f
          ? {
              menu,
              id: i,
              progress: p,
              age: menu ? t : round.time - f.at + endAge,
              seed: menu ? 0 : Math.floor(f.at * 4) + i * 3,
              fade: ending ? 1 - ease(endAge / 0.72) : 1 - ease(arriving?.p ?? 0),
              compact: portrait || w / h < 1.42,
            }
          : null;
      const radius = unit * (menu ? (portrait ? 0.67 : 0.703) : ending ? 0.75 : 0.589 + p * 0.15);
      if (intensity) halos.push({ i, x: face.x, y: face.y - 0.046 * unit, radius, intensity, thought });
    }
    for (const { i, x, y, radius, intensity, thought } of halos) {
      let layer;
      if (!menu && !ending && thought) {
        thought.left = x;
        thought.right = w - x;
        // Keep formulae from neighboring heads on their own sides of the midline.
        for (const other of spots) {
          const offset = other.face.x - x;
          if (Math.abs(other.face.y - y) > 2 * radius) continue;
          if (offset < 0) thought.left = Math.min(thought.left, -offset / 2);
          if (offset > 0) thought.right = Math.min(thought.right, offset / 2);
        }
        if (portrait && i !== 1) {
          const plane = (deer[i].meadowHalo ??= meadowHalo(scene));
          // Stay just behind the animal, in front of the distant blades of grass.
          const root = deer[i].root;
          const depth = eyeZ - root.position.z + 1.15 * root.scale.y,
            diameter = 4.4 * radius;
          plane.sprite.visible = true;
          plane.sprite.position.copy(worldAt(x / w, y / h, depth));
          plane.sprite.scale.setScalar((diameter * depth * fov) / h);
          layer = plane.prepare(x, y, diameter);
        }
      }
      fx.aura(x, y, radius, t, intensity, menu || ending, ascend, thought, layer);
    }
    discs.forEach((mesh, index) => {
      const shot = shots[index];
      mesh.visible = !!shot && !ending;
      if (!mesh.visible) return;
      const origin = worldAt(0.51, 1.16, 0.996);
      const dest = shot.id < 0 ? worldAt(shot.aim[0], shot.aim[1], 6.6) : spots[shot.id].muzzle;
      const p = shot.p,
        travel = (Math.exp(1.52 * p) - 1) / 3.572;
      mesh.position.lerpVectors(origin, dest, travel);
      mesh.position.y += 1.04 * travel * (1 - travel);
      mesh.rotation.set(1.24 + 0.62 * sin(p * PI * 3), p * 4.66, 0.5 + p * 4.47);
      mesh.scale.setScalar(lerp(0.62, 1, p));
    });
    renderer.render(scene, camera);
    fx.finish(t);
    return spots;
  }
  function hitTest(x, y, focus) {
    let best = 1,
      id = -1;
    const dist = (pt, rx, ry) => ((pt.x - x) / rx) ** 2 + ((pt.y - y) / ry) ** 2;
    spots.forEach(({ body, face, crown, mx, base, unit }, i) => {
      const w = Math.max(unit, 82);
      const d = Math.min(
        dist(body, w * 0.89, unit * 0.6),
        dist(face, w * 0.69, unit * 0.77),
        dist({ x: face.x, y: (face.y + crown.y) / 2 }, w * 0.47, unit * 0.46),
        dist(mx, w * 0.45, w * 0.44),
        dist({ x: body.x, y: (body.y + base.y) * 0.5 }, w * 0.71, unit * 0.56)
      );
      const score = d * (focus?.[i] && !focus[i].incoming ? 0.82 : 1);
      if (score < best) {
        best = score;
        id = i;
      }
    });
    return id;
  }
  function impact(shot, t) {
    const pt = shot.id >= 0 ? spots[shot.id].mx : { x: shot.aim[0] * w, y: shot.aim[1] * h };
    if (shot.id >= 0) deer[shot.id].bite = t;
    fx.burst(pt.x, pt.y, t, shot.success);
    if (shot.id < 0) return { x: pt.x, y: pt.y - 36 };
    const { crown, face } = spots[shot.id];
    return { x: face.x, y: Math.max(crown.y - 6, h * 0.213) };
  }
  resize();
  return {
    resize,
    draw,
    hitTest,
    impact,
    reset() {
      for (const d of deer) {
        d.bite = -10;
        d.look = 0;
      }
    },
  };
}
