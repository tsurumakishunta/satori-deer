// The soundtrack starts on the first gesture. Short effects follow the simulation.
export function soundEngine(initiallyOn) {
  let ctx,
    master,
    buffer,
    enabled = initiallyOn,
    held = false,
    musicStarted = false;
  const music = new Audio(MUSIC);
  music.loop = true;
  music.volume = 0.69;
  function sync() {
    music.muted = !enabled;
    if (held || !enabled) music.pause();
    else if (musicStarted) music.play().catch(() => {});
    if (master) master.gain.setTargetAtTime(enabled && !held ? 0.64 : 0, ctx.currentTime, 0.01);
  }
  function unlock() {
    if (!enabled) return;
    if (!ctx) {
      if (window.AudioContext) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.connect(ctx.destination);
        buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.42), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
    }
    if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
    musicStarted = true;
    sync();
  }
  function tone(hz, len, gain = 0.055, delay = 0, end = hz) {
    const time = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.frequency.setValueAtTime(hz, time);
    osc.frequency.exponentialRampToValueAtTime(end, time + len);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(gain, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, time + len);
    osc.connect(env);
    env.connect(master);
    osc.start(time);
    osc.stop(time + len + 0.015);
  }
  function noise(freq, to, len, gain, delay = 0) {
    const time = ctx.currentTime + delay;
    const src = ctx.createBufferSource(),
      env = ctx.createGain(),
      eq = ctx.createBiquadFilter();
    src.buffer = buffer;
    eq.type = 'bandpass';
    eq.frequency.setValueAtTime(freq, time);
    eq.frequency.exponentialRampToValueAtTime(to, time + len);
    eq.Q.value = 0.84;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + len * 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, time + len);
    src.connect(eq);
    eq.connect(env);
    env.connect(master);
    src.start(time);
    src.stop(time + len);
  }
  function play(type) {
    if (!enabled || held || !ctx) return;
    switch (type) {
      case 'go':
        music.currentTime = 0;
        tone(890, 0.62, 0.064);
        tone(1783, 0.51, 0.023);
        break;
      case 'think':
        tone(703, 1, 0.037);
        tone(1413, 0.78, 0.017);
        break;
      case 'throw':
        noise(660, 3490, 0.26, 0.17);
        tone(259, 0.17, 0.045, 0, 763);
        break;
      case 'bite':
      case 'bonus':
        noise(5240, 1450, 0.066, 0.24);
        noise(4840, 680, 0.085, 0.21, 0.061);
        noise(3640, 1690, 0.096, 0.13, 0.132);
        tone(492, 0.11, 0.087, 0, 189);
        tone(type === 'bonus' ? 1830 : 1174, 0.35, 0.042, 0.081);
        break;
      case 'warn':
        tone(522, 0.48, 0.074, 0, 897);
        tone(522, 0.38, 0.047, 0.17, 897);
        break;
      case 'miss':
        tone(193, 0.21, 0.059, 0, 74);
        break;
      case 'empty':
        tone(137, 0.099, 0.076);
        break;
      case 'lose':
        noise(110, 2400, 0.4, 0.09);
        tone(138, 4.9, 0.21);
        tone(276, 3.2, 0.101);
        tone(565, 3, 0.077, 0.021);
        tone(948, 2.8, 0.034);
        tone(1623, 2.2, 0.024);
        break;
      case 'win':
        tone(938, 1.3, 0.08);
        tone(1880, 1, 0.031);
        noise(1490, 8192, 0.37, 0.085);
        break;
      default:
        tone(845, 0.19, 0.046);
    }
  }
  return {
    play,
    unlock,
    hold(value) {
      held = value;
      sync();
    },
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) unlock();
      sync();
      play('click');
    },
  };
}
