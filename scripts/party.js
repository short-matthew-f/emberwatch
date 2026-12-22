import { waveCount } from "../public/waves.js";
import { isBoon, FROST, SAFE_EYE } from "../public/encounters.js";
import {
  fresh,
  join,
  act,
  tick,
  distance,
  ward,
  priorities,
  objectiveFor,
} from "../public/game.js";
import { heroes, maps } from "../public/campaign.js";

// One entry per unordered party, including duplicate heroes.
export function* parties(n, min = 0) {
  if (!n) {
    yield [];
    return;
  }
  for (let i = min; i < heroes.length; i++)
    for (const more of parties(n - 1, i)) yield [i, ...more];
}
// Each site specifies x, z and the slot in the builder’s defense kit.
const keep = [
  [-2, 1, 0],
  [2, 1, 0],
  [0, 3, 2],
  [-4, 6, 0],
  [4, 6, 0],
  [-2, 4, 1],
  [2, 4, 1],
  [-5, 2, 2],
  [5, 2, 2],
];
const ash = [
  [-3, 1, 0],
  [1, 1, 0],
  [-2, 3, 2],
  [-10, 3, 0],
  [4, 5, 0],
  [-10, 7, 1],
  [2, 4, 1],
  [-14, 5, 2],
  [5, 2, 2],
];
const water = [
  [-2, 1, 0],
  [2, 1, 0],
  [0, 3, 2],
  [-13, 5, 0],
  [-14, 8, 0],
  [4, 7, 0],
  [2, 7, 1],
  [-5, 8, 2],
  [5, 8, 2],
];
const vale = [
  [-10, 5, 0],
  [3, 9, 0],
  [0, 11, 2],
  [-12, 8, 0],
  [6, 10, 0],
  [2, 13, 1],
  [6, 8, 1],
  [-1, 9, 2],
  [1, 9, 2],
];
const moon = [
  [-18, 7, 0],
  [14, -8, 0],
  [16, 3, 0],
  [-14, 1, 0],
  [-16, 8, 2],
  [20, -7, 0],
  [-18, 11, 1],
  [18, 11, 1],
  [-14, 11, 0],
  [14, 11, 0],
  [-16, 5, 0],
  [16, 5, 0],
];
// Build site index and new position, keyed by the wave about to start.
const moves = {
  0: {
    5: [
      [0, -3, 11],
      [1, 3, 11],
      [5, 0, 13],
    ],
    7: [
      [2, 0, 15],
      [3, -2, 8],
      [4, 2, 8],
    ],
    8: [
      [2, 0, 3],
      [3, -4, 6],
      [4, 4, 6],
    ],
  },
  6: {
    4: [
      [0, -10, 11],
      [1, 3, 17],
    ],
  },
  7: {
    4: [
      [0, -20, 13],
      [2, 23, 16],
      [3, -17, 12.5],
    ],
  },
};
function defendFront(s, p) {
  const m = maps[s.map];
  if (s.players.length >= 3) return [m.core, m.ward, m.spire, m.ward][p.slot];
  if (s.players.length === 2 && p.slot === 1) return m.ward;
  // Solo uses only local threats and the public jump action. Stay on the
  // current front until the other crystal is under more immediate pressure.
  const fronts = [m.ward, m.core, m.spire];
  const current = fronts.reduce((a, b) =>
    distance(p, a) < distance(p, b) ? a : b,
  );
  let best = current,
    score = 13;
  for (const e of s.enemies) {
    const target = objectiveFor(s, e);
    if (s.players.length === 2 && target === m.ward) continue;
    const d = distance(e, target) + (target === current ? 0 : 2);
    if (d < score) {
      best = target;
      score = d;
    }
  }
  if (current !== best && !p.warp)
    act(s, p, { op: "warp", side: fronts.indexOf(best) });
  return best;
}
function drive(s, p, input, slot, radius) {
  // Guard the approaches. Close the gap for melee, retreat from telegraphs.
  const anchor =
    s.map === 7
      ? defendFront(s, p)
      : s.map === 3 || s.map === 6
        ? (
            s.players.length > 1
              ? slot % 2
              : s.enemies.some((e) => distance(e, maps[s.map].ward) < 7)
          )
          ? maps[s.map].ward
          : maps[s.map].core
        : s.map === 5 &&
            slot % 2 === 0 &&
            (s.players.length > 1 ||
              s.enemies.some((e) => e.lane === 0 && distance(e, ward) < 8))
          ? ward
          : maps[s.map].core;
  let x = anchor.x + (slot % 2 === 0 ? -1 : 1) * 1.3,
    z = anchor.z - 2.2;
  const threat = s.marks.find((m) => {
    if (m.kind === 2 || m.kind >= 10 || isBoon(m.kind)) return false;
    const d = distance(m, p);
    return d < m.r + 0.6 && (m.kind !== FROST || d >= SAFE_EYE);
  });
  const rescue = s.marks.find((m) => isBoon(m.kind) || m.kind === FROST);
  if (rescue && (slot === 0 || distance(rescue, p) < 6)) {
    if (s.map === 6 && distance(rescue, p) > 6 && !p.warp)
      act(s, p, { op: "warp", side: rescue.x < 0 ? 0 : 1 });
    x = rescue.x;
    z = rescue.z;
  } else if (threat) {
    x = p.x + (p.x > threat.x ? 1 : -1) * 3;
    z = p.z - 1;
  } else {
    let closest = radius;
    for (const e of s.enemies) {
      const d = distance(e, anchor);
      if (d < closest) {
        closest = d;
        x = e.x;
        z = e.z;
      }
    }
    if (
      closest < radius &&
      distance({ x, z }, p) < heroes[p.hero].reach * 0.76
    ) {
      x = p.x;
      z = p.z;
    }
  }
  const d = Math.hypot(x - p.x, z - p.z);
  input.x = d > 0.8 ? (x - p.x) / d : 0;
  input.z = d > 0.8 ? (z - p.z) / d : 0;
}
// Use the same gear across classes. Nightmare models a party with a boss reward.
export function run(
  party,
  map,
  mode,
  seed,
  active,
  stats,
  newOpening,
  targetMode,
  origin,
  specs,
) {
  return simulate(party, map, mode, seed, {
    active,
    stats,
    newOpening,
    targetMode,
    origin,
    specs,
  });
}

export function simulate(
  party,
  map,
  mode,
  seed,
  {
    active = true,
    stats = Array(5).fill(mode === 2 ? 16 : 0),
    newOpening = false,
    targetMode = 0,
    origin = 0,
    specs = [],
    sites = Infinity,
    layout,
    crossfire = false,
    reposition = true,
    upgrades = true,
    prioritizeUpgrades = false,
    fight = true,
    guardRadius = 11,
    rush = false,
    intermittent = false,
    transform = false,
    branchPlan = 0,
    useArts = false,
    useDash = false,
    initial,
    onBuild,
    waveStats,
  } = {},
) {
  const original = Math.random;
  let rng = 1 + ((Math.imul(seed, 2654435761) >>> 0) % 2147483646);
  Math.random = () => (rng = (rng * 16807) % 2147483647) / 2147483647;
  try {
    const s = initial ?? fresh(map, mode);
    // Vary which class owns each build site and which crystal they guard.
    const team = party.slice();
    for (let n = team.length; n > 1; n--) {
      const j = Math.floor(Math.random() * n);
      [team[n - 1], team[j]] = [team[j], team[n - 1]];
    }
    const usual =
      map === 7
        ? moon
        : map === 6
          ? vale
          : map === 5
            ? ash
            : map === 3
              ? water
              : keep;
    // Let one hero spend the opening budget on their two new defenses.
    // Other players then alternate as usual once there is gold to build.
    const opening =
      map === 7
        ? [
            [18, 5, 4],
            [-16, 10, 3],
          ]
        : map === 6
          ? [
              [0, 8, 4],
              [0, 12, 3],
            ]
          : [
              [2, 3, 4],
              [0, 0, 3],
            ];
    const plan = (
      layout ?? (newOpening ? [...opening, ...usual] : usual)
    ).slice(0, sites);
    team.forEach((hero, i) =>
      join(s, i + 1, heroes[hero].name, {
        hero,
        spec: specs[i] ?? 0,
        level: specs.length ? 6 : 1,
        stats,
        relic: mode === 2,
        origin,
      }),
    );
    const inputs = Object.fromEntries(
      s.players.map((p) => [p.id, { fire: fight, auto: true }]),
    );
    let downs = 0,
      time = 0,
      lost = 0;
    const adapt =
      reposition &&
      !layout &&
      !newOpening &&
      (map === 0 || (s.campaign && !s.night && mode !== 3));
    for (let w = 1; w <= waveCount(s); w++) {
      onBuild?.(s);
      // Spend the same slots and use the real owner's free move command.
      const headingAt = (x, z) =>
        map !== 0
          ? Math.sign(x) * 1.2
          : z >= 11
            ? Math.sign(x) * 1.65
            : w === 7
              ? 0
              : Math.PI;
      for (const [j, x, z] of adapt ? (moves[map]?.[w] ?? []) : []) {
        if (!plan[j]) continue;
        const [ox, oz, slot] = plan[j];
        const b = s.builds.find((b) => b.x === ox && b.z === oz);
        if (b) {
          const owner = s.players.find((p) => p.id === b.owner);
          const error = act(s, owner, {
            op: "move",
            id: b.id,
            x,
            z,
            heading: headingAt(x, z),
          });
          if (error) throw Error(error);
        }
        plan[j] = [x, z, slot];
      }
      for (const [j, [x, z, slot]] of plan.entries()) {
        const p = s.players[newOpening && j < 2 ? 0 : j % team.length];
        // Aim ballistas into the canal or at the western bend on the Citadel.
        const heading =
          crossfire && x > 0
            ? Math.atan2(3 - x, 2 - z)
            : adapt && map === 0 && w >= 5
              ? headingAt(x, z)
              : map === 3 && (x < -8 || x > 0)
                ? x < -8
                  ? Math.atan2(-17 - x, 10 - z)
                  : Math.atan2(9 - x, 11 - z)
                : Math.atan2(
                    map === 7
                      ? Math.sign(x) * 16 - x
                      : map === 6
                        ? x * 0.65
                        : Math.sign(x) * Math.max(0, Math.abs(x) - 2),
                    -3,
                  );
        act(s, p, {
          op: "place",
          x,
          z,
          type: heroes[p.hero].kit[slot],
          heading,
        });
      }
      if (upgrades) {
        // With expensive upper levels, shore up damaged defenses first,
        // then invest in the busiest lanes. Keep build order for comparisons.
        const order = prioritizeUpgrades
          ? [...s.builds].sort(
              (a, b) => a.hp / a.max - b.hp / b.max || b.damage - a.damage,
            )
          : s.builds;
        for (const b of order) {
          const owner = s.players.find((p) => p.id === b.owner);
          // Keep the original six signature choices as a comparison group.
          const original = transform && heroes[owner.hero].kit[0] === b.type;
          act(s, owner, {
            op: "upgrade",
            id: b.id,
            branch: branchPlan || (original ? 3 : 1),
          });
        }
      }
      if (targetMode)
        for (const b of s.builds) {
          if (priorities(b.type).includes(targetMode))
            act(
              s,
              s.players.find((p) => p.id === b.owner),
              { op: "priority", id: b.id, mode: targetMode },
            );
        }
      if (rush && (s.wave === 2 || s.wave === 4))
        for (const p of s.players)
          act(s, p, { op: "rush", wave: s.wave, map: s.map, yes: true });
      for (const p of s.players) act(s, p, { op: "ready" });
      let firstSpawn;
      for (let i = 0; i < 4000 && s.phase === "Battle"; i++) {
        if (fight && i % 5 === 0)
          for (const p of s.players) {
            if (intermittent) {
              // Every three seconds, each player misses one second of input.
              const firing = (i + p.slot * 15) % 60 < 40;
              inputs[p.id].fire = firing;
              if (!firing) {
                inputs[p.id].x = inputs[p.id].z = 0;
                continue;
              }
            }
            if (active) drive(s, p, inputs[p.id], p.slot, guardRadius);
            if (
              useDash &&
              !p.dash &&
              s.enemies.some(
                (e) => e.hp > 0 && distance(e, p) < heroes[p.hero].reach,
              )
            )
              act(s, p, { op: "dash" });
            if (
              p.skill <= 0 &&
              i >= 30 + p.slot * 15 &&
              s.enemies.some((e) => distance(e, p) < (p.hero === 1 ? 5 : 9))
            )
              act(s, p, { op: "burst" });
            if (
              useArts &&
              p.art &&
              p.artTime <= 0 &&
              i % 20 === 0 &&
              s.enemies.some((e) => distance(e, p) < 8)
            )
              act(s, p, { op: "art" });
          }
        const count = s.builds.length;
        tick(s, inputs, 0.05);
        time++;
        if (s.enemies.length) firstSpawn ??= time;
        lost += count - s.builds.length;
        for (const p of s.players) if (p.dead === 6) downs++;
      }
      waveStats?.(s, w, (time - (firstSpawn ?? time)) / 20);
      if (s.phase === "Battle") throw Error("Stalled wave");
      if (s.phase !== "Build") break;
    }
    return {
      defenseDamage: s.defenseDamage,
      heroDamage: s.heroDamage,
      core: s.hp,
      ward: s.ward,
      spire: s.spire,
      team: party.join(""),
      map,
      mode,
      seed,
      active,
      win: +(s.phase === "Victory"),
      hp: Math.min(s.hp / 10, s.ward / 8.5),
      downs,
      lost,
      time: Math.round(time / 20),
      wave: s.wave,
    };
  } finally {
    Math.random = original;
  }
}
