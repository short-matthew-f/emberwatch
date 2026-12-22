// Short synthesized voices. Each family has its own retrigger limit so a
// crowded lane cannot drown out a boss or a hero casting a skill.
export function synthFallback(ctx, destination) {
  const last = new Map();
  const noise = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.46),
    ctx.sampleRate,
  );
  const data = noise.getChannelData(0);
  let seed = 819;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = seed / 1073741824 - 1;
  }
  function voice(start, from, to, length, level, type = "sine") {
    const amp = ctx.createGain(),
      t = ctx.currentTime + start;
    const noisy = type === "noise";
    const v = noisy ? ctx.createBufferSource() : ctx.createOscillator();
    let tone = v;
    if (noisy) {
      v.buffer = noise;
      tone = ctx.createBiquadFilter();
      tone.type = "bandpass";
      tone.Q.value = 1.3;
      v.connect(tone);
    } else v.type = type;
    tone.frequency.setValueAtTime(from, t);
    tone.frequency.exponentialRampToValueAtTime(to, t + length);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    tone.connect(amp).connect(destination);
    v.start(t);
    v.stop(t + length + 0.005);
  }
  return function play(kind) {
    if (ctx.state === "closed") return;
    function ready(group, gap) {
      if (ctx.currentTime - (last.get(group) ?? -Infinity) < gap) return false;
      last.set(group, ctx.currentTime);
      return true;
    }
    switch (kind) {
      case "hammer":
      case "brace":
      case "ram":
        if (!ready(kind, 0.18)) break;
        voice(0, 196, kind === "hammer" ? 53 : 84, 0.38, 0.44);
        voice(0.005, 1460, 210, 0.19, 0.28, "noise");
        voice(0.01, 346, 148, 0.16, 0.17, "triangle");
        break;
      case "hoof":
      case "gallop":
        if (ready("hoof", 0.12)) voice(0, 205, 93, 0.13, 0.18);
        break;
      case "arrival":
      case "phase":
        if (!ready("boss", 0.65)) break;
        voice(0, 160, 35, 0.82, 0.32);
        for (const hz of [73.42, 110, 146.83])
          voice(0.05, hz * 0.92, hz, 1.35, 0.09, "triangle");
        voice(0, 1100, 85, 0.45, 0.26, "noise");
        break;
      case "ultimate":
        if (!ready("cast", 0.2)) break;
        voice(0, 260, 42, 0.57, 0.24);
        [440, 659, 880].forEach((n, i) =>
          voice(i * 0.055, n / 2, n, 0.37, 0.08),
        );
        break;
      case "critical":
      case "gold":
        if (!ready(kind, 0.11)) break;
        voice(0, 1318, 1260, 0.11, 0.086);
        voice(0.04, kind === "gold" ? 1760 : 1976, 1650, 0.18, 0.052);
        break;
      case "lightning":
      case "beam":
      case "rift":
        if (!ready("arc", 0.105)) break;
        voice(0, 5700, 550, 0.13, 0.2, "noise");
        voice(0.012, 980, 112, 0.17, 0.063, "triangle");
        break;
      case "bell":
        if (!ready("bell", 0.38)) break;
        voice(0, 392, 389, 0.46, 0.084);
        voice(0.009, 1049, 1043, 0.28, 0.035);
        break;
      case "spirit":
      case "heal":
      case "ice":
        if (!ready("chime", 0.155)) break;
        voice(0, 523, 659, 0.27, 0.083);
        voice(0.035, 988, 1175, 0.24, 0.049);
        break;
      case "impact":
      case "blast":
      case "meteor":
      case "sweep":
      case "lob":
        if (!ready("impact", 0.13)) break;
        voice(0, kind === "sweep" ? 225 : 132, 45, 0.29, 0.2);
        voice(0, 1850, 170, 0.25, 0.21, "noise");
        break;
      case "arrow":
      case "pierce":
      case "volley":
      case "bolt":
      case "hostile":
        if (!ready("shot", 0.14)) break;
        voice(0, 1650, 570, 0.16, 0.085, "noise");
        voice(0, kind === "arrow" ? 210 : 160, 133, 0.072, 0.043);
        break;
      case "vanish":
      case "hurt":
      case "spikes":
      case "rotor":
        if (!ready("hit", 0.12)) break;
        voice(0, 165, 79, 0.12, 0.1, "triangle");
        break;
      case "fire":
      case "dash":
      case "pulse":
      case "roots":
      case "decoy":
        if (ready("whoosh", 0.14)) voice(0, 480, 1600, 0.16, 0.13, "noise");
    }
  };
}
