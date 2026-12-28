import { launch, entry, observe } from './launch.mjs';
const browser = await launch();
const viewport = (process.argv[2] || '1366x768').split('x').map(Number);
const p = await browser.newPage({
  viewport: { width: viewport[0], height: viewport[1] },
  hasTouch: viewport[0] < 700,
});
observe(p);
const shot = async (label) => p.screenshot({ path: 'verify/' + label + viewport[0] + '.jpg', quality: 95 });
try {
  await p.goto(entry);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(550);
  await shot('home');
  await p.click('#startBtn');
  await p.waitForSelector('.target:visible');
  await p.waitForTimeout(530);
  await shot('field');
  await p.waitForTimeout(1650);
  await shot('danger');
  await p.waitForSelector('#result:visible', { timeout: 20000 });
  await p.waitForTimeout(890);
  await shot('fail');
  await p.click('#retryBtn');
  await p.waitForSelector('.target:visible');
  await p.keyboard.press('2');
  await p.waitForTimeout(500);
  await shot('eat');
  await p.click('#pauseBtn');
  await shot('pause');
} finally {
  await browser.close();
}
