// Render actual game frames at a fixed time step and mix the game's Web Audio cues.
import { launch, entry, observe } from './launch.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import assert from 'node:assert/strict';

const fps = 30,
  seconds = 13.4,
  rate = 44100;
const dir = mkdtempSync(join(tmpdir(), 'satori-preview-'));
const video = join(dir, 'preview.mp4'),
  effects = join(dir, 'effects.s16');
const browser = await launch();
const errors = [];
const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
observe(p, errors);
await p.addInitScript(
  ({ seconds, rate }) => {
    let t = 0,
      frames = [],
      timers = [],
      rng = 231;
    const baseRandom = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
    Math.random = baseRandom;
    const ac = new OfflineAudioContext(1, Math.floor(rate * seconds), rate);
    window.AudioContext = function () {
      return new Proxy(ac, {
        get(target, key) {
          if (key === 'currentTime') return t / 1000;
          if (key === 'state') return 'running';
          const v = target[key];
          return typeof v === 'function' ? v.bind(target) : v;
        },
      });
    };
    window.Audio = class {
      play() {
        return Promise.resolve();
      }
      pause() {}
    };
    performance.now = () => t;
    window.requestAnimationFrame = (f) => frames.push(f);
    window.setTimeout = (f, ms) => timers.push({ f, time: t + ms });
    const start = new WeakMap();
    window.renderStep = (i) => {
      t = (i / 30) * 1000;
      if (i === 55) document.querySelector('#startBtn').click();
      if (i === 167) document.querySelectorAll('.target')[1].click();
      if (i === 61 || (i >= 275 && i <= 277)) Math.random = () => 0.01;
      while (timers.length && timers[0].time <= t) timers.shift().f();
      const batch = frames;
      frames = [];
      for (const f of batch) f(t);
      Math.random = baseRandom;
      for (const a of document.getAnimations()) {
        if (!start.has(a)) {
          start.set(a, t);
          a.pause();
        }
        a.currentTime = t - start.get(a);
      }
    };
    window.soundData = async () => {
      const rendered = await ac.startRendering();
      const bytes = Int16Array.from(rendered.getChannelData(0), (n) => Math.max(-1, Math.min(1, n)) * 32767);
      return new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(',')[1]);
        r.readAsDataURL(new Blob([bytes.buffer]));
      });
    };
  },
  { seconds, rate }
);
try {
  await p.goto(entry);
  await p.evaluate(() => document.fonts.ready);
  const proc = spawn(
    ffmpeg.path,
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '17',
      '-preset',
      'fast',
      '-threads',
      '5',
      video,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }
  );
  const exit = once(proc, 'close');
  for (let i = 0; i < Math.round(fps * seconds); i++) {
    await p.evaluate((n) => window.renderStep(n), i);
    const frame = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain');
    if (i === 40) {
      writeFileSync('preview.jpg', frame);
      writeFileSync('docs/preview.jpg', frame);
    }
    if ([40, 163, 170, 180, 188, 193, 272, 300, 370].includes(i)) writeFileSync('verify/frame-' + i + '.jpg', frame);
  }
  proc.stdin.end();
  assert.equal((await exit)[0], 0);
  assert.equal(errors.length, 0);
  const data = Buffer.from(await p.evaluate(() => window.soundData()), 'base64');
  writeFileSync(effects, data);
  const mix = spawnSync(
    ffmpeg.path,
    [
      '-v',
      'error',
      '-y',
      '-i',
      video,
      '-f',
      's16le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      effects,
      '-i',
      'assets/night.mp3',
      '-filter_complex',
      '[1:a]volume=1.05[s];[2:a]volume=1.6,adelay=2033|2033[m];[s][m]amix=inputs=2:duration=first,volume=2.5,afade=t=out:st=12.3:d=1.08[out]',
      '-map',
      '0:v',
      '-map',
      '[out]',
      '-c:v',
      'copy',
      '-ac',
      '2',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      'preview.mp4',
    ],
    { stdio: 'inherit', windowsHide: true }
  );
  assert.equal(mix.status, 0);
  unlinkSync(effects);
  unlinkSync(video);
  rmdirSync(dir);
  console.log('Captured', seconds, 'seconds.');
} finally {
  await browser.close();
}
