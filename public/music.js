export const moods = ["All phases", "Build", "Battle", "Boss", "Victory"];
const playlists = [
  [],
  ["Lullaby", "Calm"],
  ["Circus", "Bluegrass", "Retro", "Fugue"],
  ["Big"],
  ["Duet"],
];
export const songs = playlists.flat();
export function mood(s) {
  if (s?.phase === "Victory") return 4;
  if (s?.phase !== "Battle") return 1;
  return s.enemies.some((e) => e.type === 3) ? 3 : 2;
}

export function musicDeck(report, changed = () => {}) {
  // Numeric keys are tab-local uploads. Songs share one player across phases.
  const tracks = new Map();
  const choices = moods.map((_, id) => {
    const choice = localStorage["emberMusic" + id];
    return songs.includes(choice) || choice === "original" ? choice : "";
  });
  const unavailable = new Set();
  const offsets = moods.map(() => 0);
  let selected = 1,
    map,
    active,
    paused = false,
    muted = false,
    volume = Number(localStorage.musicGain ?? 0.23);

  function player(key, file) {
    const audio = new Audio();
    audio.volume = 0;
    audio.muted = muted;
    audio.src = file
      ? URL.createObjectURL(file)
      : "metal-" + key.toLowerCase() + ".mp3";
    const track = { audio, name: file ? file.name : "Metal " + key };
    tracks.set(key, track);
    audio.onended = () => {
      if (track !== active || paused) return;
      offsets[selected]++;
      update();
    };
    return track;
  }
  function forget(id) {
    const old = tracks.get(id);
    if (!old) return;
    tracks.delete(id);
    old.audio.pause();
    URL.revokeObjectURL(old.audio.src);
    old.audio.removeAttribute("src");
    if (active === old) active = null;
  }
  function choice(id) {
    return tracks.has(id) ? id : choices[id];
  }
  function update() {
    const override = choice(selected) || choice(0);
    const list = playlists[selected];
    const key =
      override !== ""
        ? override
        : map == null
          ? null
          : list[(map + offsets[selected]) % list.length];
    const next =
      paused || key == null || key === "original" || unavailable.has(key)
        ? null
        : (tracks.get(key) ?? player(key));
    if (next) next.audio.loop = override !== "" || list.length === 1;
    if (next === active) return;
    active = next;
    changed();
    if (!next) return;
    if (selected === 4) next.audio.currentTime = 0;
    next.audio.play().catch((error) => {
      if (next !== active || paused || error.name === "AbortError") return;
      if (error.name === "NotAllowedError") {
        document.addEventListener(
          "click",
          () => {
            if (next === active && !paused) {
              active = null;
              update();
            }
          },
          { once: true },
        );
        return;
      }
      if (typeof key === "number") forget(key);
      else unavailable.add(key);
      report("Track unavailable. Using the fallback score.");
      update();
    });
  }
  setInterval(() => {
    for (const t of tracks.values()) {
      const gain = t === active && !paused ? volume : 0;
      if (t.audio.volume !== gain)
        t.audio.volume += Math.max(
          -0.05,
          Math.min(0.05, gain - t.audio.volume),
        );
      if ((t !== active || paused) && !t.audio.volume && !t.audio.paused)
        t.audio.pause();
    }
  }, 70);
  return {
    switchTo(id, mapId) {
      if (id === selected && mapId === map) return;
      if (mapId !== map) offsets.fill(0);
      selected = id;
      map = mapId;
      update();
    },
    choice,
    fileName: (id) => tracks.get(id)?.name,
    get playing() {
      return active?.name;
    },
    get custom() {
      return !!active || paused;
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
      update();
    },
    add(id, file) {
      forget(id);
      player(id, file);
      paused = false;
      update();
    },
    choose(id, song) {
      forget(id);
      choices[id] = song;
      localStorage["emberMusic" + id] = song;
      unavailable.delete(song);
      paused = false;
      update();
    },
    remove(id) {
      forget(id);
      update();
    },
  };
}
