import { launch, entry, observe } from './launch.mjs';
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  observe(p);
  await p.goto(entry);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1000);
  for (const [width, height, name] of [
    [1440, 900, 'title'],
    [390, 844, 'mobile'],
    [1280, 720, 'wide'],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(500);
    await p.screenshot({ path: 'verify/' + name + '.jpg', quality: 94 });
  }
} finally {
  await browser.close();
}
