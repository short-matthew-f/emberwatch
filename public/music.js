// Files stay in this tab. A phase override takes priority over an all-game
// track, then falls back to the generated score.
export const moods = ["All phases", "Build", "Battle", "Boss", "Victory"];
export function mood(s) {
  if (s?.phase === "Victory") return 4;
  if (s?.phase !== "Battle") return 1;
  return s.enemies.some((e) => e.type === 3) ? 3 : 2;
}
export function musicDeck(report) {
  const tracks = new Map();
  let selected = 1,
    active,
    paused = false,
    muted = false,
    volume = Number(localStorage.musicGain ?? 0.23);
  function forget(id) {
    const old = tracks.get(id);
    if (!old) return;
    tracks.delete(id);
    old.audio.pause();
    URL.revokeObjectURL(old.audio.src);
    old.audio.removeAttribute("src");
    if (active === old) active = null;
  }
  function switchTo(id) {
    selected = id;
    const next = tracks.get(id) ?? tracks.get(0);
    if (next === active) return;
    active = next;
    if (!active || paused) return;
    const target = active;
    if (id === 4) target.audio.currentTime = 0;
    target.audio.play().catch(() => {
      if (target !== active || paused) return;
      forget(target.id);
      report("Track unavailable. Using the fallback score.");
      switchTo(selected);
    });
  }
  setInterval(() => {
    for (const t of tracks.values()) {
      const gain = t === active && !paused ? volume : 0;
      t.audio.volume = Math.max(
        0,
        Math.min(
          1,
          t.audio.volume +
            Math.max(-0.05, Math.min(0.05, gain - t.audio.volume)),
        ),
      );
      if ((t !== active || paused) && !t.audio.volume && !t.audio.paused)
        t.audio.pause();
    }
  }, 70);
  return {
    switchTo,
    name: (id) => tracks.get(id)?.name,
    get custom() {
      return !!active || paused;
    },
    get size() {
      return tracks.size;
    },
    get paused() {
      return paused;
    },
    get volume() {
      return volume;
    },
    set volume(v) {
      volume = v;
    },
    get muted() {
      return muted;
    },
    set muted(v) {
      muted = v;
      for (const t of tracks.values()) t.audio.muted = v;
    },
    toggle() {
      paused = !paused;
      active = null;
      switchTo(selected);
    },
    add(id, file) {
      forget(id);
      const audio = new Audio();
      audio.loop = true;
      audio.volume = 0;
      audio.muted = muted;
      audio.src = URL.createObjectURL(file);
      tracks.set(id, { audio, name: file.name, id });
      if (paused) {
        paused = false;
        active = null;
      }
      switchTo(selected);
    },
    remove(id) {
      forget(id);
      if (!tracks.size) paused = false;
      switchTo(selected);
    },
  };
}
