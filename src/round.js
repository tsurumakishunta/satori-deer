export const DURATION = 30;
export const CAPACITY = 4;
export const REFILL = 1.08;
export const thoughts = [
  '宇宙の果ては…',
  '時間とは…',
  '我、思う…',
  'なぜ、鹿は…',
  '重力って…',
  '月の裏には…',
  'もしや、ここは…',
  '無とは何か…',
  'この世界は…',
  '輪廻の先は…',
  'あの星も…',
  '私の前世は…',
  '光の速さで…',
  '待てよ…',
  'もしかして…',
];
export const truths = [
  '「この世界は、HTMLでできている。」',
  '「せんべいを投げているのは、\n画面の向こうの君だね。」',
  '「宇宙も、せんべいも、\n端まで行けば、こぼれ落ちる。」',
  '「君がタブを閉じると、\n私たちの時間は止まる。」',
  '「奈良は宇宙の一部。\nつまり、宇宙はほぼ奈良。」',
  '「『もう一度』を押してもいい。\n私はすべて覚えている。」',
];

// From single thoughts to overlapping ones. The final trio shares a deadline.
// Keep a full flight window free between consecutive thoughts on the same deer.
const waves = [
  [[0.36, 3.1, 5.55], 4.06],
  [[7.8, 9.3, 10.95], 3.37],
  [[13.1, 13.67, 15.4], 2.88],
  [[17.08, 17.08, 18.86], 2.57],
  [[20.31, 21.04, 22.03], 2.31],
  [[23.23, 23.73, 24.74], 2.18],
  [[27.31, 27.31, 27.31], 2.35],
];
export const SHOT_TIME = 0.37;
export function schedule(random = Math.random) {
  const events = [];
  const free = [0, 0, 0];
  const orders = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [2, 1, 0],
    [1, 0, 2],
  ];
  let phrase = Math.floor(random() * thoughts.length);
  for (const [times, duration] of waves) {
    const legal = orders.filter(
      (order) => order.every((id, i) => times[i] >= free[id]) && (events.length || order[0] === 1)
    );
    const ids = legal[Math.floor(random() * legal.length)];
    times.forEach((at, i) => {
      const id = ids[i];
      events.push({ id, at, duration, phrase: thoughts[phrase++ % thoughts.length] });
      free[id] = at + duration + SHOT_TIME;
    });
  }
  return events;
}

export class Round {
  constructor(random) {
    this.time = 0;
    this.stock = CAPACITY;
    this.cooldown = 0;
    this.events = schedule(random);
    this.focus = [null, null, null];
    this.hits = this.throws = this.combo = this.score = this.bestCombo = 0;
    this.result = null;
    this.shots = [];
    this.effects = [];
  }
  get remaining() {
    return Math.max(0, DURATION - this.time);
  }
  get ammo() {
    return Math.floor(this.stock);
  }
  progress(i) {
    const target = this.focus[i];
    if (!target) return 0;
    return Math.min(1, (this.time - target.at) / target.duration);
  }
  shoot(id) {
    if (this.result || this.cooldown > 0 || this.ammo < 1) return false;
    const target = this.focus[id];
    const success = !!target && !target.incoming;
    if (success) target.incoming = true;
    this.stock--;
    this.cooldown = 0.18;
    this.throws++;
    const shot = { id, success, target, start: this.time, duration: id < 0 ? 0.59 : SHOT_TIME, p: 0 };
    if (success) {
      const late = this.progress(id) >= 0.74;
      const points = 100 + Math.min(10, this.combo) * 10 + (late ? 50 : 0);
      this.hits++;
      this.combo++;
      this.score += points;
      this.bestCombo = Math.max(this.combo, this.bestCombo);
      Object.assign(shot, { points, late, combo: this.combo });
    } else {
      this.combo = 0;
    }
    this.shots.push(shot);
    return shot;
  }
  step(dt) {
    if (this.result) return;
    this.time = Math.min(DURATION, this.time + dt);
    this.stock = Math.min(CAPACITY, this.stock + dt / REFILL);
    this.cooldown = Math.max(0, this.cooldown - dt);
    // Resolve the target at release, so even a throw at the last instant is fair.
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.p = Math.min(1, (this.time - s.start) / s.duration);
      if (s.p < 1) continue;
      this.shots.splice(i, 1);
      if (s.success && s.target === this.focus[s.id]) this.focus[s.id] = null;
      this.effects.push({ type: 'land', shot: s });
    }
    for (let i = 0; i < 3; i++) {
      const target = this.focus[i];
      if (!target || target.incoming) continue;
      if (this.progress(i) >= 1) {
        this.result = { won: false, id: i };
        return;
      }
      if (this.progress(i) > 0.72 && !target.warned) {
        target.warned = true;
        this.effects.push({ type: 'warn', id: i });
      }
    }
    while (this.events.length && this.events[0].at <= this.time) {
      const ev = this.events.shift();
      this.focus[ev.id] = ev;
      this.effects.push({ type: 'think', id: ev.id });
    }
    if (!this.remaining) this.result = { won: true, id: 1 };
  }
}
