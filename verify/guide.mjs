import { launch, observe, entry } from './launch.mjs';
import assert from 'node:assert/strict';
const browser = await launch();
const errors = [];
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1398, height: 779 },
      hasTouch: mobile,
    });
    observe(p, errors);
    const click = (s) => (mobile ? p.tap(s) : p.click(s));
    const shot = async (label) => {
      await p.waitForTimeout(250);
      await p.screenshot({ path: 'verify/' + (mobile ? 'touch-' : '') + label + '.jpg', quality: 96 });
    };
    await p.goto(process.argv[2] ?? entry);
    await p.evaluate(() => document.fonts.ready);
    await click('#howBtn');
    await shot('instructions');
    if (mobile) await click('#castTab');
    await p.waitForSelector('#viewer:visible');
    const view = p.locator('#viewer');
    const bounds = await view.boundingBox();
    const x = bounds.x + 0.5 * bounds.width,
      y = bounds.y + 0.5 * bounds.height;
    const stats = () =>
      p.evaluate(() => {
        const panel = document.getElementById('how');
        return {
          height: panel.clientHeight,
          total: panel.scrollHeight,
          width: panel.clientWidth,
          full: panel.scrollWidth,
        };
      });
    await shot('gallery');
    const dims = await stats();
    console.log({ mobile, dims, bounds });
    assert.ok(dims.full <= dims.width + 1);
    assert.equal(await p.textContent('#deerName'), 'ミカサ');
    assert.equal(await p.locator('#fieldNotes a').count(), 2);
    if (mobile) {
      const cdp = await p.context().newCDPSession(p);
      const touch = (type, positions) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: positions.map(([x, y], id) => ({ x, y, id })),
        });
      await touch('touchStart', [[x, y]]);
      for (let k = 1; k <= 9; k++) await touch('touchMove', [[x - 14 * k, y + 2 * k]]);
      await touch('touchEnd', []);
      await shot('swipe');
      await touch('touchStart', [
        [x - 22, y],
        [x + 22, y],
      ]);
      await touch('touchMove', [
        [x - 42, y],
        [x + 42, y],
      ]);
      await touch('touchEnd', []);
      assert.ok(await p.isEnabled('#zoomOut'));
      await shot('pinch');
      await click('#resetView');
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x - 0.264 * bounds.width, y + 12, { steps: 10 });
      await p.waitForTimeout(120);
      await p.mouse.up();
      await shot('behind');
      await click('#resetView');
      await view.focus();
      for (let k = 0; k < 3; k++) await p.keyboard.press('ArrowRight');
      await shot('headon');
      await p.keyboard.press('Home');
      await click('#zoomIn');
      await click('#zoomIn');
      await click('#zoomIn');
      await shot('detail');
      await click('#resetView');
      assert.ok(await p.isDisabled('#zoomOut'));
    }
    for (const name of ['カスガ', 'ワカクサ', 'ミカサ']) {
      await click('#nextDeer');
      assert.equal(await p.textContent('#deerName'), name);
      await shot('model-' + (await p.textContent('#castIndex')));
    }
    await click('#previousDeer');
    assert.equal(await p.textContent('#deerName'), 'ワカクサ');
    if (mobile) await click('#rulesTab');
    await click('#readyBtn');
    await p.waitForSelector('.target:visible');
    await shot('thought-start');
    await p.waitForTimeout(2060);
    await shot('thought-late');
    // The thought bubble follows the head every frame, so aim at its current position.
    const bubble = await p.locator('.target:visible').first().boundingBox();
    const aimX = bubble.x + bubble.width / 2;
    const aimY = bubble.y + bubble.height / 2;
    if (mobile) await p.touchscreen.tap(aimX, aimY);
    else await p.mouse.click(aimX, aimY);
    await p.waitForFunction(() => document.querySelector('#score').textContent !== '0');
    await click('#pauseBtn');
    await p.waitForSelector('#continueBtn:visible');
    assert.ok(await view.isHidden());
    await click('#quitBtn');
    await p.waitForSelector('#home:visible');
    await click('#howBtn');
    await click('#closeBtn');
    assert.ok(await p.locator('#panel').isHidden());
    await p.goto('about:blank');
    await p.goto((process.argv[2] ?? entry) + '#characters');
    await p.waitForSelector('#viewer:visible');
    assert.equal(await p.textContent('#deerName'), 'ミカサ');
    if (mobile) {
      await p.setViewportSize({ width: 320, height: 568 });
      const scrollable = await p.locator('#how').evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop > 0;
      });
      assert.ok(scrollable);
      await shot('notes');
      await click('#rulesTab');
      await p.waitForSelector('#readyBtn:visible');
    }
    await p.close();
  }
  assert.equal(errors.length, 0);
  console.log('Viewer, thought effect, interaction and return OK');
} finally {
  await browser.close();
}
