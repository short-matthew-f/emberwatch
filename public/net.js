import { CHARGER, HEXER } from "./threats.js";
import { bonuses } from "./sets.js";
import { maps } from "./campaign.js";
import { move } from "./game.js";
// Canonical snapshots are self-contained. Binary streams add delta compression.
export const STEP = 50;
const q = (n) => Math.round(n * 100);
const cd = (n) => Math.max(0, Math.ceil(n * 100));
export function pack(s) {
  // Put the mostly stationary defense rows first. Changing mob counts and HP
  // then leave this prefix aligned for the bytewise delta encoder.
  // A bounded, display-only summary between waves. The private claim and
  // reward message remain separate from this snapshot.
  const showFinds =
    s.phase !== "Battle" && !s.night && s.players.some((p) => p.find);
  return JSON.stringify([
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
        b.branch,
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
      +!!p.moving,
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
          (e.markUntil > s.time ? 128 : 0),
      ];
      // Optional type-specific tail. Brutes only need a single armor bit.
      if (e.type === 2 && e.plated) row.push(1);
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
    s.drops.map((d) => [d.id, q(d.x), q(d.z)]),
    s.fx.map((f) =>
      f.tx == null
        ? [q(f.x), q(f.z), f.color, q(f.r), null, null, f.num]
        : [q(f.x), q(f.z), f.color, 0, q(f.tx), q(f.tz)],
    ),
    s.map,
    s.mode,
    s.ward,
    s.map === 3 ? q(s.time) : 0,
    s.marks.map((m) => [
      q(m.x),
      q(m.z),
      q(m.r),
      q(m.warning),
      m.kind,
      m.slot,
      ...(m.call ? [m.call] : []),
    ]),
    ...(s.night
      ? [
          s.beacons.map(q),
          null,
          [],
          [s.night.stage, s.night.seed, s.players.map((p) => p.picks)],
        ]
      : maps[s.map].beacons || s.campaign || showFinds
        ? [s.beacons.map(q)]
        : []),
    ...(s.campaign || showFinds
      ? [
          s.campaign,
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
                      ]
                    : null,
                ),
              ]
            : []),
        ]
      : []),
  ]);
}
function unpackFind([rarity, slot, stat, value, pattern, origin]) {
  return {
    rarity,
    slot,
    stat,
    value,
    pattern: pattern || undefined,
    boss: origin >= 0,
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
  beacons = [0, 0],
  campaign = null,
  counts = [],
  night,
  roll = 0,
  hunt = 0,
  finds = [],
]) {
  return {
    roll,
    hunt,
    ...(night ? { night: { stage: night[0], seed: night[1] } } : {}),
    phase,
    map,
    mode,
    ward,
    campaign,
    beacons: beacons.map((v) => v / 100),
    time: time / 100,
    marks: marks.map(([x, z, r, w, kind, slot, call]) => ({
      x: x / 100,
      z: z / 100,
      r: r / 100,
      warning: w / 100,
      kind,
      slot,
      ...(call ? { call } : {}),
    })),
    wave,
    hp,
    gold,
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
        dead: dead / 100,
        dash: dash / 100,
        skill: skill / 100,
        moving: !!moving,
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
      ]) => ({
        ...(hex ? { hex: hex / 100 } : {}),
        priority,
        damage,
        kills,
        target,
        pet: petX == null ? undefined : { x: petX / 100, z: petZ / 100 },
        branch,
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
    drops: drops.map(([id, x, z]) => ({ id, x: x / 100, z: z / 100 })),
    fx: fx.map(([x, z, color, r, tx, tz, num]) => ({
      num,
      x: x / 100,
      z: z / 100,
      color,
      r: r / 100,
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
  let last = "",
    sent = -Infinity;
  return (i, now) => {
    const aim = i.fire && !i.auto;
    const msg = {
      op: "input",
      x: q(i.x) / 100,
      z: q(i.z) / 100,
      fire: i.fire,
      auto: i.auto,
    };
    if (aim) {
      msg.ax = q(i.ax) / 100;
      msg.az = q(i.az) / 100;
    }
    const key = JSON.stringify(msg);
    if (key === last && (!(i.x || i.z || i.fire) || now - sent < 200)) return;
    last = key;
    sent = now;
    return msg;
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
    local;
  function receive(state, tick, now) {
    const stamp = tick * STEP;
    const last = frames.at(-1);
    if (last && stamp <= last.stamp) return false;
    if (!last || stamp - last.stamp > 300 || last.state.phase !== state.phase) {
      frames = [];
      offset = Infinity;
      playhead = -Infinity;
    }
    offset = Math.min(offset + 0.25, now - stamp);
    frames.push({ state, stamp, now });
    if (frames.length > 8) frames.shift();
    return true;
  }
  function sample(id, input, now, ping) {
    const latest = frames.at(-1);
    const { state } = latest;
    const elapsed = Math.min(50, Math.max(0, now - (lastTime ?? now)));
    lastTime = now;
    playhead = Math.max(playhead, Math.min(latest.stamp, now - offset - 80));
    const hi = frames.findIndex((f) => f.stamp >= playhead);
    const after = frames[hi],
      before = frames[hi - 1];
    function interpolate(o, key) {
      if (!before) {
        const a = after?.state[key].find((v) => v.id === o.id);
        return a && !a.dead && !o.dead ? { ...o, x: a.x, z: a.z } : o;
      }
      const a = before.state[key].find((v) => v.id === o.id),
        b = after.state[key].find((v) => v.id === o.id);
      if (
        !a ||
        !b ||
        a.dead ||
        b.dead ||
        o.dead ||
        Math.hypot(a.x - b.x, a.z - b.z) > 8
      )
        return o;
      const w = (playhead - before.stamp) / (after.stamp - before.stamp);
      return { ...o, x: a.x + (b.x - a.x) * w, z: a.z + (b.z - a.z) * w };
    }
    const prev = history.at(-1);
    if (!prev || prev.x !== input.x || prev.z !== input.z)
      history.push({ time: now, x: input.x, z: input.z });
    while (history.length > 1 && history[1].time < now - 250) history.shift();
    function predict(p) {
      if (p.dead || state.phase === "Victory" || state.phase === "Defeat") {
        local = null;
        return p;
      }
      // Replay only recent input. Positions are never sent back to the server.
      const projected = { ...p };
      let start = Math.max(now - 220, latest.now - ping - STEP / 2);
      for (let n = 0; n < history.length; n++) {
        const h = history[n],
          end = history[n + 1]?.time ?? now;
        const dt = end - Math.max(start, h.time);
        if (dt > 0)
          move(
            projected,
            h,
            (dt / 1000) *
              (p.chilled ? 0.5 : state.map === 2 && p.z < 0 ? 0.76 : 1),
            state.map,
          );
      }
      if (
        local &&
        Math.hypot(local.x - projected.x, local.z - projected.z) < 2
      ) {
        local.dash = p.dash;
        local.spec = p.spec;
        local.hero = p.hero;
        move(
          local,
          input,
          (elapsed / 1000) *
            (p.chilled ? 0.5 : state.map === 2 && p.z < 0 ? 0.76 : 1),
          state.map,
        );
        const decay = Math.exp(-elapsed / 55);
        projected.x += (local.x - projected.x) * decay;
        projected.z += (local.z - projected.z) * decay;
      }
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
  return { receive, sample };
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
