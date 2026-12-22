// These one-shots share combat's mute, limiter and visibility controls.
// Schedule from simulation ticks so a paused warning cannot run into its impact.
export function boardAudio(ctx, out) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 119;
  for (let i = 0; i < data.length; i++)
    data[i] = (2 * (seed = (seed * 16807) % 2147483647)) / 2147483647 - 1;
  return (kind, at = ctx.currentTime) => {
    function hit(
      delay,
      duration,
      from,
      to,
      volume,
      attack = 0.004,
      type = "sine",
    ) {
      const t = at + delay,
        amp = ctx.createGain();
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(volume, t + attack);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      amp.connect(out);
      const source =
        type === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
      let pitch;
      if (type === "noise") {
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 0.75;
        source.connect(filter).connect(amp);
        pitch = filter.frequency;
      } else {
        source.type = type;
        source.connect(amp);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(from, t);
      pitch.exponentialRampToValueAtTime(to, t + duration);
      source.start(t);
      source.stop(t + duration);
    }
    const rush = (delay, duration, from, to, volume, attack) =>
      hit(delay, duration, from, to, volume, attack, "noise");
    if (kind === "burrow") {
      // A pair of muffled knocks felt beneath the surface.
      for (const t of [0, 0.31]) {
        hit(t, 0.73, 84, 31, 0.46, 0.035);
        rush(t, 0.64, 310, 77, 0.56, 0.025);
      }
    } else if (kind === "uproot" || kind === "sandburst") {
      const wood = kind === "uproot";
      // A short split leads the mass of the impact. The octave above
      // the sub still speaks on small laptop speakers.
      rush(0, 0.23, 5200, 560, 0.98);
      hit(0, 0.22, 345, 79, 0.52, 0.002, "triangle");
      hit(0.025, 1.32, 156, 39, 0.82);
      hit(0.06, 1.73, 82, 33, 0.71);
      rush(0.028, 1.54, 840, 96, 1.35, 0.055);
      rush(0.11, 1.63, wood ? 4200 : 2150, 450, 0.78, 0.23);
      if (wood) {
        for (let i = 0; i < 6; i++)
          hit(
            0.03 * i,
            0.43,
            140 + i * 48,
            60 + i * 12,
            0.16,
            0.007,
            "triangle",
          );
      } else {
        for (const f of [426, 647, 864]) hit(0.075, 1.33, f, f * 0.82, 0.083);
      }
    } else if (kind === "rubble") {
      for (let i = 0; i < 8; i++) {
        const t = 0.072 * i;
        hit(
          t,
          0.26,
          216 + 37 * i,
          80,
          0.19 / (1 + i * 0.25),
          0.002,
          "triangle",
        );
        rush(t, 0.18, 900 + 200 * i, 250, 0.45 / (1 + i * 0.22));
      }
    } else if (kind === "spark" || kind === "fire" || kind === "rustle") {
      const fire = kind === "fire";
      rush(0, fire ? 2.85 : 0.89, 820, 3600, 0.37, 0.25);
      for (let i = 0; i < (fire ? 24 : 5); i++) {
        rush(i * 0.11, 0.08, 1700 + (i % 4) * 450, 260, 0.23, 0.004);
      }
      if (kind === "spark") hit(0, 0.11, 2200, 320, 0.16);
    } else if (kind === "glass") {
      rush(0, 0.59, 5500, 1900, 0.44, 0.01);
      for (let i = 0; i < 22; i++) {
        const f = 1230 + ((i * 971) % 2431);
        hit(i * 0.035, 0.36, f, f * 0.87, 0.045);
      }
    } else if (kind === "gear") {
      for (let i = 0; i < 16; i++) {
        hit(i * 0.12, 0.29, 211 + (i % 2) * 180, 48, 0.23, 0.004, "triangle");
        rush(i * 0.12, 0.18, 2400, 840, 0.43, 0.01);
      }
    } else if (kind === "whistle") {
      for (const f of [345, 431, 523]) {
        hit(0, 1.95, f, f * 0.83, 0.107, 0.4, "triangle");
      }
      rush(0.09, 1.95, 680, 1730, 0.24, 0.3);
    } else if (kind === "groan") {
      for (const [t, f] of [
        [0, 87],
        [0.26, 127],
        [0.49, 96],
        [1.18, 113],
        [1.52, 79],
        [1.78, 137],
      ]) {
        hit(t, 0.46, f, f * 1.6, 0.19, 0.09, "triangle");
        rush(t, 0.41, f * 3, f * 1.8, 0.54, 0.075);
      }
      hit(0, 2.49, 41, 70, 0.2, 1.87);
      rush(0.36, 2.24, 145, 680, 0.47, 1.83);
    } else if (kind === "crack") {
      rush(0, 0.2, 4350, 420, 0.66);
      hit(0.008, 0.36, 282, 88, 0.38, 0.002, "triangle");
      hit(0.047, 0.41, 96, 43, 0.39);
    } else if (kind === "breach" || kind === "bridge") {
      const wall = kind === "breach";
      hit(0, 1.98, wall ? 113 : 148, 34, 0.93);
      hit(0.015, 0.95, 217, 51, 0.53, 0.003, "triangle");
      rush(0, 0.74, 3200, 143, 0.9);
      rush(0.023, 2.92, wall ? 480 : 860, 74, 1.35, 0.11);
      rush(0.06, 2.89, 3800, 660, 0.7, 0.36);
      for (let i = 0; i < 11; i++) {
        const t = i * 0.058 + 0.024 * (i % 3);
        const f = 177 + ((i * 191) % 380);
        hit(t, 0.32, f, f * 0.45, 0.26 / (1 + i * 0.18), 0.001, "triangle");
        rush(t, 0.27, f * 7, 350, 0.49 / (1 + i * 0.15));
      }
    } else if (kind === "wash") {
      rush(0, 2.87, 620, 105, 0.71, 0.19);
      rush(0.09, 2.9, 2600, 870, 0.32, 0.33);
      for (let i = 0; i < 13; i++)
        hit(0.1 + i * 0.125, 0.17, 180 + i * 19, 420 + i * 29, 0.07, 0.017);
    } else if (kind === "toll") {
      for (const [ratio, gain] of [
        [1, 0.31],
        [2.01, 0.19],
        [2.68, 0.13],
        [4.07, 0.07],
        [5.46, 0.034],
      ]) {
        hit(0, 3.65, 196 * ratio, 195 * ratio, gain);
        hit(0.016, 2.94, 197 * ratio, 196 * ratio, gain * 0.43);
      }
      hit(0, 0.86, 105, 52, 0.4);
    } else if (kind === "strain") {
      for (let i = 0; i < 8; i++)
        hit(
          i * 0.169,
          0.22,
          135 + 14 * i,
          182 + 25 * i,
          0.105,
          0.021,
          "triangle",
        );
      rush(0, 1.55, 240, 570, 0.35, 1.25);
    } else if (kind === "snap") {
      rush(0, 0.33, 4200, 190, 0.74);
      hit(0.02, 0.38, 260, 65, 0.48, 0.002, "triangle");
      rush(0.15, 1.7, 510, 1390, 0.32, 0.54);
    } else if (kind === "surge" || kind === "pressure") {
      rush(0, 2.95, 140, kind === "pressure" ? 480 : 1650, 0.82, 2.65);
      hit(0, 2.92, 43, 76, 0.19, 2.58);
    } else if (kind === "quench") {
      rush(0, 2.2, 1400, 5900, 0.32, 1.29);
      for (let i = 0; i < 9; i++)
        hit(i * 0.17, 0.74, 520 + i * 99, 530 + i * 99, 0.071);
    } else {
      const burst = kind === "burst",
        wood = kind === "ground";
      hit(0, 1.47, burst ? 152 : 123, 36, 0.77);
      hit(0.047, 0.7, 194, 58, 0.33, 0.01, "triangle");
      rush(0, burst ? 2.75 : 1.95, burst ? 540 : 1150, 98, 1.12);
      rush(0.08, 1.81, 3400, 580, 0.59, 0.13);
      if (wood || burst)
        for (let i = 0; i < 10; i++) {
          const t = i * 0.064 + (i % 3) * 0.051;
          hit(
            t,
            0.29,
            225 + i * 53,
            95 + i * 17,
            0.23 / (1 + i * 0.3),
            0.003,
            "triangle",
          );
          rush(t, 0.23, 3100, 400, 0.46 / (1 + i * 0.24));
        }
    }
  };
}
