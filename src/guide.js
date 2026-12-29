import * as T from 'three';
import { createDeer } from './deer.js';

const cast = [
  { kind: 1, name: 'ミカサ', quote: '「宇宙の果てにも、せんべいはあるのか。」' },
  { kind: 0, name: 'カスガ', quote: '「誰も見ていないときも、月は丸いの？」' },
  { kind: 2, name: 'ワカクサ', quote: '「半分に割れば、せんべいは増える……？」' },
];
const $ = (id) => document.getElementById(id);
const { sin, cos, PI, hypot } = Math;
const clamp = T.MathUtils.clamp;

function compass() {
  const plate = document.createElement('canvas');
  plate.width = plate.height = 768;
  const c = plate.getContext('2d');
  c.translate(384, 384);
  const pool = c.createRadialGradient(0, 0, 0, 0, 0, 355);
  pool.addColorStop(0, '#05081bee');
  pool.addColorStop(0.55, '#0b1129de');
  pool.addColorStop(1, '#03091300');
  c.fillStyle = pool;
  c.fillRect(-384, -384, 768, 768);
  c.strokeStyle = '#f3d69aaf';
  for (const radius of [296, 313]) {
    c.lineWidth = radius === 313 ? 2.7 : 1;
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * PI);
    c.stroke();
  }
  for (let i = 0; i < 80; i++) {
    c.rotate(PI / 40);
    c.fillStyle = i % 10 ? '#f3dca27a' : '#ffdf93';
    c.fillRect(-1, 303, i % 10 ? 1.8 : 4, i % 10 ? 7 : 22);
  }
  const map = new T.CanvasTexture(plate);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const floor = new T.Mesh(
    new T.PlaneGeometry(2.68, 2.68),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide })
  );
  floor.rotation.x = -PI / 2;
  return floor;
}

function studio(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const floor = compass(),
    actors = new Map(),
    target = new T.Vector3(),
    head = new T.Vector3();
  scene.add(floor);
  let width = 0,
    height = 0;
  return function draw(view, t) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setPixelRatio(clamp(devicePixelRatio, 1.65, 2));
      renderer.setSize(w, h, false);
    }
    const kind = cast[view.index].kind;
    if (!actors.has(kind)) {
      const deer = createDeer(kind);
      scene.add(deer.root);
      actors.set(kind, deer);
    }
    for (const [i, deer] of actors) deer.root.visible = i === kind;
    const deer = actors.get(kind);
    deer.animate(t, 0.29 + 0.054 * sin(t * 0.93), 0, view.yaw, 0.345, 0);
    floor.rotation.z = view.yaw;
    floor.material.opacity = clamp(view.pitch * 8, 0, 1);
    const tiltRoom = 0.19 * T.MathUtils.smoothstep(Math.abs(sin(view.yaw) * sin(view.pitch)), 0.08, 0.52);
    const half = Math.max([1.08, 1.27, 1.19][kind] + tiltRoom, (1.52 * h) / w) / view.zoom;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    // Ease the focus from the whole animal to its moving head as the user zooms in.
    target.set(-0.14 * cos(view.yaw), [0.85, 1.038, 0.951][kind], 0.14 * sin(view.yaw));
    deer.head.getWorldPosition(head);
    target.lerp(head, clamp((view.zoom - 1) * 0.62, 0, 1));
    camera.position.set(0, 6 * sin(view.pitch), 6 * cos(view.pitch)).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
}

export function createGuide() {
  const canvas = $('viewer'),
    touches = new Map();
  const defaults = { yaw: 0.37, pitch: 0.135, zoom: 1 };
  const view = { ...defaults, index: 0 };
  let draw,
    velocity = 0,
    prev = 0;
  const zoom = (v) => {
    view.zoom = clamp(v, 1, 2.75);
    $('zoomIn').disabled = view.zoom >= 2.75;
    $('zoomOut').disabled = view.zoom <= 1;
  };
  function reset() {
    velocity = 0;
    touches.clear();
    Object.assign(view, defaults);
    zoom(1);
  }
  function select(delta) {
    reset();
    view.index = (view.index + delta + cast.length) % cast.length;
    const { name, quote } = cast[view.index];
    $('castIndex').textContent = String(view.index + 1).padStart(2, '0');
    $('deerName').textContent = name;
    $('deerQuote').textContent = quote;
  }
  function section(page) {
    $('how').dataset.section = page;
    $('rulesTab').setAttribute('aria-pressed', page === 'rules');
    $('castTab').setAttribute('aria-pressed', page === 'cast');
    $('how').scrollTop = 0;
  }
  $('rulesTab').onclick = () => section('rules');
  $('castTab').onclick = () => section('cast');
  $('previousDeer').onclick = () => select(-1);
  $('nextDeer').onclick = () => select(1);
  $('resetView').onclick = reset;
  $('zoomIn').onclick = () => zoom(view.zoom + 0.35);
  $('zoomOut').onclick = () => zoom(view.zoom - 0.35);
  const distance = () => {
    const [a, b] = touches.values();
    return Math.max(1, hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  };
  const tilt = (delta) => {
    view.pitch = clamp(view.pitch + delta, -0.21, 1.03);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || touches.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
    touches.set(e.pointerId, e);
    velocity = 0;
    prev = e.timeStamp;
  });
  canvas.addEventListener('pointermove', (e) => {
    const last = touches.get(e.pointerId);
    if (!last) return;
    if (touches.size === 2) {
      const previous = distance();
      touches.set(e.pointerId, e);
      zoom((view.zoom * distance()) / previous);
      return;
    }
    const dx = ((e.clientX - last.clientX) * 2 * PI) / (canvas.clientWidth * 0.86);
    view.yaw += dx;
    tilt(((e.clientY - last.clientY) * 2) / canvas.clientHeight);
    velocity = clamp((dx * 1000) / Math.max(10, e.timeStamp - prev), -4, 4);
    prev = e.timeStamp;
    touches.set(e.pointerId, e);
  });
  function release(e) {
    touches.delete(e.pointerId);
    if (e.timeStamp - prev > 70 || e.type === 'pointercancel') velocity = 0;
  }
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || (e.deltaY > 0 && view.zoom === 1) || (e.deltaY < 0 && view.zoom === 2.75)) return;
      e.preventDefault();
      zoom(view.zoom * Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.0018 : 0.044)));
    },
    { passive: false }
  );
  canvas.addEventListener('dblclick', reset);
  canvas.addEventListener('keydown', (e) => {
    const action = {
      ArrowLeft: () => {
        view.yaw -= PI / 10;
      },
      ArrowRight: () => {
        view.yaw += PI / 10;
      },
      ArrowUp: () => tilt(0.11),
      ArrowDown: () => tilt(-0.11),
      '+': () => zoom(view.zoom + 0.35),
      '=': () => zoom(view.zoom + 0.35),
      '-': () => zoom(view.zoom - 0.35),
      Home: reset,
    }[e.key];
    if (!action) return;
    e.preventDefault();
    velocity = 0;
    action();
  });
  return {
    open(page) {
      section(page);
      view.index = 0;
      select(0);
    },
    frame(t, dt) {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      if (!touches.size) {
        view.yaw += velocity * dt;
        velocity *= Math.exp(-6.4 * dt);
      }
      draw ??= studio(canvas);
      draw(view, t);
    },
  };
}
