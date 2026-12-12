// Map IDs are stable across saves and network sessions. Campaign order is independent.
export const chapters = [0, 1, 2, 3, 4, 6, 7, 5];

// One bit per victory difficulty, indexed by the original map ID.
// Ignore gaps and unknown flags in local saves and host-supplied room history.
export function campaignRecord(saved) {
  const record = chapters.map(() => 0);
  if (Array.isArray(saved))
    for (const id of chapters) {
      const mask = saved[id];
      if (!Number.isInteger(mask) || mask < 1 || mask > 7 || !(mask & 1)) break;
      record[id] = mask;
    }
  return record;
}
export const nextChapter = (record) => chapters.find((id) => !record[id]);
export function canStart(record, id, mode) {
  const index = chapters.indexOf(id);
  if (index < 0 || !Number.isInteger(mode) || mode < 0 || mode > 3)
    return false;
  if (record === null) return true;
  return (
    (index === 0 || !!record[chapters[index - 1]]) &&
    (mode === 0 || !!record[id])
  );
}
export function recordVictory(record, id, mode) {
  if (!record || mode === 3 || !canStart(record, id, mode)) return false;
  record[id] |= 1 << mode;
  return true;
}

// The room needs only the number of completed Adventure chapters per hero.
// Keep the recommendation within the room's own unlocks after host migration.
export const chapterCount = (record) => record.filter(Boolean).length;
export function partyChapter(s) {
  if (!s.campaign || !s.players.length) return undefined;
  return chapters[
    Math.min(chapterCount(s.campaign), ...s.players.map((p) => p.cleared))
  ];
}
export function needsChapter(p, map, mode) {
  return p.cleared < chapters.indexOf(map) + (mode === 0 ? 0 : 1);
}
