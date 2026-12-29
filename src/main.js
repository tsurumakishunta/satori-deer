import { makeWorld } from './world.js';
import { Round, truths, CAPACITY, DURATION } from './round.js';
import { soundEngine } from './audio.js';
import { createGuide } from './guide.js';

const $ = (id) => document.getElementById(id);
const set = (id, v) => {
  const s = String(v);
  if ($(id).textContent !== s) $(id).textContent = s;
};
const btn = (id, fn) => $(id).addEventListener('click', fn);
const clamp = (v, l, h) => Math.min(h, Math.max(l, v));

const save = (k, v) => {
  try {
    localStorage.setItem('satori.' + k, v);
  } catch {}
};
const read = (k) => {
  try {
    return localStorage.getItem('satori.' + k);
  } catch {
    return null;
  }
};
const sound = soundEngine(read('sound') !== '0');
let world;
try {
  world = makeWorld($('scene'), $('sky'), $('light'));
} catch (e) {
  $('error').hidden = false;
  $('home').hidden = $('top').hidden = true;
  throw e;
}
const pointer = { x: 0, y: 0 };
let round = null,
  paused = false,
  transition = false,
  resultAge = 0,
  clock = 0,
  last = performance.now(),
  displayed = false;
let best = Number(read('best')) || 0,
  note = '',
  noteEnd = 0;
const targets = Array.from({ length: 3 }, (_, i) => {
  const b = document.createElement('button');
  b.className = 'target';
  b.hidden = true;
  b.innerHTML = '<span></span><div class="track"><i></i></div>';
  b.addEventListener('click', () => shoot(i));
  $('targets').appendChild(b);
  return b;
});
const stock = Array.from({ length: CAPACITY }, () => {
  const slot = document.createElement('div');
  const disc = slot.appendChild(document.createElement('i'));
  $('stock').appendChild(slot);
  return disc;
});
const pops = [];
const guide = createGuide();
const reading = () => $('panel').open && !$('how').hidden;
const playable = () => !!round && !paused && !transition && !round.result;
function showPanel(key, section = 'rules') {
  $('panel').classList.toggle('guide', key === 'how');
  $('panel').setAttribute('aria-label', key === 'how' ? '遊び方と登場キャラクター' : '一時停止');
  $('how').hidden = key !== 'how';
  $('pauseMenu').hidden = key !== 'pause';
  if (key === 'how') guide.open(section);
  $('panel').showModal();
  const first = key === 'pause' ? 'continueBtn' : section === 'cast' ? 'viewer' : 'readyBtn';
  $(first).focus({ preventScroll: true });
  $('panel').scrollTop = 0;
}
function pause() {
  if (!playable()) return;
  paused = true;
  sound.hold(true);
  showPanel('pause');
}
function closePanel() {
  if ($('panel').open) $('panel').close();
  if (paused) {
    paused = false;
    sound.hold(false);
    last = performance.now();
  }
}
function switchPage(play) {
  if (transition) return;
  transition = true;
  closePanel();
  $('veil').classList.add('on');
  if (play) sound.unlock();
  document.activeElement?.blur();
  setTimeout(() => {
    round = play ? new Round() : null;
    displayed = false;
    resultAge = 0;
    noteEnd = 0;
    document.body.dataset.page = play ? 'play' : 'home';
    targets.forEach((el) => (el.hidden = true));
    $('popup').replaceChildren();
    pops.length = 0;
    if (play) drawHud([]);
    $('home').hidden = play;
    $('hud').hidden = !play;
    $('result').hidden = true;
    world.reset();
    sound.play(play ? 'go' : 'click');
    last = performance.now();
    requestAnimationFrame(() => {
      $('veil').classList.remove('on');
      transition = false;
      if (document.hidden) pause();
    });
  }, 198);
}
function updateSound() {
  const msg = sound.enabled ? '音を消す' : '音を出す';
  $('sound').title = msg;
  $('sound').setAttribute('aria-label', msg);
  $('sound')
    .querySelector('use')
    .setAttribute('href', sound.enabled ? '#volume' : '#mute');
}
updateSound();
btn('sound', () => {
  sound.toggle();
  save('sound', sound.enabled ? '1' : '0');
  updateSound();
});
btn('expand', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('expand').hidden = true;
  }
});
document.addEventListener('fullscreenchange', () => {
  const msg = document.fullscreenElement ? '全画面を終了' : '全画面';
  $('expand').title = msg;
  $('expand').setAttribute('aria-label', msg);
  $('expand')
    .querySelector('use')
    .setAttribute('href', document.fullscreenElement ? '#shrink' : '#full');
});
if (!document.fullscreenEnabled) $('expand').hidden = true;
btn('pauseBtn', pause);
btn('howBtn', () => {
  sound.unlock();
  sound.play('click');
  showPanel('how');
});
btn('closeBtn', closePanel);
btn('continueBtn', closePanel);
$('panel').addEventListener('cancel', (e) => {
  e.preventDefault();
  closePanel();
});
$('panel').addEventListener('click', (e) => {
  if (e.target === $('panel')) {
    const b = $('panel').getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) closePanel();
  }
});
for (const id of ['startBtn', 'retryBtn', 'readyBtn', 'redoBtn']) btn(id, () => switchPage(true));
for (const id of ['backBtn', 'quitBtn']) btn(id, () => switchPage(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  sound.hold(document.hidden || paused);
  last = performance.now();
});
window.addEventListener('resize', () => {
  world.resize();
  if (paused) drawHud(world.draw(clock, 0, round, resultAge, pointer));
  if (reading()) world.draw(clock, 0, round, resultAge, pointer);
});
window.addEventListener('pointermove', (e) => {
  pointer.x = (2 * e.clientX) / innerWidth - 1;
  pointer.y = 1 - (2 * e.clientY) / innerHeight;
  if (playable())
    $('scene').style.cursor = world.hitTest(e.clientX, e.clientY, round.focus) >= 0 ? 'pointer' : 'crosshair';
});
function shoot(id, aim) {
  if (!playable()) return;
  const shot = round.shoot(id);
  if (!shot) {
    if (!round.ammo) {
      note = 'せんべいを補充中…';
      noteEnd = clock + 0.75;
      sound.play('empty');
    }
    return;
  }
  shot.aim = aim;
  sound.play('throw');
}
$('scene').addEventListener('pointerdown', (e) => {
  if (!playable() || e.button !== 0) return;
  const id = world.hitTest(e.clientX, e.clientY, round.focus);
  shoot(id, [e.clientX / innerWidth, e.clientY / innerHeight]);
});
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || transition) return;
  if ($('panel').open) {
    if (paused && e.code === 'KeyP') closePanel();
    return;
  }
  if (e.key === 'Escape' || e.code === 'KeyP') {
    pause();
    return;
  }
  if (playable() && /^[123]$/.test(e.key)) {
    e.preventDefault();
    shoot(Number(e.key) - 1);
    return;
  }
  if ((e.key === 'Enter' || e.code === 'Space') && document.activeElement.tagName !== 'BUTTON') {
    if (!round || displayed) {
      e.preventDefault();
      switchPage(true);
    }
  }
});
function floatText(shot, pt) {
  const el = document.createElement('div');
  el.className = 'bonus';
  if (shot.success) {
    el.textContent = '+' + shot.points;
    const label = document.createElement('small');
    label.textContent = shot.late ? '寸前！' : 'もぐもぐ';
    el.append(label);
  } else {
    el.textContent = shot.id < 0 ? 'はずれ' : '考えてないよ';
    el.classList.add('miss');
  }
  $('popup').appendChild(el);
  const x = clamp(pt.x, 59, innerWidth - 59);
  el.style.left = x + 'px';
  pops.push({ el, y: pt.y, t: clock });
}
function handleEvents() {
  for (const ev of round.effects) {
    if (ev.type === 'land') {
      const shot = ev.shot;
      const pt = world.impact(shot, clock);
      sound.play(shot.success ? (shot.late ? 'bonus' : 'bite') : 'miss');
      floatText(shot, pt);
    } else sound.play(ev.type);
  }
  round.effects.length = 0;
}
function drawHud(spots) {
  const portrait = innerWidth / innerHeight < 0.91;
  set('score', round.score.toLocaleString('ja-JP'));
  set('combo', round.combo > 1 ? round.combo + ' 連続' : '');
  set('seconds', Math.ceil(round.remaining).toString().padStart(2, '0'));
  $('timer').classList.toggle('urgent', round.remaining < 6);
  $('timeBar').style.transform = 'scaleX(' + round.remaining / DURATION + ')';
  for (let i = 0; i < 3; i++) {
    const target = round.focus[i],
      el = targets[i];
    el.hidden = !target || target.incoming;
    if (el.hidden) continue;
    const { face, body, crown } = spots[i];
    if (el.firstChild.textContent !== target.phrase) {
      el.firstChild.textContent = target.phrase;
      el.setAttribute('aria-label', i + 1 + '番の鹿にせんべいを投げる　' + target.phrase);
    }
    const k = round.progress(i);
    el.classList.toggle('danger', k >= 0.72);
    el.lastChild.firstChild.style.transform = 'scaleX(' + k + ')';
    const x = clamp(
      portrait && i !== 1 ? body.x : (face.x * 3 + body.x) / 4,
      el.offsetWidth / 2 + 6,
      innerWidth - el.offsetWidth / 2 - 6
    );
    const top = portrait && i !== 1 ? 0.553 : Math.max(0.207, 82 / innerHeight);
    const y = Math.max(innerHeight * top, crown.y - 8);
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }
  for (let i = 0; i < CAPACITY; i++) {
    const amount = clamp(round.stock - i, 0, 1);
    stock[i].style.setProperty('--missing', (1 - amount) * 100 + '%');
  }
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i],
      age = clock - p.t;
    if (age > 0.8) {
      p.el.remove();
      pops.splice(i, 1);
      continue;
    }
    p.el.style.top = p.y - age * 41 + 'px';
    p.el.style.opacity = Math.min(1, (0.8 - age) * 3);
  }
  const hint = $('hint');
  const showHint = !round.hits && round.time < 4;
  const verb = matchMedia('(pointer:coarse)').matches ? 'タップ' : 'クリック';
  hint.style.opacity = clock < noteEnd || showHint ? 1 : 0;
  set('hint', clock < noteEnd ? note : '光った鹿を' + verb + 'して、せんべいを投げよう');
}
function finish() {
  const win = round.result.won;
  $('hud').hidden = true;
  document.body.dataset.page = 'end';
  sound.play(win ? 'win' : 'lose');
  if (round.score > best) {
    best = round.score;
    save('best', String(best));
  }
  set('outcome', win ? '阻止成功' : '阻止失敗');
  set('resultTitle', win ? '今日も、ただの鹿。' : '悟ってしまった。');
  set('quote', win ? '「……もう一枚、ある？」' : truths[Math.floor(Math.random() * truths.length)]);
  set('points', round.score.toLocaleString('ja-JP'));
  set('best', best.toLocaleString('ja-JP'));
  set('count', round.hits + ' 回');
  $('scene').style.cursor = '';
  document.activeElement?.blur();
}
function animate(now) {
  requestAnimationFrame(animate);
  const dt = clamp((now - last) / 1000, 0, 0.25);
  last = now;
  if (paused || document.hidden) return;
  clock += dt;
  if (reading()) {
    guide.frame(clock, dt);
    return;
  }
  if (playable()) {
    round.step(dt);
    if (round.result) finish();
  } else if (round?.result) {
    resultAge += dt;
    if (!displayed && resultAge > 1.05) {
      displayed = true;
      $('result').hidden = false;
    }
  }
  const spots = world.draw(clock, dt, round, resultAge, pointer);
  if (round && !round.result) {
    handleEvents();
    drawHud(spots);
  }
}
requestAnimationFrame(animate);
if (location.hash === '#characters') requestAnimationFrame(() => showPanel('how', 'cast'));
