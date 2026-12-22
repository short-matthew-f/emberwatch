import { books, coastIds, startCoast, canLaunch, lit } from "./coast.js";
import { coastBoard } from "./coast-board.js";
import { dikes } from "./coast-land.js";
import { changing } from "./shift.js";

import { blackout, post } from "./wonders.js";
const help = [
  "Two crystals share a road. Aim with the mouse and press E to roll a burning bale, or tap Roll to send it toward the nearest enemy. A second road opens on wave 4. Wave 6 brings twelve files across the field. Gilt hills give ranged towers +9 reach.",
  "Prune once before wave 4 to delay the root tunnel by one wave. All ground troops then turn west. The roof breaks on wave 6, opening gate D and both air approaches. On waves 5 and 7 six enemies burst through the bend on the western approach. Save area damage for the rumble. The Thorn Guard faces you. Stand across from your towers so they can hit his back.",
  "Tap a red sluice to open it, then close a different one. Close up to four. Patch a breach with E. The southern pans flood on wave 4. Keep towers on the white heaps and east quay. From wave 6 break the crust under your hero to slow a column for nine seconds.",
  "Use pulls to knock troops into the water. Launch in the first eight seconds of wave 4 to crush the column on C. The ship slips loose on its own at eight seconds. Its deck opens E to the middle crystal. The ironclad opens F to the west on wave 6.",
  "Keep two fires lit. Approach village 1 or 5, press E or tap Lead, then walk to 2 or 4 for 55 gold and up to 220 health at the receiving fire. The reef shells your defenses. The sea recedes on wave 4 and takes both outer villages on wave 6.",
  "Defend each exposed crystal. A breach sends attackers uphill. The lower lights move up on waves 4 and 6. Select rescued towers and place them on the surviving terrace. The Long Dark blocks tower hits outside your beam. Aim with E at the cursor, tap the boss, or tap Light to turn the lamp toward him.",
  "Throw the points once per wave. The next full column at B follows the amber siding to the same crystal. On wave 4 B turns toward 2. The train opens D on wave 6 and A takes over the attack on 2.",
  "The arm lifts on wave 4. The giant sits up on wave 6. Ring the lullaby bell during setup to delay either change by one wave. You can only ring once. Towers that lose their footing return to your hand.",
  "Stand on a floe and press E or tap Pole before each shift. The chosen floe moves three units toward the center on the split, or toward its bank during the final drift. Choose again to change your mind. Towers ride and turn with the ice. Use the free moves to cover the moving crystals.",
  "After the span falls, stand near the gold rope by crystal 1. Press E or tap Rope as boats reach the scaffold. You swing down, sink nearby boats and return. The rope resets after 12 seconds. On wave 6 logs carry D across to crystal 2.",
  "The dune gives ranged towers four extra reach. After the storm, tap a door or aim left or right of center and press E. Seal one side for the rest of the trial. All future stair troops will emerge from the other side starting on wave 6. On waves 5 and 7 diggers flank the courts. Keep a rear guard by the crystal or intercept the cracks.",
  "Two flashes warn of five seconds in the dark on wave 4. Tap a gate, or aim at it and press E to see its new path early. A splits toward both crystals. The wheel opens gate E and closes C on wave 6.",
];
export const trials = Object.fromEntries(
  coastIds.map((id, i) => [
    id,
    {
      start: (hero, wave) => startCoast(id, hero, wave),
      names: books[i].stages.map((v) => v.name),
      scene: (tools) => coastBoard(id, tools),
      book: books[i],
      ...(id === "glass" || id === "palace"
        ? {
            waves: [1, 4, 5, 6, 7],
            ambush: id === "glass" ? "Root surge" : "Sand breach",
          }
        : {}),
      help: help[i],
    },
  ]),
);
import { iceAnchor } from "./ice.js";
export function coastUnavailable(s, map, p) {
  if (p.dead) return "Hero down";
  if (map.trial === "bridge") {
    if (s.ropeAt > s.time)
      return "Rope · " + Math.ceil(s.ropeAt - s.time) + "s";
    const gap = Math.ceil(Math.hypot(p.x - post.x, p.z - post.z) - 10);
    if (gap > 0) return "Rope · " + gap + " away";
  }
  if (map.trial === "shore") {
    const targets = map.sites.filter(
      (v) =>
        [1, 5].includes(v.number) &&
        s[v.key] > 0 &&
        !s.saved.includes(v.number),
    );
    const gap =
      Math.min(
        ...targets.map((v) => Math.hypot(v.point.x - p.x, v.point.z - p.z)),
      ) - 9;
    if (gap >= 0 && Number.isFinite(gap))
      return "Approach village · " + Math.max(1, Math.ceil(gap)) + " away";
  }
  if (
    map.trial === "thaw" &&
    !iceAnchor(p, books[coastIds.indexOf("thaw")], map.stage, s.poles)
  )
    return "Stand on a floe";
  if (map.trial === "harvest" && s.baleWave === s.wave && s.baleAt > s.time)
    return "Bale · " + Math.ceil(s.baleAt - s.time) + "s";
  if (map.trial === "pans") {
    if (s.phase !== "Battle" || changing(s)) return "Wait for settled ground";
    if (s.crack?.until > s.time)
      return "Crack · " + Math.ceil(s.crack.until - s.time) + "s";
  }
  return "";
}
export function coastAction(s, map) {
  const build = s.phase === "Build";
  switch (map.trial) {
    case "roundhouse":
      return s.points === s.wave ? "" : "Points [E]";
    case "hill":
      return build && !s.lullaby && map.stage < 2 ? "Lullaby [E]" : "";
    case "thaw":
      return build && map.stage < 2
        ? (s.poles?.[map.stage + 1] ?? "Pole") + " [E]"
        : "";
    case "bridge":
      return !build && map.stage && !changing(s)
        ? s.ropeAt > s.time
          ? "Rope " + Math.ceil(s.ropeAt - s.time) + "s"
          : "Rope [E]"
        : "";
    case "palace":
      return map.stage && !s.sealed ? "Seal [E]" : "";
    case "fair":
      return blackout(s) && !s.lantern ? "Light [E]" : "";
    case "harvest":
      return build
        ? ""
        : s.baleWave === s.wave && s.baleAt > s.time
          ? "Bale " + Math.ceil(s.baleAt - s.time) + "s"
          : "Roll [E]";
    case "glass":
      return build && !s.pruned && s.wave <= 4 ? "Prune [E]" : "";
    case "pans":
      return s.broken !== undefined
        ? "Patch [E]"
        : !build && map.stage === 2
          ? "Crack [E]"
          : "";
    case "yard":
      return canLaunch(s) ? "Launch [E]" : "";
    case "shore":
      return map.stage < 2 &&
        !s.party &&
        map.sites.some(
          (v) =>
            [1, 5].includes(v.number) &&
            s[v.key] > 0 &&
            !s.saved.includes(v.number),
        )
        ? "Lead [E]"
        : "";
    case "light":
      return s.wave >= 4 && !build ? "Light [E]" : "";
  }
}
const tips = {
  roundhouse: [
    "A + B → 1 · C → 2 · Divert B once per wave",
    "B + C → 2 · A → 1",
    "B + D → 1 · A → 2",
  ],
  hill: [
    "Lullaby delays one shift by one wave",
    "Cover the north pass · C joins A and B",
    "Defend north, east and south",
  ],
  thaw: [
    "Stand on a floe · Pole it inward [E]",
    "Pole a floe toward its bank [E]",
    "Check your aim · The crystals drifted",
  ],
  bridge: [
    "A + B cross the bridge · C goes to 2",
    "Rope down at 1 to cut the boats",
    "Guard 2 against D across the logs",
  ],
  palace: [
    "Dune +4 reach · The storm moves it west",
    "Tap a door to seal it for good",
    "D comes up the stairs · Cover the open side",
  ],
  fair: [
    "Four gates · Two crystals · Watch the lights",
    "A forks · Only D goes straight to 2",
    "E cuts to 1 · The fork on A still feeds 2",
  ],
  harvest: [
    "Roll fire through the crowd · Hills +9 reach",
    "Cover the shortcut to crystal 2",
    "Hold a line across the whole valley",
  ],
  glass: [
    "Raised walks +4 reach · Prune to buy one wave",
    "All three gates now attack 1",
    "Guard both skies and the new east gate",
  ],
  pans: [
    "Open a red sluice before closing another",
    "High water · Hold the salt heaps and east quay",
    "Break the crust underfoot to slow a column",
  ],
  yard: [
    "Push enemies off the slips",
    "Gate E crosses the deck toward 2",
    "F has a direct route to 1",
  ],
  shore: [
    "Keep two lit · Lead 1 to 2 or 5 to 4",
    "Three roads cross the sand · Evacuate now",
    "Keep two of the three inland fires lit",
  ],
  light: [
    "Guard the harbor · Breaches climb the stairs",
    "Hold the courtyard and the lamp",
    "Guard the lamp against wrecks and flyers",
  ],
};
const changes = {
  roundhouse: [
    "Table turning · B switches to 2",
    "Runaway train · D opens to 1, A turns to 2",
  ],
  hill: ["He rolls · C opens north", "He sits up · D and E replace A and B"],
  thaw: [
    "Ice splitting · A and B swap targets",
    "Floes adrift · Follow both crystals",
  ],
  bridge: [
    "West span falling · Boats below",
    "Logjam · D bypasses the bridge to 2",
  ],
  palace: ["Sandstorm · The dune moves west", "Stairs opening · D replaces C"],
  fair: [
    "Two flashes, then darkness · Light one gate",
    "Wheel loose · E replaces C",
  ],
  harvest: ["Shortcut through the wheat", "Twelve files across the valley"],
  glass: [
    "Root tunnel · All roads turn to 1",
    "Roof collapse · Flyers and gate D",
  ],
  pans: [
    "High tide · Southern towers at risk",
    "Salt crust · Direct crossings",
  ],
  yard: [
    "Launch on C · The hull opens E",
    "Ironclad · F breaches the west quay",
  ],
  shore: ["Low tide · Watch the sand", "Flood · Villages 1 and 5 will drown"],
  light: [
    "Harbor sinking · Move to the courtyard",
    "Courtyard sinking · Fall back to the lamp",
  ],
};
export function coastNotice(s, map) {
  const { trial: id, stage } = map,
    build = s.phase === "Build";
  let tip = tips[id][stage];
  if (blackout(s))
    return (
      (s.lantern
        ? "Lantern " + s.lantern + " lit"
        : "Tap a gate to reveal its route") +
      "<small>" +
      Math.ceil(6.8 - s.time) +
      "s until lights return</small>"
    );
  if (s.sealed)
    tip =
      s.sealed === 2 ? "West sealed · Guard east" : "East sealed · Guard west";
  if (s.lullaby === map.changeWave)
    tip = "Bell rung · Shift delayed until wave " + (s.lullaby + 1);
  if (s.points === s.wave) tip = "Points thrown · B takes the amber siding";
  if (s.poles?.[stage + 1])
    tip = s.poles[stage + 1] + " floe steered · Stand on another to switch";
  if (changing(s)) {
    if (id === "yard" && !stage && s.launched === undefined)
      return (
        "Launch to crush troops on C<small>" +
        Math.ceil(8 - s.time) +
        "s until automatic launch · E opens after impact</small>"
      );
    if (build) return changes[id][stage] + "<small>" + tip + "</small>";
    return (
      changes[id][stage] +
      "<small>" +
      Math.ceil((s.changeAt ?? 8) - s.time) +
      "s to change · 12s free moves</small>"
    );
  }
  if (s.scrambleUntil > s.time)
    return (
      "Free moves · " +
      Math.ceil(s.scrambleUntil - s.time) +
      "s<small>" +
      (s.hand.length
        ? s.hand.length + " rescued · Select a tower to return it"
        : tip) +
      "</small>"
    );
  if (id === "shore" && s.saved.length && build && !s.party)
    return (
      "Evacuated " +
      s.saved.length +
      " / 2 · +" +
      55 * s.saved.length +
      " gold<small>" +
      tip +
      "</small>"
    );
  if (s.party) return "Lead village " + s.party.from + " to " + s.party.to;
  if (s.broken !== undefined)
    return "Sluice " + (s.broken + 1) + " breached · Patch [E]";
  if (id === "glass" && s.pruned && !stage)
    return "Vine pruned · Tunnel delayed until wave 5";
  const boss = s.enemies.find((e) => e.type === 3);
  if (id === "glass" && boss)
    return "Stand opposite your towers · Turn his shield";
  if (id === "light" && boss)
    return lit(s, boss)
      ? "Long Dark lit · Towers can hit"
      : "Light the Long Dark · Aim [E] or tap Light";
  if (build) {
    if (
      (s.realm?.waves[s.realm.turn + 1] ?? s.wave + 1) === map.changeWave &&
      s.lullaby !== map.changeWave
    )
      return (
        "Wave " +
        map.changeWave +
        " · " +
        changes[id][stage] +
        "<small>" +
        tip +
        "</small>"
      );
    if (id === "pans" && !stage)
      return (
        dikes.filter((_, i) => s.dikes & (1 << i)).length +
        " / 4 closed · Tap a sluice to reroute"
      );
    if (id === "light" && s.wave === 8)
      return "Aim the beam at the Long Dark [E]";
    return tip;
  }
  return "";
}
export function coastLabels(s, map, add, placing, slope = 0.75) {
  const build = s.phase === "Build",
    book = trials[map.trial].book;
  if (blackout(s)) {
    if (!s.lantern)
      for (const {
        gate,
        path: [[x, z]],
      } of book.stages[1].paths)
        if (gate) add(gate, x * 0.78, z * 0.6, "lantern", true);
    return;
  }
  if (placing) return;
  if (map.trial === "bridge" && map.stage && !changing(s))
    add("Rope", post.x, post.z + 4, "new");
  if (
    map.trial === "palace" &&
    map.stage &&
    !s.sealed &&
    (build || s.scrambleUntil)
  ) {
    add("Seal W", -10, -8, "door", true);
    add("Seal E", 10, -8, "door", true);
  }
  if (!build && (changing(s) || s.scrambleUntil)) {
    const shown = new Set();
    for (const { gate, path } of book.stages[map.stage].paths) {
      if (!gate || shown.has(gate)) continue;
      if (map.trial === "palace" && gate === "D") {
        if (s.sealed) add("D", s.sealed === 2 ? 5.5 : -5.5, -7, "new");
        shown.add(gate);
        continue;
      }
      shown.add(gate);
      const z = path[0][1];
      add(
        gate,
        path[0][0] * 0.94,
        z * (z < 0 && map.trial === "shore" ? 0.77 : 0.92),
      );
    }
  }
  for (const v of map.sites) {
    const { x, z } = v.point;
    if (build || s[v.key] < 1000 || s.party)
      add(
        v.number + " · " + (s[v.key] || "Out"),
        x,
        z - slope * map.surface(x, z) + 5.1,
        s[v.key] < 600 ? "new" : "",
      );
  }
  if (map.trial === "pans" && !map.stage && build && s.wave <= 3)
    dikes.forEach((v, i) =>
      add(i + 1, v.x, v.z - 1, s.dikes & (1 << i) ? "closed" : "open", true),
    );
}
