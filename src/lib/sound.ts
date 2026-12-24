"use client";

const FILES = {
  keep: "impact-medium-firm",
  toss: "whoosh-medium-soft",
  reveal: "boom-hit-soft",
  build: "riser-1s-soft",
  tap: "pop-small-in",
} as const;

const LEVEL: Record<Effect, number> = { keep: 0.35, toss: 0.3, reveal: 0.45, build: 0.25, tap: 0.2 };

export type Effect = keyof typeof FILES;

let context: AudioContext | null = null;
let fireplace: GainNode | null = null;
let crackling: ReturnType<typeof setTimeout> | undefined;
const buffers = new Map<Effect, Promise<AudioBuffer>>();

function noise(ctx: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = brown ? last * 3.5 : white;
  }
  return buffer;
}

/** One snap of burning wood: a few milliseconds of filtered noise. */
function crackle(ctx: AudioContext, out: AudioNode, grain: AudioBuffer) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  const length = 0.008 + Math.random() * 0.03;
  source.buffer = grain;
  filter.type = "bandpass";
  filter.frequency.value = 900 + Math.random() * 3600;
  filter.Q.value = 1.4;
  gain.gain.setValueAtTime(0.15 + Math.random() ** 3 * 0.9, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(now, Math.random() * 0.5, length + 0.02);
}

/** Starts or stops the fireplace. Browsers only allow the first start from a click. */
export function setFireplace(on: boolean) {
  if (!on) {
    clearTimeout(crackling);
    if (context && fireplace) fireplace.gain.setTargetAtTime(0, context.currentTime, 0.15);
    // Once it has faded, let the audio engine sleep.
    crackling = setTimeout(() => void context?.suspend(), 900);
    return;
  }
  context ??= new AudioContext();
  void context.resume();
  const ctx = context;
  if (!fireplace) {
    fireplace = ctx.createGain();
    fireplace.gain.value = 0;
    fireplace.connect(ctx.destination);
    const bed = ctx.createBufferSource();
    const low = ctx.createBiquadFilter();
    const level = ctx.createGain();
    bed.buffer = noise(ctx, 4, true);
    bed.loop = true;
    low.type = "lowpass";
    low.frequency.value = 420;
    level.gain.value = 0.5;
    bed.connect(low).connect(level).connect(fireplace);
    bed.start();
  }
  fireplace.gain.setTargetAtTime(0.22, ctx.currentTime, 0.6);
  const grain = noise(ctx, 1, false);
  const out = fireplace;
  const next = () => {
    crackle(ctx, out, grain);
    // Snaps come in little runs with gaps between them.
    crackling = setTimeout(next, Math.random() < 0.6 ? 30 + Math.random() * 130 : 300 + Math.random() * 1100);
  };
  clearTimeout(crackling);
  next();
}

export async function play(effect: Effect, enabled: boolean) {
  if (!enabled) return;
  context ??= new AudioContext();
  const ctx = context;
  if (ctx.state === "suspended") await ctx.resume();
  if (!buffers.has(effect)) {
    buffers.set(
      effect,
      fetch(`/sfx/${FILES[effect]}.mp3`)
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data)),
    );
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = await buffers.get(effect)!;
  gain.gain.value = LEVEL[effect];
  source.connect(gain).connect(ctx.destination);
  source.start();
}
