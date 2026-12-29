import { launch, entry, observe } from './launch.mjs';
import assert from 'node:assert/strict';
const browser = await launch();
const mobile = process.argv.includes('--mobile');
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const errors = [],
  external = [];
const p = await browser.newPage({ viewport, hasTouch: mobile });
observe(p, errors);
p.on('request', (r) => {
  if (r.url().startsWith('http')) external.push(r.url());
});
const shot = (label) =>
  p.screenshot({ path: 'verify/' + (mobile ? 'phone-' : '') + label + '.jpg', quality: 93 });
const click = async (selector) => (mobile ? p.tap(selector) : p.click(selector));
try {
  await p.goto(entry);
  await p.evaluate(() => document.fonts.ready);
  await click('#howBtn');
  await shot('guide');
  await click('#readyBtn');
  await p.waitForSelector('.target:visible');
  await click('#pauseBtn');
  const paused = await p.textContent('#seconds');
  await p.waitForTimeout(1150);
  assert.equal(await p.textContent('#seconds'), paused);
  await click('#continueBtn');
  if (mobile) await p.touchscreen.tap(196, 304);
  else await p.mouse.click(640, 441);
  await p.waitForFunction(() => document.querySelector('#score').textContent !== '0', null, {
    timeout: 4000,
  });
  console.log('deer direct hit, pause, resume OK');
  const start = Date.now();
  await p.evaluate(() => {
    const f = (window.testFrames = []);
    requestAnimationFrame(function frame(t) {
      f.push(t);
      requestAnimationFrame(frame);
    });
  });
  // Give each thought a little time to register, including simultaneous ones.
  let trio = false,
    hits = 1,
    usedKeys = false;
  while (Date.now() - start < 65000) {
    const state = await p.evaluate(() => ({
      result: document.body.dataset.page === 'end',
      time: document.querySelector('#seconds').textContent,
      live: [...document.querySelectorAll('.target')].flatMap((el, i) => {
        if (el.hidden) return [];
        const b = el.getBoundingClientRect();
        return [
          {
            id: i,
            x: b.x + b.width / 2,
            y: b.y + b.height / 2,
            progress: parseFloat(el.querySelector('i').style.transform.substring(7)),
          },
        ];
      }),
    }));
    if (state.result) break;
    if (state.live.length === 3 && !trio) {
      trio = true;
      // Wait until all three sets of equations are visible, including the two over the meadow.
      await p.waitForTimeout(710);
      await shot('final-wave');
    }
    if (!state.live.length || state.live[0].progress < 0.13) {
      await p.waitForTimeout(48);
      continue;
    }
    const a = state.live.sort((a, b) => b.progress - a.progress)[0];
    if (!usedKeys && !mobile) {
      await p.keyboard.press(String(a.id + 1));
      usedKeys = true;
    } else if (mobile) await p.touchscreen.tap(a.x, a.y);
    else await p.mouse.click(a.x, a.y);
    hits++;
    await p.waitForTimeout(280);
  }
  await p.waitForSelector('#result:visible', { timeout: 5000 });
  await p.waitForTimeout(900);
  await shot('win');
  const info = await p.evaluate(() => ({
    outcome: document.querySelector('#outcome').textContent,
    count: document.querySelector('#count').textContent,
    score: document.querySelector('#points').textContent,
    best: localStorage.getItem('satori.best'),
    fps: (testFrames.length * 1000) / (testFrames.at(-1) - testFrames[0]),
  }));
  console.log(JSON.stringify({ info, trio, hits, elapsed: (Date.now() - start) / 1000 }));
  assert.equal(info.outcome, '阻止成功');
  assert.equal(info.count, '21 回');
  assert.ok(trio);
  assert.equal(external.length, 0);
  assert.equal(errors.length, 0);
  await click('#retryBtn');
  await p.waitForSelector('#hud:visible');
  assert.equal(await p.textContent('#score'), '0');
  await click('#pauseBtn');
  await click('#quitBtn');
  await p.waitForSelector('#home:visible');
  await click('#sound');
  assert.equal(await p.getAttribute('#sound', 'aria-label'), '音を出す');
  await p.reload();
  assert.equal(await p.getAttribute('#sound', 'aria-label'), '音を出す');
  assert.equal(await p.evaluate(() => localStorage.getItem('satori.best')), info.best);
  console.log('replay, reset, title, sound and record persistence OK');
} finally {
  await browser.close();
}
