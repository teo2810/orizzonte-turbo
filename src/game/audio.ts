export type AudioBus = {
  unlock: () => void;
  setMuted: (muted: boolean) => void;
  engine: (speed: number, boost: number) => void;
  boing: () => void;
  pop: () => void;
  chime: () => void;
  giggle: () => void;
  turbo: (kind: string) => void;
  dispose: () => void;
};

export function createAudio(): AudioBus {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let sfx: GainNode | null = null;
  let music: GainNode | null = null;
  let engineGain: GainNode | null = null;
  let oscA: OscillatorNode | null = null;
  let oscB: OscillatorNode | null = null;
  let muted = false;
  let alive = true;

  function ensure() {
    if (ctx || !alive) return;
    const c = new AudioContext({ latencyHint: "interactive" });
    ctx = c;
    master = c.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(c.destination);
    sfx = c.createGain();
    sfx.gain.value = 0.9;
    sfx.connect(master);
    music = c.createGain();
    music.gain.value = 0.55;
    music.connect(master);

    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    filter.Q.value = 0.5;
    engineGain = c.createGain();
    engineGain.gain.value = 0;
    oscA = c.createOscillator();
    oscB = c.createOscillator();
    oscA.type = "sine";
    oscB.type = "triangle";
    oscA.frequency.value = 64;
    oscB.frequency.value = 96;
    const quiet = c.createGain();
    quiet.gain.value = 0.35;
    oscA.connect(engineGain);
    oscB.connect(quiet);
    quiet.connect(engineGain);
    engineGain.connect(filter);
    filter.connect(music);
    oscA.start();
    oscB.start();

    const pad = c.createGain();
    pad.gain.value = 0.018;
    const p1 = c.createOscillator();
    const p2 = c.createOscillator();
    p1.type = "sine";
    p2.type = "sine";
    p1.frequency.value = 196;
    p2.frequency.value = 246.94;
    p1.connect(pad);
    p2.connect(pad);
    pad.connect(music);
    p1.start();
    p2.start();
  }

  function unlock() {
    ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  function setMuted(next: boolean) {
    muted = next;
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(next ? 0 : 0.85, ctx.currentTime, 0.06);
  }

  function engine(speed: number, boost: number) {
    if (!ctx || !oscA || !oscB || !engineGain || muted) return;
    const wobble = Math.sin(ctx.currentTime * 3.2) * 1.4;
    const f = 58 + speed * 2.4 + boost * 1.6 + wobble;
    oscA.frequency.setTargetAtTime(Math.max(40, f), ctx.currentTime, 0.08);
    oscB.frequency.setTargetAtTime(Math.max(50, f * 1.5), ctx.currentTime, 0.08);
    const g = Math.min(0.07, 0.02 + speed * 0.0035 + boost * 0.002);
    engineGain.gain.setTargetAtTime(g, ctx.currentTime, 0.08);
  }

  function env(peak: number, dur: number, delay = 0) {
    if (!ctx || !sfx) return null;
    const t = ctx.currentTime + delay;
    const g = ctx.createGain();
    g.connect(sfx);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return { g, t };
  }

  function tone(freq: number, to: number, dur: number, peak: number, delay = 0, type: OscillatorType = "sine") {
    if (!ctx || muted) return;
    const slot = env(peak, dur, delay);
    if (!slot) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), slot.t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, to), slot.t + dur * 0.92);
    o.connect(slot.g);
    o.start(slot.t);
    o.stop(slot.t + dur + 0.02);
  }

  function noise(dur: number, freq: number, peak: number, kind: BiquadFilterType) {
    if (!ctx || muted) return;
    const slot = env(peak, dur);
    if (!slot) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = kind;
    f.frequency.value = freq;
    f.Q.value = 0.6;
    src.connect(f);
    f.connect(slot.g);
    src.start(slot.t);
  }

  function boing() {
    const f = 200 + Math.random() * 30;
    tone(f, 72, 0.34, 0.2, 0, "sine");
    tone(f * 0.5, 48, 0.34, 0.08, 0, "triangle");
  }

  function pop() {
    tone(340 + Math.random() * 20, 220, 0.12, 0.08);
  }

  function chime() {
    tone(392, 360, 0.22, 0.09, 0);
    tone(494, 440, 0.24, 0.07, 0.08);
  }

  function giggle() {
    const notes = [320, 400, 360, 450];
    notes.forEach((f, i) => tone(f, f * 0.82, 0.16, 0.1, i * 0.08));
  }

  function turbo(kind: string) {
    if (kind === "bones") {
      giggle();
      noise(0.35, 280, 0.08, "lowpass");
      return;
    }
    if (kind === "shark") {
      noise(0.4, 340, 0.14, "lowpass");
      tone(180, 120, 0.3, 0.08);
      return;
    }
    if (kind === "mud") {
      tone(96, 54, 0.38, 0.18, 0, "sine");
      noise(0.28, 180, 0.1, "lowpass");
      return;
    }
    if (kind === "rod") {
      tone(280, 460, 0.28, 0.1);
      tone(420, 520, 0.22, 0.06, 0.06);
      return;
    }
    if (kind === "hunter") {
      tone(210, 360, 0.18, 0.12);
      noise(0.16, 420, 0.06, "lowpass");
      return;
    }
    if (kind === "twin") {
      tone(210, 280, 0.32, 0.1);
      tone(260, 180, 0.36, 0.07, 0.02);
      noise(0.3, 480, 0.07, "lowpass");
      return;
    }
    noise(0.34, 360, 0.12, "lowpass");
    tone(170, 120, 0.32, 0.09);
  }

  function dispose() {
    alive = false;
    if (ctx) {
      void ctx.close();
      ctx = null;
    }
  }

  return { unlock, setMuted, engine, boing, pop, chime, giggle, turbo, dispose };
}
