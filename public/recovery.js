import { standardWaves } from "./waves.js";
import { armedSwitch } from "./diversions.js";
import { bridgeHeight, keepOffRamps } from "./elevation.js";
import { forms } from "./arts.js";
import { constrain } from "./terrain.js";
import { act, capacity, fresh, join, spot, towers } from "./game.js";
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
    landscape: 8,
    roster: 2,
    ...(s.works ? { works: s.works } : {}),
    ...(s.diversion?.auto ? { autoDivert: true } : {}),
    spire: s.spire,
    roll: s.roll,
    campaign: !!s.campaign,
    map,
    mode,
    wave,
    hp,
    ward,
    gold,
    kills,
    defenseDamage: s.defenseDamage,
    heroDamage: s.heroDamage,
    lastWave: s.lastWave,
    hero,
    ...(s.players[0].deck ? { deck: true } : {}),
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
        rally,
        spent,
        level,
        branch,
        element,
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
        ...(rally ? { rally } : {}),
        spent,
        level,
        branch,
        ...(element ? { element } : {}),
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
// Reserve still-valid sites before moving any stranded legacy structures.
// Replaying the normal build actions below still validates type, costs and HP.
function migrateSites(s, builds, legacy) {
  const map = maps[s.map];
  const reserved = { ...s, builds: [] };
  for (const b of builds) {
    coordinate(b.x, legacy ? (map.jumps ? map.halfX - 2 : 17) : map.halfX - 2);
    coordinate(b.z, legacy ? (map.jumps ? map.halfZ - 3 : 10) : map.halfZ - 3);
    if (builds.some((c) => c !== b && Math.hypot(c.x - b.x, c.z - b.z) <= 1.75))
      throw Error("Overlapping towers");
    if (spot(s, b)) reserved.builds.push(b);
  }
  for (const b of builds)
    if (!reserved.builds.includes(b)) {
      let best = null,
        nearest = Infinity;
      for (let x = 2 - map.halfX; x <= map.halfX - 2; x += 0.5)
        for (let z = 3 - map.halfZ; z <= map.halfZ - 3; z += 0.5) {
          const d = (x - b.x) ** 2 + (z - b.z) ** 2;
          if (d < nearest && spot(reserved, { x, z })) {
            best = { x, z };
            nearest = d;
          }
        }
      if (!best) throw Error("No available ground");
      Object.assign(b, best);
      reserved.builds.push(b);
    }
}
// A tower may have been upgraded across multiple price changes. Accept only
// a chronological series of payments, preserving the actual sale value.
function priorInvestment(t, level, spent) {
  const base = t.basePrice;
  const current = [t.price, ...t.upgrades];
  const original = current.map((_, i) =>
    i ? Math.ceil(base * i * 0.8) : base,
  );
  // Checkpoints without a total predate staged pricing.
  if (spent === undefined)
    return original.slice(0, level).reduce((a, b) => a + b);
  const staged = (four, five) => [
    ...current.slice(0, 3),
    ...[four, five].map((f) => 5 * Math.round((base * f) / 5)),
  ];
  const eras = [original, staged(3.2, 4.8), staged(2.6, 3.8), current];
  // At most five purchases and four eras. A save may skip an era,
  // but an upgrade can never use a price older than the prior purchase.
  function matches(i, earliest, total) {
    if (i === level) return total === spent;
    for (let era = earliest; era < eras.length; era++)
      if (matches(i + 1, era, total + eras[era][i])) return true;
    return false;
  }
  if (matches(0, 0, 0)) return spent;
  throw Error("Invalid checkpoint investment");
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
    if (data.autoDivert === true && maps[map].diversion)
      s.diversion = armedSwitch(true);
    const p = s.players[0];
    s.works = 0;
    // Pre-v3 checkpoints may have up to 18 existing defenses. Rebuild
    // those under the old cap, then enforce the new cap on future placements.
    const campaignRecord = s.campaign;
    s.campaign = null;
    const legacy = data.landscape === undefined;
    const migrate =
      legacy ||
      (map === 5 && data.landscape <= 7) ||
      data.landscape === 1 ||
      data.landscape === 2 ||
      data.landscape === 3 ||
      (data.landscape === 4 && !!maps[map].diversion) ||
      (map === 0 && data.landscape <= 5) ||
      (maps[map].jumps && data.landscape <= 6);
    if (migrate) migrateSites(s, builds, legacy);
    // Replay placement and upgrades using the game's validation and costs.
    // Restore the actual purse afterwards, including sales and repairs.
    let refund = 0;
    for (const b of builds) {
      if (b.type === 3 && data.roster === undefined) {
        refund += priorInvestment(towers[3], integer(b.level, 1, 5), b.spent);
        continue;
      }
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
      if (
        b.rally &&
        act(s, p, { op: "rally", id: tower.id, x: b.rally.x, z: b.rally.z })
      )
        return null;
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
      if (tower.spent !== b.spent)
        tower.spent = priorInvestment(towers[b.type], level, b.spent);
      if (
        b.priority &&
        !(data.roster === undefined && [1, 20, 23].includes(b.type)) &&
        act(s, p, { op: "priority", id: tower.id, mode: b.priority })
      )
        return null;
      if (
        b.element &&
        act(s, p, { op: "infuse", id: tower.id, element: b.element, from: 0 })
      )
        return null;
      // Rebase old tower health on its previous maximum. Do not discard
      // a whole checkpoint when a full-health tower has become more fragile.
      const previousLife = { 5: 300, 6: 680, 7: 175, 8: 120, 21: 160 }[b.type];
      if ((legacy || data.landscape <= 7) && previousLife) {
        let max = previousLife;
        for (let n = 2; n <= level; n++)
          max = Math.round(
            max * (n === 3 && b.type === 6 && b.branch === 2 ? 2.4 : 1.45),
          );
        tower.hp = Math.max(
          1,
          Math.round((tower.max * integer(b.hp, 1, max)) / max),
        );
      } else tower.hp = integer(b.hp, 1, tower.max);
      tower.damage = integer(b.damage);
      tower.kills = integer(b.kills);
      tower.cd = Math.max(0, coordinate(b.cd, 1e7));
      tower.delay = Math.max(0, coordinate(b.delay, 2));
    }
    s.campaign = campaignRecord;
    s.fx = [];
    s.wave = integer(
      data.wave,
      1,
      mode === 3 ? Number.MAX_SAFE_INTEGER : standardWaves,
    );
    s.gold = integer(data.gold) + refund;
    s.hp = integer(data.hp, 1, 1000);
    s.ward = integer(data.ward, 1, 850);
    s.spire = legacy || data.landscape < 3 ? 850 : integer(data.spire, 1, 850);
    s.kills = integer(data.kills);
    s.defenseDamage = integer(data.defenseDamage ?? 0);
    s.heroDamage = integer(data.heroDamage ?? 0);
    if (data.lastWave) {
      const { wave, rush, lost, breaches, defense, hero } = data.lastWave;
      if (
        wave !== s.wave - 1 ||
        !Array.isArray(breaches) ||
        breaches.length !== 3
      )
        return null;
      s.lastWave = {
        wave,
        rush: integer(rush, -1, 1),
        lost: integer(lost),
        breaches: breaches.map((v) => integer(v, 0, 1850)),
        defense: integer(defense, 0, s.defenseDamage),
        hero: integer(hero, 0, s.heroDamage),
      };
      const { gateLoss, healed, repaired } = data.lastWave;
      if (gateLoss != null) {
        if (
          !Array.isArray(gateLoss) ||
          gateLoss.length !== maps[map].entrances.length
        )
          return null;
        s.lastWave.gateLoss = gateLoss.map((v) => integer(v, 0, 1850));
      }
      if (healed != null) s.lastWave.healed = integer(healed);
      if (repaired != null)
        s.lastWave.repaired = integer(repaired, 0, 35 * maps[map].sites.length);
    }
    p.kills = s.kills;
    p.damage = integer(data.damage);
    p.shots = integer(data.shots);
    p.mana = 100;
    p.x = coordinate(data.x, maps[map].halfX);
    p.z = coordinate(data.z, maps[map].halfZ);
    if (migrate) constrain(maps[map], p);
    if (data.deck === true) {
      if (!bridgeHeight(maps[map], p.x, p.z)) return null;
      p.deck = true;
    } else keepOffRamps(maps[map], p);
    if (
      data.works &&
      act(s, p, { op: "works", map, wave: s.wave, choice: data.works, from: 0 })
    )
      return null;
    return s;
  } catch {
    return null;
  }
}

// Don't let another tab overwrite a newer run or restore an obsolete reward.
export function soloSlot(storage, key = "emberSoloRun") {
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
