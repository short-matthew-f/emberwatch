import { approachingFork } from "./diversions.js";
import { onShelf, heroMargin } from "./terrain.js";
import { upperRoad, bridgeHeight } from "./elevation.js";
import { CHARGER, HEXER } from "./threats.js";
import { bonuses } from "./sets.js";
import { maps } from "./campaign.js";
import { move, objectiveFor, canRetry } from "./game.js";
// Canonical snapshots are self-contained. Binary streams add delta compression.
export const STEP = 50;
const q = (n) => Math.round(n * 100);
const cd = (n) => Math.max(0, Math.ceil(n * 100));
export function pack(s, inputs) {
  return JSON.stringify(snapshot(s, inputs));
}
// The network keeps the previous rows for one tick. Never retain live arrays
// which can be modified by the simulation between snapshots.
export function snapshot(s, inputs) {
  // Put the mostly stationary defense rows first. Changing mob counts and HP
  // then leave this prefix aligned for the bytewise delta encoder.
  // A bounded, display-only summary between waves. The private claim and
  // reward message remain separate from this snapshot.
  const showFinds =
    s.phase !== "Battle" && !s.night && s.players.some((p) => p.find);
  // The first two fields are beacon timers. Only send the report
  // between waves. In battle the Rush flag locks in for the whole party.
  const mapStats = s.beacons.map(q);
  if (s.phase === "Battle") {
    if (s.rush) mapStats.push(0, 0, s.rush);
  } else {
    const votes = s.players.reduce(
      (mask, p) => (p.rushVote ? mask | (1 << p.slot) : mask),
      0,
    );
    if (s.defenseDamage || s.heroDamage || votes || s.lastWave)
      mapStats.push(s.defenseDamage, s.heroDamage);
    if (votes || s.lastWave) mapStats.push(votes);
    if (s.lastWave) {
      const { wave, rush, lost, breaches, defense, hero } = s.lastWave;
      const report = [wave, rush, lost, breaches, defense, hero];
      if (s.lastWave.healed || s.lastWave.repaired || s.lastWave.gateLoss)
        report.push(s.lastWave.healed || 0, s.lastWave.repaired || 0);
      if (s.lastWave.gateLoss) report.push(s.lastWave.gateLoss);
      mapStats.push(report);
    }
  }
  // Optional tail in the shared stats row keeps legacy rooms and snapshots
  // readable. Only acknowledge a command after a simulation step used it.
  if (
    inputs &&
    s.players.some((p) => inputs[p.id]?.seq && inputs[p.id].firstTick)
  ) {
    while (mapStats.length < 5) mapStats.push(0);
    mapStats[6] = s.players.map((p) => {
      const i = inputs[p.id];
      return i?.seq && i.firstTick ? [i.seq, i.firstTick] : null;
    });
  }
  if (maps[s.map].spire) {
    while (mapStats.length < 5) mapStats.push(0);
    mapStats[7] = s.spire;
  }
  if (canRetry(s)) mapStats[11] = 1;
  if (s.works) {
    while (mapStats.length < 5) mapStats.push(0);
    mapStats[9] = [s.works, q(s.engine?.until || 0)];
  }
  if (s.diversion) {
    const { auto, armed, until, count } = s.diversion;
    while (mapStats.length < 5) mapStats.push(0);
    mapStats[8] = [+auto, +armed, q(until), count];
  }
  if (s.personal) {
    while (mapStats.length < 5) mapStats.push(0);
    mapStats[10] = s.players.map((p) => p.gold);
    if (s.players.some((p) => p.offered))
      mapStats[12] = s.players.map((p) => p.offered || 0);
  }
  return [
    s.builds.map((b) => {
      const row = [
        b.id,
        b.type,
        q(b.x),
        q(b.z),
        q(b.angle),
        b.hp,
        b.max,
        b.level,
        b.spent,
        b.branch + (b.element || 0) * 4,
        b.owner,
        cd(b.delay),
        b.priority || 0,
        b.damage || 0,
        b.kills || 0,
        b.target || 0,
      ];
      // Only companion towers need a second position.
      if (b.pet) row.push(q(b.pet.x), q(b.pet.z));
      if (b.hex > 0) {
        if (!b.pet) row.push(null, null);
        row.push(q(b.hex));
      }
      // Preserve the pet and hex positions. Never mutate a previous delta base.
      if (b.contributions)
        row[19] = b.contributions.map(([id, paid]) => [id, paid]);
      if (b.funding) row[20] = [b.funding.id, b.funding.amount];
      if (b.lender != null) row[21] = b.lender;
      if (b.inherited != null) row[22] = b.inherited;
      if (b.rally) row[23] = [q(b.rally.x), q(b.rally.z)];
      if (b.troops?.length)
        row[24] = b.troops.map((u) => (u.hp > 0 ? [q(u.x), q(u.z)] : null));
      return row;
    }),
    s.phase,
    s.wave,
    s.hp,
    s.gold,
    s.kills,
    s.left,
    s.players.map((p) => [
      p.id,
      p.name,
      p.slot,
      q(p.x),
      q(p.z),
      q(p.angle),
      Math.ceil(p.hp),
      +p.ready,
      cd(p.dead),
      cd(p.dash),
      cd(p.skill),
      +!!p.moving | (p.deck ? 2 : 0),
      p.hero,
      p.max,
      Math.floor(p.mana),
      p.damage,
      p.kills,
      p.revives,
      p.level,
      +!!p.offline,
      +!!p.chilled,
      ...(p.setCode || p.art || maps[s.map].jumps || p.spec || p.hero >= 4
        ? [cd(p.warp)]
        : []),
      ...(p.setCode || p.art || p.spec || p.hero >= 4 ? [p.spec] : []),
      ...(p.hero === 4
        ? [p.essence || 0]
        : p.hero === 5
          ? [p.shots % 3]
          : p.field || p.art || p.setCode
            ? [0]
            : []),
      ...(p.legion
        ? [p.legion.map((u) => [q(u.x), q(u.z)])]
        : p.field || p.art || p.setCode
          ? [null]
          : []),
      ...(p.field || p.art || p.setCode ? [p.art, cd(p.artTime), p.rune] : []),
      // Keep inventory and pattern discoveries out of combat snapshots.
      ...(p.field || p.setCode
        ? [p.setCode, p.cycle, cd(p.volley), cd(p.overdrive)]
        : []),
      ...(p.field ? [q(p.field.x), q(p.field.z), q(p.field.remaining)] : []),
    ]),
    s.enemies.map((e) => {
      const row = [
        e.id,
        e.type,
        q(e.x),
        q(e.z),
        q(e.angle),
        e.hp,
        e.max,
        e.stage,
        // Upper bits identify elite traits without expanding every row.
        (e.stun > 0 ? 1 : 0) |
          (e.acid > 0 ? 2 : 0) |
          (e.oil > 0 ? 4 : 0) |
          ((e.elite || 0) << 3) |
          (e.marked ? 32 : 0) |
          (e.broken ? 64 : 0) |
          (e.markUntil > s.time ||
          e.focusUntil > s.time ||
          e.huntedUntil > s.time
            ? 128
            : 0) |
          (e.engaged ? 256 : 0) |
          (e.towerGuard ? 16384 : 0) |
          (e.freight ? 32768 : 0) |
          (upperRoad(maps[s.map], e) ? 2048 : 0) |
          (approachingFork(maps[s.map], e) ? 8192 : 0) |
          (maps[s.map].diversion && e.route === maps[s.map].diversion.route
            ? 4096
            : 0) |
          (maps[s.map].spire && objectiveFor(s, e) === maps[s.map].spire
            ? 1024
            : 0) |
          (maps[s.map].ward && objectiveFor(s, e) === maps[s.map].ward
            ? 512
            : 0),
      ];
      // Optional type-specific tail. Brutes only need a single armor bit.
      if (e.type === 2 && e.plated) row.push(1);
      if (e.type === 8 && e.rune) row.push(e.channel ? cd(e.channel) : -1);
      if (e.type === CHARGER && (e.windup || e.rushing))
        row.push(e.rushing ? -1 : q(e.windup));
      if (e.type === HEXER && e.hexTarget) row.push(q(e.windup), e.hexTarget);
      // Dual objectives need to distinguish their two bosses.
      if (e.type === 3 && (maps[s.map].ward || e.exposed > 0)) {
        row.push(e.lane, +(e.exposed > 0));
        if (s.map === 7) row.push(+!!e.shielded);
      }
      return row;
    }),
    s.drops.map((d) =>
      d.deck ? [d.id, q(d.x), q(d.z), 1] : [d.id, q(d.x), q(d.z)],
    ),
    s.fx.map((f) => {
      // A line has no radius. Reuse that slot for the moving target,
      // and keep the occasional enemy attacker above the two deck flags.
      const row =
        f.tx == null
          ? [q(f.x), q(f.z), f.color, q(f.r), null, null, f.num]
          : [q(f.x), q(f.z), f.color, f.targetId || 0, q(f.tx), q(f.tz)];
      if (f.upper || f.targetUpper || f.attacker)
        row[7] =
          (f.upper ? 1 : 0) + (f.targetUpper ? 2 : 0) + 4 * (f.attacker || 0);
      return row;
    }),
    s.map,
    s.mode,
    s.ward,
    s.map === 3 || s.diversion || s.works ? q(s.time) : 0,
    s.marks.map((m) => [
      q(m.x),
      q(m.z),
      q(m.r),
      q(m.warning),
      m.kind,
      m.slot,
      ...(m.source ? [m.call, m.source] : m.call ? [m.call] : []),
    ]),
    ...(s.night
      ? [
          mapStats,
          null,
          [],
          [s.night.stage, s.night.seed, s.players.map((p) => p.picks.slice())],
        ]
      : maps[s.map].beacons || s.campaign || showFinds || mapStats.length > 2
        ? [mapStats]
        : []),
    ...(s.campaign || showFinds
      ? [
          s.campaign?.slice() ?? null,
          s.phase === "Battle" || !s.campaign
            ? []
            : s.players.map((p) => p.cleared),
          null,
          s.roll,
          s.hunt,
          ...(showFinds
            ? [
                s.players.map(({ find: f }) =>
                  f
                    ? [
                        f.rarity,
                        f.slot,
                        f.stat,
                        f.value,
                        f.pattern || 0,
                        f.boss ? f.origin : -1,
                        ...(f.awakened ? [1] : []),
                      ]
                    : null,
                ),
              ]
            : []),
        ]
      : []),
  ];
}
function unpackFind([rarity, slot, stat, value, pattern, origin, awakened]) {
  return {
    rarity,
    slot,
    stat,
    value,
    pattern: pattern || undefined,
    boss: origin >= 0,
    ...(awakened ? { awakened: true } : {}),
    origin: origin >= 0 ? origin : undefined,
  };
}
export function unpack([
  builds,
  phase,
  wave,
  hp,
  gold,
  kills,
  left,
  players,
  enemies,
  drops,
  fx,
  map,
  mode,
  ward,
  time,
  marks,
  [
    beaconA,
    beaconB,
    defenseDamage = 0,
    heroDamage = 0,
    flags = 0,
    report,
    acknowledgements,
    spire = 850,
    diversion,
    works,
    wallets,
    retryWave,
    offers,
  ] = [0, 0],
  campaign = null,
  counts = [],
  night,
  roll = 0,
  hunt = 0,
  finds = [],
]) {
  return {
    roll,
    ...(retryWave ? { retryWave: true } : {}),
    hunt,
    ...(night ? { night: { stage: night[0], seed: night[1] } } : {}),
    phase,
    map,
    mode,
    ward,
    spire: spire ?? 850,
    works: works?.[0] || 0,
    engine: works ? { until: works[1] / 100 } : null,
    diversion: diversion
      ? {
          auto: !!diversion[0],
          armed: !!diversion[1],
          until: diversion[2] / 100,
          count: diversion[3],
        }
      : null,
    campaign,
    beacons: [beaconA / 100, beaconB / 100],
    rush: phase === "Battle" ? flags : 0,
    lastWave: report
      ? {
          wave: report[0],
          rush: report[1],
          lost: report[2],
          breaches: report[3],
          defense: report[4],
          hero: report[5],
          ...(report[6] ? { healed: report[6] } : {}),
          ...(report[7] ? { repaired: report[7] } : {}),
          ...(report[8] ? { gateLoss: report[8] } : {}),
        }
      : null,
    defenseDamage,
    heroDamage,
    time: time / 100,
    marks: marks.map(([x, z, r, w, kind, slot, call, source]) => ({
      x: x / 100,
      z: z / 100,
      r: r / 100,
      warning: w / 100,
      kind,
      slot,
      ...(call ? { call } : {}),
      ...(source ? { source } : {}),
    })),
    wave,
    hp,
    gold,
    ...(wallets ? { personal: true } : {}),
    kills,
    left,
    players: players.map(
      (
        [
          id,
          name,
          slot,
          x,
          z,
          a,
          h,
          ready,
          dead,
          dash,
          skill,
          moving,
          hero,
          max,
          mana,
          damage,
          kills,
          revives,
          level,
          offline,
          chilled,
          warp = 0,
          spec = 0,
          resource = 0,
          legion,
          art = 0,
          artTime = 0,
          rune = 0,
          setCode = 0,
          cycle = 0,
          volley = 0,
          overdrive = 0,
          fieldX,
          fieldZ,
          remaining,
        ],
        index,
      ) => ({
        ...(acknowledgements?.[index] ? { ack: acknowledgements[index] } : {}),
        ...(finds[index] ? { find: unpackFind(finds[index]) } : {}),
        ...(remaining
          ? {
              field: {
                x: fieldX / 100,
                z: fieldZ / 100,
                remaining: remaining / 100,
              },
            }
          : {}),
        ...(setCode
          ? {
              setCode,
              sets: bonuses(setCode, level),
              cycle,
              volley: volley / 100,
              overdrive: overdrive / 100,
            }
          : {}),
        ...(art ? { art, artTime: artTime / 100, rune } : {}),
        ...(offers?.[index] ? { offered: offers[index] } : {}),
        ...(wallets ? { gold: wallets[index] } : {}),
        ...(night ? { picks: night[2][index] } : {}),
        ...(counts[index] === undefined ? {} : { cleared: counts[index] }),
        ...(hero === 4
          ? {
              essence: resource,
              legion: legion?.map(([x, z]) => ({ x: x / 100, z: z / 100 })),
            }
          : hero === 5
            ? { shots: resource }
            : {}),
        warp: warp / 100,
        spec,
        chilled,
        hero,
        max,
        mana,
        damage,
        kills,
        revives,
        level,
        offline,
        id,
        name,
        slot,
        x: x / 100,
        z: z / 100,
        angle: a / 100,
        hp: h,
        ready: !!ready,
        rushVote: phase === "Build" && !!(flags & (1 << slot)),
        dead: dead / 100,
        dash: dash / 100,
        skill: skill / 100,
        moving: !!(moving & 1),
        ...(moving & 2 ? { deck: true } : {}),
      }),
    ),
    enemies: enemies.map(
      ([
        id,
        type,
        x,
        z,
        a,
        hp,
        max,
        stage,
        status,
        laneOrPlate,
        exposed,
        shielded,
      ]) => ({
        ...(type === CHARGER && laneOrPlate
          ? laneOrPlate === -1
            ? { rushing: true }
            : { windup: laneOrPlate / 100 }
          : {}),
        ...(type === 8 && laneOrPlate
          ? { rune: true, channel: Math.max(0, laneOrPlate / 100) }
          : {}),
        ...(type === HEXER && laneOrPlate
          ? { windup: laneOrPlate / 100, hexTarget: exposed }
          : {}),
        shielded,
        stage,
        stun: status & 1,
        acid: (status >> 1) & 1,
        oil: (status >> 2) & 1,
        elite: (status >> 3) & 3,
        marked: !!(status & 32),
        broken: !!(status & 64),
        markedByFalcon: !!(status & 128),
        engaged: !!(status & 256),
        ...(status & 16384 ? { towerGuard: true } : {}),
        ...(status & 32768 ? { freight: true } : {}),
        upper: !!(status & 2048),
        ...(status & 8192 ? { approaching: true } : {}),
        ...(status & 4096 ? { route: maps[map].diversion.route } : {}),
        wardTarget: !!(status & 512),
        spireTarget: !!(status & 1024),
        lane: type === 3 ? laneOrPlate : undefined,
        plated: type === 2 && laneOrPlate === 1,
        exposed: type === 3 ? exposed : undefined,
        id,
        type,
        x: x / 100,
        z: z / 100,
        angle: a / 100,
        hp,
        max,
      }),
    ),
    builds: builds.map(
      ([
        id,
        type,
        x,
        z,
        a,
        hp,
        max,
        level,
        spent,
        branch,
        owner,
        delay,
        priority,
        damage,
        kills,
        target,
        petX,
        petZ,
        hex,
        contributions,
        funding,
        lender,
        inherited,
        rally,
        troops,
      ]) => ({
        ...(rally ? { rally: { x: rally[0] / 100, z: rally[1] / 100 } } : {}),
        ...(troops
          ? {
              troops: troops.map(
                (u) => u && { x: u[0] / 100, z: u[1] / 100, hp: 1 },
              ),
            }
          : {}),
        ...(inherited != null ? { inherited } : {}),
        ...(lender != null ? { lender } : {}),
        ...(contributions ? { contributions } : {}),
        ...(funding ? { funding: { id: funding[0], amount: funding[1] } } : {}),
        ...(hex ? { hex: hex / 100 } : {}),
        priority,
        damage,
        kills,
        target,
        pet: petX == null ? undefined : { x: petX / 100, z: petZ / 100 },
        branch: branch % 4,
        ...(branch >= 4 ? { element: Math.floor(branch / 4) } : {}),
        owner,
        delay: delay / 100,
        id,
        type,
        x: x / 100,
        z: z / 100,
        angle: a / 100,
        hp,
        max,
        level,
        spent,
      }),
    ),
    drops: drops.map(([id, x, z, deck]) => ({
      id,
      x: x / 100,
      z: z / 100,
      ...(deck ? { deck: true } : {}),
    })),
    fx: fx.map(([x, z, color, r, tx, tz, num, deck]) => ({
      ...(deck ? { upper: !!(deck & 1), targetUpper: !!(deck & 2) } : {}),
      num,
      x: x / 100,
      z: z / 100,
      color,
      r: tx == null ? r / 100 : 0,
      ...(tx != null && r ? { targetId: r } : {}),
      ...(deck >= 4 ? { attacker: Math.floor(deck / 4) } : {}),
      tx: tx == null ? undefined : tx / 100,
      tz: tz == null ? undefined : tz / 100,
    })),
  };
}

// Keep the simulation clock independent of small scheduling delays. Bound catch-up
// so a suspended machine never plays through a long backlog on wake-up.
export function clock(start) {
  let next = start + STEP;
  return (now) => {
    const count = Math.max(0, Math.floor((now - next) / STEP) + 1);
    next += count * STEP;
    return { steps: Math.min(count, 4), wait: Math.max(1, next - now) };
  };
}

export function controls() {
  let last,
    sent = -Infinity,
    seq = 0;
  return (i, now) => {
    const aim = i.fire && !i.auto;
    const x = Math.min(1, Math.max(-1, q(i.x) / 100)),
      z = Math.min(1, Math.max(-1, q(i.z) / 100)),
      ax = aim ? q(i.ax) / 100 : undefined,
      az = aim ? q(i.az) / 100 : undefined;
    if (last && last.fire === i.fire && last.auto === i.auto) {
      const same = last.x === x && last.z === z;
      if (
        same &&
        last.ax === ax &&
        last.az === az &&
        (!(x || z || i.fire) || now - sent < 200)
      )
        return;
      // Throttle continuous aim and stick adjustments, never a key change,
      // starting/stopping movement or a fire button transition.
      if (
        now - sent < 30 &&
        (same ||
          ((x || z) &&
            (last.x || last.z) &&
            (!Number.isInteger(x) || !Number.isInteger(z))))
      )
        return;
    }
    last = { op: "input", x, z, fire: i.fire, auto: i.auto, seq: ++seq };
    if (aim) {
      last.ax = ax;
      last.az = az;
    }
    sent = now;
    return last;
  };
}

// Render the solo hero and follow camera at exactly the same sub-tick
// position. A warp, respawn or map change must never glide across the map.
export function soloFrame(state, prior, fraction) {
  const hero = state.players[0];
  if (
    !prior ||
    prior.player !== hero ||
    hero.dead ||
    prior.dead ||
    Math.hypot(hero.x - prior.x, hero.z - prior.z) > 1.25 ||
    (hero.x === prior.x && hero.z === prior.z)
  )
    return state;
  const mix = Math.max(0, Math.min(1, fraction));
  return {
    ...state,
    players: [
      {
        ...hero,
        x: prior.x + (hero.x - prior.x) * mix,
        z: prior.z + (hero.z - prior.z) * mix,
      },
    ],
  };
}

// Draw remote movement on a short, monotonic timeline. Never extrapolate a
// remote player through a long stall. Health, actions and gold stay authoritative.
export function timeline() {
  let frames = [],
    offset = Infinity,
    playhead = -Infinity,
    history = [],
    lastTime,
    local,
    jitter = 0,
    delay = 80,
    peakCorrection = 0,
    peakError = 0,
    snaps = 0,
    lastAck,
    anchor;
  const commands = [];
  function sent({ seq, x, z }, time) {
    commands.push({ seq, x, z, time });
    if (commands.length > 48) commands.shift();
  }
  function stats() {
    const sample = {
      jitter,
      delay,
      correction: peakCorrection,
      error: peakError,
      snaps,
      ack: lastAck?.seq,
    };
    peakCorrection = peakError = snaps = 0;
    return sample;
  }
  function receive(state, tick, now) {
    const stamp = tick * STEP;
    const last = frames.at(-1);
    if (last && stamp <= last.stamp) return false;
    if (
      !last ||
      stamp - last.stamp > 300 ||
      last.state.phase !== state.phase ||
      last.state.map !== state.map
    ) {
      jitter = 0;
      delay = 80;
      if (last && last.state.map !== state.map) {
        local = lastAck = anchor = null;
        history = [];
        commands.length = 0;
      }
      frames = [];
      offset = Infinity;
      playhead = -Infinity;
    } else {
      // Compare elapsed wall time with elapsed simulation time. A quiet
      // room can legitimately skip ticks without increasing network jitter.
      const variation = Math.abs(now - last.now - (stamp - last.stamp));
      jitter += (Math.min(variation, 200) - jitter) * 0.125;
      const target = Math.min(175, Math.max(65, 65 + jitter * 2.5));
      delay += Math.max(-1, Math.min(8, target - delay));
    }
    offset = Math.min(offset + 0.25, now - stamp);
    const enemies = new Map();
    for (const enemy of state.enemies) enemies.set(enemy.id, enemy);
    frames.push({ state, stamp, now, enemies });
    if (frames.length > 8) frames.shift();
    return true;
  }
  function sample(id, input, now, ping) {
    const latest = frames.at(-1);
    const { state } = latest;
    const frameMs = Math.max(0, now - (lastTime ?? now));
    const elapsed = Math.min(50, frameMs);
    lastTime = now;
    // After a burst of delayed packets, catch up gradually instead of
    // jumping several simulation steps in a single draw. Never extrapolate.
    const target = now - offset - delay;
    if (playhead === -Infinity || frameMs > 200 || target - playhead > 300)
      playhead = Math.min(target, latest.stamp);
    else {
      const drift = target - playhead - frameMs;
      const advance =
        frameMs +
        Math.min(frameMs, 100) * Math.max(-0.1, Math.min(0.3, drift / 100));
      playhead = Math.min(latest.stamp, playhead + advance);
    }
    const hi = frames.findIndex((f) => f.stamp >= playhead);
    const after = frames[hi],
      before = frames[hi - 1];
    function lookup(frame, key, id) {
      return key === "enemies"
        ? frame?.enemies.get(id)
        : frame?.state.players.find((v) => v.id === id);
    }
    const w = before
      ? (playhead - before.stamp) / (after.stamp - before.stamp)
      : 0;
    function interpolate(o, key) {
      if (!before) {
        const a = lookup(after, key, o.id);
        return a && !a.dead && !o.dead
          ? {
              ...o,
              x: a.x,
              z: a.z,
              ...(key === "players" && maps[state.map].bridge
                ? { deck: !!a.deck }
                : {}),
            }
          : o;
      }
      const a = lookup(before, key, o.id),
        b = lookup(after, key, o.id);
      if (
        !a ||
        !b ||
        a.dead ||
        b.dead ||
        o.dead ||
        (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 64
      )
        return o;
      if (
        key === "enemies" &&
        a.x === b.x &&
        a.z === b.z &&
        o.x === a.x &&
        o.z === a.z
      )
        return o;
      const pos = { ...o, x: a.x + (b.x - a.x) * w, z: a.z + (b.z - a.z) * w };
      if (key === "players" && maps[state.map].bridge)
        pos.deck = !!(
          (a.deck || b.deck) &&
          bridgeHeight(maps[state.map], pos.x, pos.z)
        );
      return pos;
    }
    const prev = history.at(-1);
    if (!prev || prev.x !== input.x || prev.z !== input.z)
      history.push({ time: now, x: input.x, z: input.z });
    while (history.length > 1 && history[1].time < now - 320) history.shift();
    function predict(p) {
      if (p.dead || state.phase === "Victory" || state.phase === "Defeat") {
        local = null;
        return p;
      }
      // Replay only recent input. Positions are never sent back to the server.
      const projected = { ...p };
      // The server holds the last direction until the next command. Subtract
      // all integrated steps, including the first. Do not rebase on a fire,
      // aim or heartbeat update that leaves the movement unchanged.
      if (p.ack && p.ack[0] !== lastAck?.seq) {
        const [seq, firstTick] = p.ack;
        const cmd = commands.find((c) => c.seq === seq);
        if (cmd) {
          if (!anchor || cmd.x !== anchor.x || cmd.z !== anchor.z)
            anchor = { ...cmd, firstTick };
          lastAck = cmd;
          while (commands.length && commands[0].seq <= seq) commands.shift();
        }
      }
      if (!p.ack) lastAck = anchor = null;
      // Older hosts and the first pre-ack frame use the tick clock.
      const confirmed = anchor && lastAck?.seq === p.ack?.[0];
      let replay = history;
      if (confirmed) {
        // A delayed heartbeat or aim update does not start another stretch of
        // movement. Only actual direction changes may extend the replay window.
        replay = [anchor];
        for (const cmd of commands) {
          const prior = replay.at(-1);
          if (cmd.x !== prior.x || cmd.z !== prior.z) replay.push(cmd);
        }
      }
      const integrated = confirmed
        ? anchor.time + latest.stamp - (anchor.firstTick - 1) * STEP
        : latest.stamp + offset - ping - STEP / 2;
      // A pending direction switch has not yet been applied, even if a
      // delayed packet let the previous input run for another step.
      // A held turn can sit behind an upstream stall. Its send time may
      // predate the simulated pose by several ticks. Bound that uncertainty
      // by the observed round trip and one step of input sampling.
      // With no acknowledgement we cannot tell which direction the server
      // applied at a corner. Limit replay across turns to one round trip.
      // Preserve the full window during steady travel and acknowledged play.
      const replayWindow =
        confirmed || history.length < 2
          ? 300
          : Math.max(STEP, Math.min(300, ping));
      const start = Math.max(
        now - replayWindow,
        confirmed
          ? Math.max(
              latest.stamp + offset - ping - STEP,
              Math.min(integrated, replay[1]?.time ?? now),
            )
          : integrated,
      );
      let predictedMs = 0;
      for (let n = 0; n < replay.length; n++) {
        const h = replay[n],
          end = replay[n + 1]?.time ?? now;
        let remaining = end - Math.max(start, h.time);
        while (remaining > 0) {
          const step = Math.min(remaining, STEP);
          projected.dash = Math.max(
            0,
            p.dash - ((Math.floor(predictedMs / STEP) + 1) * STEP) / 1000,
          );
          move(
            projected,
            h,
            (step / 1000) *
              (p.chilled ? 0.5 : state.map === 2 && projected.z < 0 ? 0.76 : 1),
            state.map,
          );
          remaining -= step;
          predictedMs += step;
        }
      }
      projected.dash = p.dash;
      if (
        local &&
        Math.hypot(local.x - projected.x, local.z - projected.z) < 2
      ) {
        local.dash = p.dash;
        local.spec = p.spec;
        local.hero = p.hero;
        // A late turn can leave the rendered pose and replay on different
        // faces of a corner. Pushing that blended pose out of the wall every
        // frame can undo the entire correction. Follow the replay's collision
        // response while the visual offset settles across the corner.
        const map = maps[state.map];
        const across =
          onShelf(map, local.x, local.z, heroMargin - 0.0001) ||
          onShelf(
            map,
            (local.x + projected.x) / 2,
            (local.z + projected.z) / 2,
            heroMargin - 0.0001,
          );
        const motion = across ? { ...projected } : local;
        move(
          motion,
          input,
          (elapsed / 1000) *
            (p.chilled ? 0.5 : state.map === 2 && p.z < 0 ? 0.76 : 1),
          state.map,
        );
        if (across) {
          local.x += motion.x - projected.x;
          local.z += motion.z - projected.z;
          local.moving = motion.moving;
        }
        // Blend network corrections more gently during travel and settle
        // completely at rest so stationary scenery can be cached again.
        const error = Math.hypot(local.x - projected.x, local.z - projected.z);
        peakError = Math.max(peakError, error);
        const decay =
          error < 0.0005
            ? 0
            : Math.exp(-elapsed / (local.moving && error < 0.65 ? 115 : 55));
        // A late turn can produce a large residual. Applying it in one frame
        // would push a walking hero backwards. Bound the correction speed
        // below normal walking speed and settle faster on release.
        const correction = Math.min(
          error * (1 - decay),
          elapsed * (local.moving ? 0.003 : 0.006),
        );
        peakCorrection = Math.max(peakCorrection, correction);
        const blend = error > 0 ? correction / error : 1;
        projected.x = local.x + (projected.x - local.x) * blend;
        projected.z = local.z + (projected.z - local.z) * blend;
      } else if (local) snaps++;
      if (input.fire) projected.angle = p.angle;
      local = { ...projected };
      return projected;
    }
    return {
      ...state,
      players: state.players.map((p) =>
        p.id === id ? predict(p) : interpolate(p, "players"),
      ),
      enemies: state.enemies.map((e) => interpolate(e, "enemies")),
    };
  }
  return { receive, sample, sent, stats };
}

// A binary packet replaces the changed sections of a previous snapshot.
// Keyframes are mandatory on join, following backpressure, and every second.
export function binaryFrame(tick, frame, baseTick, base) {
  const full = !base;
  const bytes = new Uint8Array(12 + frame.length);
  const header = new DataView(bytes.buffer);
  header.setUint32(0, tick);
  header.setUint32(4, full ? 0 : baseTick);
  header.setUint32(8, frame.length);
  let at = 12;
  if (!full) {
    for (let i = 0; i < frame.length;) {
      const same = frame[i] === base[i],
        start = i;
      while (
        i < frame.length &&
        i - start < 127 &&
        (frame[i] === base[i]) === same
      )
        i++;
      if (at + 1 + (same ? 0 : i - start) >= bytes.length)
        return binaryFrame(tick, frame);
      bytes[at++] = (same ? 128 : 0) + (i - start);
      if (!same) {
        bytes.set(frame.subarray(start, i), at);
        at += i - start;
      }
    }
  } else {
    bytes.set(frame, 12);
    at += frame.length;
  }
  return bytes.subarray(0, at);
}
export function decoder() {
  let last, seq;
  const decode = new TextDecoder();
  return (buf) => {
    const header = new DataView(buf),
      tick = header.getUint32(0),
      base = header.getUint32(4),
      size = header.getUint32(8);
    if (base && base !== seq) return null;
    const data = new Uint8Array(buf, 12);
    if (!base) last = data;
    else {
      const frame = new Uint8Array(size);
      for (let i = 0, j = 0; i < data.length;) {
        const tag = data[i++],
          len = tag & 127;
        if (tag & 128) frame.set(last.subarray(j, j + len), j);
        else {
          frame.set(data.subarray(i, i + len), j);
          i += len;
        }
        j += len;
      }
      last = frame;
    }
    seq = tick;
    return { tick, frame: JSON.parse(decode.decode(last)) };
  };
}
