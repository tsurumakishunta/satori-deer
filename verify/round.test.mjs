import test from 'node:test';
import assert from 'node:assert/strict';
import { Round, REFILL, CAPACITY, DURATION, schedule, SHOT_TIME } from '../src/round.js';

test('events leave enough room for the previous cracker and all have deadlines', () => {
  for (let n = 0; n < 500; n++) {
    let seed = (n + 1) * 100;
    const events = schedule(() => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const free = [0, 0, 0];
    assert.equal(events.length, 21);
    assert.equal(events[0].id, 1);
    for (const e of events) {
      assert.ok(e.at >= free[e.id]);
      assert.ok(e.at + e.duration < DURATION);
      free[e.id] = e.at + e.duration + SHOT_TIME;
    }
  }
});
test('unanswered thoughts end the round and freeze the result', () => {
  const r = new Round();
  r.step(0.42);
  r.step(4.1);
  assert.deepEqual(r.result, { won: false, id: 1 });
  const time = r.time;
  assert.equal(r.shoot(1), false);
  r.step(1);
  assert.equal(r.time, time);
});
test('throwing at the last instant succeeds, grants bonus and prevents double credit', () => {
  const r = new Round();
  r.step(0.4);
  r.step(4);
  assert.ok(r.progress(1) > 0.96);
  const shot = r.shoot(1);
  assert.equal(shot.points, 150);
  assert.equal(r.shoot(1), false);
  r.step(0.28);
  assert.equal(r.shoot(1).success, false);
  assert.equal(r.score, 150);
  assert.equal(r.combo, 0);
  r.step(0.16);
  assert.equal(r.result, null);
  assert.equal(r.focus[1], null);
});
test('a miss costs one cracker, and the rack refills over time', () => {
  const r = new Round();
  for (let i = 0; i < CAPACITY; i++) {
    if (i) r.step(0.28);
    assert.ok(r.shoot(-1));
  }
  assert.equal(r.ammo, 0);
  assert.equal(r.shoot(1), false);
  r.step(REFILL - 3 * 0.28 + 0.001);
  assert.equal(r.ammo, 1);
});
test('all targets can be cleared by a player with a 0.45 second reaction time', () => {
  for (const dt of [1 / 60, 1 / 24, 0.1, 0.2]) {
    const r = new Round();
    for (let i = 0; i < 3000 && !r.result; i++) {
      r.step(dt);
      const n = r.focus.findIndex((f) => f && !f.incoming && r.time - f.at >= 0.45);
      if (n >= 0) r.shoot(n);
    }
    assert.equal(r.result.won, true);
    assert.equal(r.time, 30);
    assert.equal(r.hits, 21);
    assert.equal(r.throws, r.hits);
    assert.equal(r.bestCombo, 21);
  }
});
test('ignoring the final trio cannot produce a win', () => {
  const r = new Round();
  while (!r.result) {
    r.step(0.02);
    const n = r.focus.findIndex((f) => f && !f.incoming);
    if (n >= 0 && r.time < 27) r.shoot(n);
  }
  assert.equal(r.result.won, false);
  assert.equal(r.hits, 18);
  assert.ok(r.time > 29.6);
});
