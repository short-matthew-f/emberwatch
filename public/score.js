// A little original score. Keep a look-ahead queue so the beat is independent of drawing.
export function soundtrack(context, mode, volume) {
  const chords = [
    [50, 57, 62, 65, 69],
    [46, 53, 58, 62, 65],
    [48, 55, 60, 64, 67],
    [45, 52, 57, 60, 64],
  ];
  const sequence = [0, 1, 2, 3, 0, 2, 1, 3];
  const melody = [2, 4, 3, 1, 2, 1, 3, 4, 3, 1, 2, 1, 4, 3, 2, 1];
  let beat = 0,
    next = 0;
  function note(n, t, d, v, type = "sine", drum = false) {
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(440 * 2 ** ((n - 69) / 12), t);
    if (drum) osc.frequency.exponentialRampToValueAtTime(35, t + 0.11);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, v * volume()),
      t + 0.018,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t + d + 0.01);
  }
  setInterval(() => {
    if (context.state !== "running" || document.hidden || !volume()) return;
    const now = context.currentTime,
      layer = mode();
    if (next < now) next = now + 0.015;
    while (next < now + 0.16) {
      const bar = Math.floor(beat / 8) % 8,
        step = beat % 8,
        chord = chords[sequence[bar]];
      const d = [0.36, 0.262, 0.205][layer];
      if (!step) {
        note(chord[0] - 12, next, 8 * d, 0.22);
        note(chord[2], next, 6 * d, 0.058, "triangle");
      }
      if (step % 2 === 0 || layer > 0)
        note(
          chord[melody[(beat + bar) % 16]] + 12,
          next,
          2.8 * d,
          0.073,
          "triangle",
        );
      if (layer && [0, 3, 4, 7].includes(step))
        note(53, next, 0.31, 0.19, "sine", true);
      if (layer === 2) note(chord[step % 2] - 12, next, 0.22, 0.12, "triangle");
      next += d;
      beat++;
    }
  }, 65);
}
