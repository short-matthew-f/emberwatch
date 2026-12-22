import { battlefields as maps } from "./campaign.js";
import { patrons, waveNumber } from "./realm-data.js";
import { changing } from "./shift.js";
import { mark, street } from "./market.js";
import { turns } from "./coast.js";
import { floorHeight, roadHeight } from "./elevation.js";
import { enemies } from "./tactics.js";
import { towers, objectiveFor } from "./game.js";
import { opportunity } from "./trial-actions.js";

import { entranceForecast, mountApproaches } from "./entrance-preview.js";
import { encounters, CHALLENGE } from "./encounters.js";

export function bossCue(s, boss) {
  const attack = encounters[s.map];
  if (!attack) return "";
  const cast = s.marks.find(
    (m) => m.source === boss.id && m.kind === attack.kind,
  );
  if (cast) {
    const action =
      attack.kind === CHALLENGE && boss.towerGuard
        ? "Leave the circle to break the shield"
        : attack.instruction;
    return `${action} · ${(Math.ceil(cast.warning * 10) / 10).toFixed(1)}s`;
  }
  if (boss.shielded) return "Get within 10 units to break the shield";
  if (boss.towerGuard) {
    if (attack.kind === CHALLENGE && s.players.length === 1)
      return "Dodge the circle to break his shield";
    return attack.shield ?? attack.instruction;
  }
  return boss.exposed > 0 ? "Exposed · +25% damage" : "";
}

export function previewPaths(s, id) {
  if (!changing(s)) return [];
  if (id === "market") return [street(mark(s))];
  // startBoard registers the layouts in transition order.
  const current = maps[s.map],
    next = maps[s.map + 1];
  const open = (m) =>
    m.open ?? (m.trial ? turns(s, m) : m.paths.map((_, i) => i));
  const old = new Set(
    open(current).map((i) => JSON.stringify(current.paths[i])),
  );
  const routes = new Set(open(next));
  if (next.trial)
    for (const e of current.plan(s.wave, s).queue) routes.add(e.route);
  const paths = [...routes].map((i) => next.paths[i]).filter(Boolean);
  const added = paths.filter((p) => !old.has(JSON.stringify(p)));
  // The cloth burns away on unchanged roads. The harvest fans across
  // a field, so trace its boundaries and center instead of all 12 rows.
  const show = added.length ? added : paths;
  if (id === "harvest" && show.length >= 10)
    return [show[0], show[5], show.at(-1)];
  if (id === "fair" && next.stage === 1) return show.map((p) => p.slice(0, 2));
  return show;
}
function siteName(map, id, key) {
  if (id === "hearths" || id === "dye") {
    const sides = id === "hearths" ? ["West", "East"] : ["North", "South"];
    return sides[Number(key === "spire")] + " crystal";
  }
  if (map.sites.length === 1 && !map.trial) return "Crystal";
  const n = map.sites.find((v) => v.key === key)?.number;
  return (id === "shore" ? "Village" : "Crystal") + (n ? " " + n : "");
}
const name = (map, type, s) =>
  type === 3
    ? (patrons[s.realm?.patron]?.[0] ?? map.boss)
    : (enemies[type]?.[0] ?? "Enemy");
export function defeatReason(s, id) {
  const hit = s.watch.fallen;
  if (!hit)
    return id === "shore"
      ? "Flood · Fewer than two villages survived wave " + waveNumber(s)
      : "Defeat · Wave " + waveNumber(s);
  const map = maps[s.map];
  return `${siteName(map, id, hit.key)} fell to ${name(map, hit.type, s)} on wave ${waveNumber(s, hit.wave)}${id === "shore" ? " · Two villages must survive" : ""}`;
}
export function objectiveRule(map, id) {
  if (id === "shore") return "Keep at least two villages standing";
  return map.sites.length > 1 ? "Lose any crystal and the run ends" : "";
}
function track(path, project) {
  const points = path.map(([x, z]) => project({ x, z }));
  const line = points.map((p) => p.join(",")).join(" ");
  let arrows = "";
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i];
    if (Math.hypot(x - u, y - v) < 60) continue;
    arrows += `<path transform="translate(${(x + u) / 2} ${(y + v) / 2}) rotate(${(Math.atan2(v - y, u - x) * 180) / Math.PI})" d="M-4 -5L2 0L-4 5"/>`;
  }
  return `<g><polyline points="${line}" stroke="#442223" stroke-width="6"/><polyline points="${line}" stroke="#ffcd5b" stroke-width="3" stroke-dasharray="7 8"/><circle cx="${points[0][0]}" cy="${points[0][1]}" r="5" fill="#ffcb54" stroke="#492220" stroke-width="2"/>${arrows}</g>`;
}
// Only call out the final approach. Ignore roads beside a different goal.
// The offline simulator uses this same threshold to time the warning.
export function approaching(s, site) {
  let count = 0,
    urgent = false;
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    const goal = objectiveFor(s, e);
    if (goal.x !== site.point.x || goal.z !== site.point.z) continue;
    const d2 = (e.x - goal.x) ** 2 + (e.z - goal.z) ** 2;
    if (d2 > (e.type === 8 ? 169 : 100)) continue;
    count++;
    if (
      e.type === 3 ||
      e.type === 8 ||
      e.rushing ||
      d2 < 25 ||
      s[site.key] < site.max * 0.3
    )
      urgent = true;
  }
  return urgent || count >= 3 ? count : 0;
}
export function trialDisplay(id, html, sound) {
  const approaches = mountApproaches();
  let buildKey,
    paths,
    frameKey,
    rune,
    plannedMouth,
    lastHorn = -Infinity,
    lastLost = -Infinity;
  const alerts = new Map();
  let lost, stopped, highlight;
  return function draw(s, map, f, inspecting) {
    const w = innerWidth,
      h = innerHeight,
      now = performance.now(),
      build = s.phase === "Build";
    const project = (o, y = floorHeight(map, o.x, o.z)) => [
      Math.round(w * 0.5 * (1 + (o.x - f.x) / f.halfWidth)),
      Math.round(h * 0.5 * (1 + (o.z - f.slope * y - f.z) / f.halfDepth)),
    ];
    const key = build
      ? [
          s.map,
          s.wave,
          s.roll,
          s.players.length,
          s.works,
          s.realm?.lobby,
          s.dikes,
          s.pruned,
          s.sealed,
          s.lullaby,
          s.points,
          s.broken,
          id === "market" && changing(s) && JSON.stringify(mark(s)),
          ...map.sites.map((v) => s[v.key]),
        ].join(":")
      : null;
    let gates;
    if (key !== buildKey) {
      buildKey = key;
      frameKey = null;
      paths = build ? previewPaths(s, id) : [];
      const preview = build && map.plan?.(s.wave, s);
      gates =
        build && !s.realm?.lobby ? entranceForecast(s, id, preview) : null;
      rune = preview?.rune;
      plannedMouth = preview?.eruption;
    }
    const plan = build ? null : s.round?.plan;
    const target = build ? rune : plan?.rune;
    const casting = s.enemies.find((e) => e.channel > 0);
    const showRune =
      target &&
      (build ||
        s.enemies.some((e) => e.rune) ||
        plan.queue.some((e, i) => i >= plan.total - s.left && e.rune));
    let icons = "";
    const hero = s.players.find((u) => u.id === (s.localSeat ?? 1));
    if (hero && !hero.dead && !inspecting) {
      const [x, y] = project(hero);
      const lift = Math.max(32, Math.min(54, (2.8 * h) / f.halfDepth));
      icons += `<path transform="translate(${x} ${y - lift})" d="M-9 -5L0 0L9 -5L0 8Z" stroke="#28203c" fill="#fff49a" stroke-width="2"/>`;
    }
    if (showRune) {
      const [x, y] = project(target);
      icons += `<g transform="translate(${x} ${y})"><path d="M0 -15L15 0L0 15L-15 0Z" fill="#601638" stroke="#ffdfa7" stroke-width="2"/><path d="${enemies[8][3]}" transform="translate(-12 -12)" stroke="#ffe7bb" stroke-width="2"/></g>`;
    }
    for (const e of s.enemies) {
      if (!e.attackingSite && !e.rune) {
        if (e.elite || e.type === 3) {
          const [x, y] = project(e, roadHeight(map, e) + 3);
          icons += `<path transform="translate(${x} ${y - 11})" d="M-8 -5L-4 0L0 -7L4 0L8 -5L6 5H-6Z" fill="${e.type === 3 ? "#ff7456" : "#efa0ff"}" stroke="#311737" stroke-width="2"/>`;
        }
        continue;
      }
      const [x, y] = project(e, roadHeight(map, e) + (e.type === 7 ? 2 : 1));
      icons += `<g transform="translate(${x} ${y})"><circle r="12" fill="${e.rune ? "#601638" : "#a81326"}" stroke="#ffe5b9" stroke-width="2"/><path d="${enemies[e.type]?.[3] ?? ""}" transform="translate(-9 -9) scale(.75)" stroke="white" stroke-width="2"/></g>`;
    }
    const notices = [];
    const exit = build ? plannedMouth : plan?.eruption;
    const left = exit ? Math.round((exit.at - s.time) * 20) : 0;
    const warning = exit && !build && left > 0 && left <= 160;
    if (exit && ((build && !inspecting) || warning)) {
      const [x, y] = project(exit);
      const cx = Math.max(w * 0.21, Math.min(w * 0.87, x));
      const cy = Math.max(
        h * 0.28,
        Math.min(h * 0.76, y - Math.max(38, (4 * h) / f.halfDepth)),
      );
      const color = exit.roots ? "#ceff73" : "#ffcf65";
      const title = exit.roots ? "Root surge" : "Sand breach";
      const text = build
        ? title + " · +" + exit.count
        : title + " · " + Math.ceil(left / 20) + "s";
      notices.push(
        `<span class="dangerTag burrowTag" style="left:${cx}px;top:${cy}px;--warning:${color}"><i style="transform:rotate(${Math.atan2(y - cy, x - cx)}rad)"></i>${text}</span>`,
      );
      if (build)
        icons += `<g transform="translate(${x} ${y}) scale(1 .8)" fill="none" stroke-width="3"><circle r="17" stroke="#351722" stroke-width="6"/><circle r="17" stroke="${color}" stroke-dasharray="10 4"/><path d="M-8 5L0 -5L8 5" stroke="#351722" stroke-width="6"/><path d="M-8 5L0 -5L8 5" stroke="${color}"/></g>`;
    }
    const area = (pt, r, tint) => {
      const [x, y] = project(pt);
      icons += `<ellipse cx="${x}" cy="${y}" rx="${(r * w) / 2 / f.halfWidth}" ry="${(r * h) / 2 / f.halfDepth}" stroke="${tint}" fill="${tint}" fill-opacity=".15" stroke-width="1.5" stroke-dasharray="5 5"/>`;
    };
    if (!build && s.watch.fault) area(s.watch.fault, 5, "#ff6537");
    if (!build && s.realm?.aura) area(s.realm.aura, 9, "#fff279");
    if (!build && s.watch.wake?.until > s.time)
      area(s.watch.wake, 12, "#8eeeff");
    if (s.dyePool?.wave === s.wave && (build || s.dyePool.until > s.time))
      area(s.dyePool, 14, "#fa93ff");
    if (!build && s.watch.frostUntil > s.time)
      for (const b of s.builds)
        if (s.watch.frost.has?.(b.id) ?? s.watch.frost.includes(b.id))
          area(b, 2.5, "#99ecff");
    if (!build && s.watch.rapidUntil > s.time) {
      const prize = s.builds.find((b) => b.id === s.watch.prize);
      if (prize) area(prize, 2.8, "#ffd179");
    }
    const reward = s.watch.reward;
    if (!build && reward && highlight?.reward !== reward) {
      if (!highlight || now - highlight.start > 950) sound("boon", reward);
      highlight = { reward, start: now };
    }
    if (!build && reward && now - highlight.start < 1650) {
      const [x, y] = project(reward);
      const tint = "#" + reward.color.toString(16).padStart(6, "0");
      notices.push(
        `<span class="dangerTag stopped" style="left:${Math.max(w * 0.22, Math.min(w * 0.78, x))}px;top:${Math.max(h * 0.26, Math.min(h * 0.75, y - 40))}px;border-color:${tint}">${reward.text}</span>`,
      );
    }
    const bosses = build
      ? []
      : s.enemies.filter((e) => e.type === 3 && e.hp > 0);
    html(
      "bossLine",
      bosses
        .map((e, i) => {
          const percent = Math.ceil((100 * e.hp) / e.max);
          const phase =
            e.stage === 3 ? "Frenzy" : e.stage === 2 ? "Armored" : "Phase 1";
          return `<b>${percent}%</b>${name(map, 3, s)}${bosses.length > 1 ? " " + (i + 1) : ""} · ${phase}
      <i style="--hp:${percent}%"></i><small>${bossCue(s, e) || Math.ceil(e.hp) + " / " + Math.ceil(e.max) + " HP"}</small>`;
        })
        .join(""),
    );
    let active = false;
    if (build) alerts.clear();
    if (!build) {
      for (const site of map.sites) {
        const hit = s.watch.hits[site.key];
        if (!s[site.key]) continue;
        const ward = s.realm?.wards?.[site.key];
        const stand =
          ward?.wave === s.wave ? Math.ceil(ward.until - s.time) : 0;
        const previous = alerts.get(site.key);
        if (hit && (previous?.hp !== hit.hp || previous?.wave !== hit.wave)) {
          alerts.set(site.key, {
            hp: hit.hp,
            wave: hit.wave,
            until: now + 2300,
          });
          if (now - lastHorn > 1350) {
            sound("breach");
            lastHorn = now;
          }
        }
        const struck = hit && alerts.get(site.key)?.until > now;
        const incoming = !struck && stand <= 0 ? approaching(s, site) : 0;
        if (!struck && stand <= 0 && !incoming) continue;
        active ||= !!struck || stand > 0;
        const [x, y] = project(site.point);
        const clamp = (a, l, u) => Math.max(l, Math.min(u, a));
        const cx = clamp(x, Math.min(w * 0.34, 165), w - 98),
          cy = clamp(y - 47, Math.min(h * 0.32, 145), h - 95);
        const angle = Math.atan2(y - cy, x - cx);
        notices.push(
          `<span class="dangerTag ${stand > 0 ? "stand" : struck ? "" : "approach"}" style="left:${cx}px;top:${cy}px"><i style="transform:rotate(${angle}rad)"></i>${siteName(map, id, site.key)} · ${stand > 0 ? "Last stand · Shield " + stand + "s" : struck ? name(map, hit.type, s) + " · " + Math.ceil(s[site.key]) + " HP" : incoming + " closing in"}</span>`,
        );
        icons += `<ellipse cx="${x}" cy="${y}" rx="25" ry="20" stroke="${stand > 0 ? "#9cffff" : struck ? "#ff5545" : "#ffd152"}" stroke-width="3"/>`;
      }
      if (s.watch.interrupted && stopped?.event !== s.watch.interrupted) {
        stopped = { event: s.watch.interrupted, until: now + 1550 };
        sound("shatter", stopped.event);
      }
      if (stopped?.until > now && stopped.event === s.watch.interrupted) {
        const [x, y] = project(stopped.event);
        notices.push(
          `<span class="dangerTag stopped" style="left:${x}px;top:${y - 33}px">Cast broken${stopped.event.count ? " · " + stopped.event.count + " stunned" : ""}</span>`,
        );
      }
      if (s.watch.lost && lost?.event !== s.watch.lost) {
        lost = { event: s.watch.lost, until: now + 2600 };
        if (now - lastLost > 1100) {
          sound("lost");
          lastLost = now;
        }
      }
    }
    document.getElementById("game").classList.toggle("breached", active);
    // Geometry can remain still for the entire build phase.
    const camera = paths.length
      ? [w, h, f.x, f.z, f.halfWidth, f.halfDepth].join(",")
      : "";
    if (camera !== frameKey) {
      frameKey = camera;
      html("routes", paths.map((path) => track(path, project)).join(""));
    }
    approaches(
      gates,
      project,
      build
        ? [w, h, f.x, f.z, f.halfWidth, f.halfDepth, f.slope].join(",")
        : "",
      inspecting,
    );
    html("threats", icons);
    html("alarms", notices.join(""));
    const caption = warning
      ? exit.roots
        ? s.wave === 7
          ? "Six more at the bend · Keep Crystal 2 covered"
          : "Six more at the bend · Save an area attack"
        : "Flank behind the courts · Guard the crystal"
      : casting
        ? "Interrupt now · " + casting.channel.toFixed(1) + "s"
        : showRune &&
            (build || s.scrambleUntil || s.enemies.some((e) => e.rune))
          ? "Hit the Invoker at the diamond · 3s to stun the group"
          : "";
    html(
      "signal",
      [
        caption || (build && !inspecting ? opportunity(id, s.wave) : ""),
        !build && lost?.until > now && lost.event === s.watch.lost
          ? towers[lost.event.type].short + " destroyed"
          : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
  };
}
