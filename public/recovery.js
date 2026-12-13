import { forms } from "./arts.js";
import { act, capacity, fresh, join } from "./game.js";
import { heroes, kit, maps } from "./campaign.js";
import { canStart } from "./progression.js";

// Only keep a build phase. Battle entities, rewards and credentials never
// enter the solo save. Reconstruct stats from the hero's current equipment.
export function checkpoint(s) {
  if (s.night || s.phase !== "Build" || s.players.length !== 1) return null;
  const { map, mode, wave, hp, ward, gold, kills } = s;
  const { hero, x, z, damage, shots } = s.players[0];
  return JSON.stringify({
    version: 1,
    roll: s.roll,
    campaign: !!s.campaign,
    map,
    mode,
    wave,
    hp,
    ward,
    gold,
    kills,
    hero,
    x,
    z,
    damage,
    shots,
    builds: s.builds.map(
      ({
        type,
        x,
        z,
        heading,
        level,
        branch,
        priority,
        hp,
        kills,
        damage,
        cd,
        delay,
      }) => ({
        type,
        x,
        z,
        heading,
        level,
        branch,
        priority,
        hp,
        kills,
        damage,
        cd,
        delay,
      }),
    ),
  });
}

function integer(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw Error("Invalid checkpoint");
  return value;
}
function coordinate(value, limit) {
  if (!Number.isFinite(value) || Math.abs(value) > limit)
    throw Error("Invalid position");
  return value;
}
export function restoreCheckpoint(text, progress, saves) {
  try {
    if (!text || text.length > 32768) return null;
    const data = JSON.parse(text);
    const { map, mode, campaign, builds, hero } = data;
    const record = campaign ? progress : null;
    if (
      data.version !== 1 ||
      typeof campaign !== "boolean" ||
      !canStart(record, map, mode) ||
      !Array.isArray(builds) ||
      builds.length > capacity
    )
      return null;
    integer(hero, 0, heroes.length - 1);
    const s = fresh(map, mode, record, integer(data.roll ?? 0, 0, 8));
    join(s, 1, heroes[hero].name, kit(hero, saves[hero]));
    const p = s.players[0];
    // Pre-v3 checkpoints may have up to 18 existing defenses. Rebuild
    // those under the old cap, then enforce the new cap on future placements.
    const campaignRecord = s.campaign;
    s.campaign = null;
    // Replay placement and upgrades using the game's validation and costs.
    // Restore the actual purse afterwards, including sales and repairs.
    for (const b of builds) {
      s.gold = 10000;
      p.mana = 100;
      if (
        act(s, p, {
          op: "place",
          type: b.type,
          x: b.x,
          z: b.z,
          heading: coordinate(b.heading, 1e7),
        })
      )
        return null;
      const tower = s.builds.at(-1);
      const level = integer(b.level, 1, 5);
      integer(
        b.branch,
        level >= 3 ? 1 : 0,
        level >= 3 ? (forms[b.type] ? 3 : 2) : 0,
      );
      while (tower.level < level) {
        if (act(s, p, { op: "upgrade", id: tower.id, branch: b.branch }))
          return null;
      }
      if (
        b.priority &&
        act(s, p, { op: "priority", id: tower.id, mode: b.priority })
      )
        return null;
      tower.hp = integer(b.hp, 1, tower.max);
      tower.damage = integer(b.damage);
      tower.kills = integer(b.kills);
      tower.cd = Math.max(0, coordinate(b.cd, 1e7));
      tower.delay = Math.max(0, coordinate(b.delay, 2));
    }
    s.campaign = campaignRecord;
    s.fx = [];
    s.wave = integer(data.wave, 1, mode === 3 ? Number.MAX_SAFE_INTEGER : 6);
    s.gold = integer(data.gold);
    s.hp = integer(data.hp, 1, 1000);
    s.ward = integer(data.ward, 1, 850);
    s.kills = integer(data.kills);
    p.kills = s.kills;
    p.damage = integer(data.damage);
    p.shots = integer(data.shots);
    p.mana = 100;
    p.x = coordinate(data.x, maps[map].halfX);
    p.z = coordinate(data.z, maps[map].halfZ);
    return s;
  } catch {
    return null;
  }
}

// Don't let another tab overwrite a newer run or restore an obsolete reward.
export function soloSlot(storage) {
  const key = "emberSoloRun";
  let current;
  return {
    read() {
      current = storage.getItem(key);
      return current;
    },
    write(value) {
      if (storage.getItem(key) !== current) return false;
      if (value !== current) {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
        current = value;
      }
      return true;
    },
  };
}

// A room seat belongs to this tab. A fresh invitation or a new tab must
// never take over an existing player's socket.
export function recallRoom(text, navigation, invite) {
  if (navigation !== "reload") return null;
  try {
    const data = JSON.parse(text);
    if (
      typeof data.code !== "string" ||
      !/^[A-Z0-9]{5}$/.test(data.code) ||
      typeof data.token !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        data.token,
      ) ||
      (invite && invite !== data.code)
    )
      return null;
    return data;
  } catch {
    return null;
  }
}
