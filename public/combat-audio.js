import { clips } from "./sound-bank.js";
import { synthFallback } from "./synth-fallback.js";

// One MP3 per bank. Decode once on the client after the first user gesture.
async function bank(ctx, file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw Error(file);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

export function spatialMix(event, listener) {
  if (!listener || event.x == null || event.z == null)
    return { pan: 0, gain: 1 };
  const dx = event.x - listener.x,
    dz = event.z - listener.z;
  const distance = Math.hypot(dx, dz);
  return {
    pan: 0.86 * Math.tanh(dx / 10),
    gain: 0.24 + 0.76 / (1 + (distance / 12) ** 2),
  };
}

// Clip, relative gain, minimum seconds between triggers, base playback rate.
const voices = {
  arrow: ["bow", 0.28, 0.16],
  steam: ["frost", 0.43, 0.35, 0.84],
  cart: ["hit", 0.51, 0.24, 0.68],
  victory: ["horn", 0.42, 2, 1.25],
  pierce: ["pierce", 0.39, 0.22, 0.92],
  bolt: ["bolt", 0.31, 0.22],
  sweep: ["blade", 0.67, 0.16],
  spirit: ["soul", 0.51, 0.22],
  lightning: ["arc", 0.57, 0.18],
  beam: ["arc", 0.43, 0.22, 1.26],
  rift: ["soul", 0.42, 0.27, 0.72],
  fire: ["flame", 0.54, 0.22],
  ice: ["frost", 0.47, 0.26],
  heal: ["soul", 0.46, 0.35, 1.21],
  lob: ["blade", 0.42, 0.32, 0.68],
  blast: ["burst", 0.56, 0.28],
  impact: ["burst", 0.83, 0.29, 0.83],
  meteor: ["burst", 0.62, 0.28, 1.18],
  volley: ["volley", 0.33, 0.32],
  spikes: ["blade", 0.38, 0.22, 1.27],
  rotor: ["blade", 0.34, 0.25, 1.18],
  hostile: ["dash", 0.35, 0.25, 0.77],
  roots: ["hit", 0.49, 0.25, 0.73],
  decoy: ["hit", 0.35, 0.24],
  hurt: ["hit", 0.59, 0.18],
  vanish: ["hit", 0.22, 0.29, 0.75],
  critical: ["crit", 0.39, 0.3],
  dash: ["dash", 0.58, 0.25],
  gold: ["coin", 0.24, 0.4],
  pulse: ["dash", 0.32, 0.42, 0.73],
  exposed: ["bell", 0.47, 0.55, 0.77],
  arrival: ["roar", 1.04, 1.25],
  phase: ["rage", 0.94, 1.06],
  warning: ["warn", 0.63, 1.25],
  boon: ["bell", 0.52, 1.25, 1.36],
  wave: ["horn", 0.55, 1],
  click: ["hit", 0.25, 0.07, 1.83],
};
const varied = new Set([
  "bow",
  "bolt",
  "pierce",
  "volley",
  "blade",
  "arc",
  "soul",
  "hit",
  "burst",
]);
const featured = new Set([
  "victory",
  "arrival",
  "phase",
  "warning",
  "boon",
  "reward",
  "wave",
  "ultimate",
  "exposed",
]);

export function combatAudio(ctx, volume, ambience = () => 0.48) {
  const master = ctx.createGain(),
    background = ctx.createGain(),
    effects = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.ratio.value = 5;
  compressor.knee.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.18;
  master.gain.value = 1;
  background.gain.value = 0.27 * ambience();
  effects.gain.value = volume();
  background.connect(compressor);
  effects.connect(compressor);
  compressor.connect(master).connect(ctx.destination);

  let buffer,
    beds,
    loop,
    mapId = null,
    hidden = false,
    nextAmbient = 0,
    quietUntil = 0;
  let fallback;
  const active = new Map(),
    last = new Map(),
    variants = new Map();
  // Audio variation must never consume the solo simulation's random stream.
  let seed = 6721;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // A distant, spatial accent over the map loop. Route it through the
  // ambience fader, outside the combat voice budget.
  let accent;
  function landscape(now = ctx.currentTime) {
    if (
      hidden ||
      !buffer ||
      !loop ||
      !ambience() ||
      now < nextAmbient ||
      now < quietUntil ||
      accent
    )
      return;
    const [clip, rate] = [
      ["bell", 0.78],
      ["blade", 0.54],
      ["frost", 0.65],
      ["soul", 0.63],
      ["horn", 0.73],
      ["burst", 0.55],
      ["shimmer", 1.3],
      ["arc", 0.54],
    ][mapId];
    const [start, len] = clips[take(clip)];
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.value = 0.22;
    pan.pan.value = random() > 0.5 ? 0.64 : -0.64;
    src.connect(gain).connect(pan).connect(background);
    accent = src;
    src.onended = () => {
      if (accent === src) accent = null;
    };
    src.start(now, start);
    src.stop(now + len / rate);
    nextAmbient = now + 9 + random() * 12;
  }
  function refresh() {
    master.gain.setTargetAtTime(hidden ? 0 : 1, ctx.currentTime, 0.009);
    effects.gain.setTargetAtTime(volume(), ctx.currentTime, 0.009);
    background.gain.setTargetAtTime(0.27 * ambience(), ctx.currentTime, 0.08);
  }
  function soundscape(map) {
    if (map === mapId && (loop || map == null || !beds)) return;
    if (accent) {
      accent.stop();
      accent = null;
    }
    nextAmbient = ctx.currentTime + 4;
    mapId = map;
    if (loop) {
      loop.stop();
      loop = null;
    }
    if (map == null || !beds) return;
    const [start, duration] = clips["map" + map];
    loop = ctx.createBufferSource();
    loop.buffer = beds;
    loop.loop = true;
    loop.loopStart = start;
    loop.loopEnd = start + duration;
    loop.connect(background);
    loop.start(ctx.currentTime, start);
  }
  refresh();
  const ready = Promise.all([
    bank(ctx, "sounds.mp3")
      .then((b) => {
        buffer = b;
      })
      .catch(() => {
        fallback = synthFallback(ctx, effects);
      }),
    bank(ctx, "landscapes.mp3")
      .then((b) => {
        beds = b;
        soundscape(mapId);
      })
      .catch(() => {}),
  ]).then(() => ({ sounds: !!buffer, landscapes: !!beds }));

  function clear() {
    soundscape(null);
    for (const source of active.keys()) source.stop();
    active.clear();
    last.clear();
    quietUntil = 0;
  }
  function visibility(value) {
    hidden = value;
    refresh();
  }
  function take(name) {
    if (!varied.has(name)) return name;
    const count = name === "bow" ? 5 : 3;
    const index =
      ((variants.get(name) ?? -1) + 1 + Math.floor(random() * (count - 1))) %
      count;
    variants.set(name, index);
    return name + index;
  }
  function play(kind, event = {}, listener, now = ctx.currentTime) {
    if (!volume() || hidden || ctx.state === "closed" || kind === "damage")
      return;
    if (!buffer) {
      fallback?.(
        kind === "warning"
          ? "phase"
          : kind === "reward" || kind === "boon"
            ? "gold"
            : kind,
      );
      return;
    }
    const local = listener != null && event.source === "p" + listener.id;
    const special = featured.has(kind);
    const { pan, gain } = spatialMix(event, listener);
    const own = local || kind === "click";
    const level = own
      ? 1
      : special
        ? 0.74 + 0.26 * gain
        : (event.hero != null ? 0.63 : 0.49) * gain;
    const stereo = own ? 0 : pan;
    // Reserve eight voices for the local player, warnings and loot.
    for (const [src, end] of active) if (end <= now) active.delete(src);
    const cap = special ? 24 : own ? 20 : 16;
    function layer(name, gain, rate = 1, delay = 0, position = stereo) {
      if (active.size >= cap) return;
      const [start, duration] = clips[take(name)];
      const at = now + delay,
        end = at + duration / rate;
      const src = ctx.createBufferSource(),
        amp = ctx.createGain(),
        panner = ctx.createStereoPanner();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      panner.pan.value = position;
      const attenuation =
        !special && now < quietUntil ? (own ? 0.65 : 0.34) : 1;
      amp.gain.value = gain * level * attenuation;
      if (name === "bow") {
        // Soften the rapid high-frequency transients over a long wave.
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 3400 + random() * 600;
        src.connect(filter).connect(amp);
      } else src.connect(amp);
      amp.connect(panner).connect(effects);
      active.set(src, end);
      src.onended = () => active.delete(src);
      src.start(at, start);
      src.stop(end);
    }
    const preset = voices[kind];
    if (!preset && kind !== "reward" && kind !== "ultimate") return;
    const group =
      (own ? "self" : special ? "alert" : "world") +
      (special ? kind : preset[0]);
    const gap = preset?.[2] ?? 0.28;
    if (now - (last.get(group) ?? -Infinity) < gap || active.size >= cap)
      return;
    last.set(group, now);
    if (special)
      quietUntil = Math.max(
        quietUntil,
        now +
          (kind === "ultimate"
            ? 0.46
            : kind === "arrival" || kind === "phase"
              ? 1.28
              : 0.8),
      );
    if (kind === "victory") {
      layer("horn", 0.38, 1.12);
      for (const [i, rate] of [0.75, 1, 1.25, 1.5, 2].entries())
        layer("bell", 0.23, rate, 1 + i * 0.135, i % 2 ? 0.22 : -0.22);
      layer("shimmer", 0.38, 1.24, 1.6);
    } else if (kind === "reward") {
      const tier = Math.max(0, Math.min(4, event.rarity ?? 0));
      layer("coin", 0.62, 1);
      for (let i = 0; i < tier; i++)
        layer(
          "bell",
          0.29,
          [0.5, 0.75, 1, 1.5][i],
          0.08 + i * 0.107,
          i % 2 ? 0.23 : -0.23,
        );
      if (tier === 4) layer("shimmer", 0.55, 1, 0.19);
      if (event.boss) {
        layer("bell", 0.24, 1, 0.55, -0.12);
        layer("bell", 0.28, 2, 0.69, 0.12);
      }
    } else if (kind === "ultimate") {
      switch (event.hero) {
        case 0:
          layer("volley", 0.39, 0.95, 0, stereo * 0.6 - 0.2);
          layer("volley", 0.26, 1.04, 0.095, stereo * 0.6 + 0.2);
          break;
        case 1:
          layer("blade", 0.68, 0.72);
          layer("burst", 0.83, 0.76, 0.11);
          break;
        case 2:
          layer("arc", 0.74, 0.73);
          layer("burst", 0.8, 0.98, 0.17);
          break;
        case 4:
          layer("frost", 0.52, 0.65);
          for (let i = 0; i < 3; i++)
            layer("shimmer", 0.31, 0.68 + i * 0.16, 0.085 * i);
          break;
        case 5:
          layer("arc", 0.6, 1.5);
          layer("burst", 0.76, 0.86, 0.085);
          break;
        default:
          layer("frost", 0.68, 0.81);
          layer("shimmer", 0.49, 1.14, 0.045);
      }
    } else {
      const [name, strength, , rate = 1] = preset;
      if (kind === "arrival")
        layer(
          "horn",
          0.32,
          [0.92, 0.72, 1.2, 0.84, 1.32, 0.67, 1.14, 0.78][mapId] || 1,
          0.08,
        );
      if (kind === "cart" || kind === "impact")
        layer("blade", 0.22, 0.68, 0.06);
      if (kind === "steam") layer("burst", 0.28, 1.32, 0.05);
      layer(
        name,
        strength,
        rate *
          (special
            ? 1
            : name === "bow"
              ? 0.97 + random() * 0.06
              : 0.92 + random() * 0.16),
      );
    }
  }
  return {
    play,
    landscape,
    ready,
    soundscape,
    refresh,
    visibility,
    clear,
    stats: () => ({ voices: active.size, map: mapId, loop: !!loop }),
  };
}
