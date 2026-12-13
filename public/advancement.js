import { level } from "./campaign.js";
import { forkLevel, perkOf } from "./paths.js";
import { artLevels, runeLevel } from "./arts.js";
import { techniques } from "./watch.js";

// Only optional alternatives clear on inspection. Unspent points, an empty
// path or perk, and unbound abilities stay visible until the player acts.
export function advances(save) {
  const lv = level(save.xp),
    points = lv - 1 - save.tree.reduce((a, b) => a + b, 0);
  const choices = [];
  if (!save.spec) choices.push({ tab: 4, label: "Choose path" });
  else if (lv >= forkLevel && perkOf(save.spec) < 0)
    choices.push({ tab: 4, label: "Choose perk" });
  if (lv >= runeLevel && save.gear[4] && !save.gear[4].rune)
    choices.push({ tab: 5, label: "Bind rune" });
  if (artLevels.some((l) => l <= lv && l > (save.seenSkills || 0)))
    choices.push({ tab: 5, label: "New B skill" });
  if (lv >= techniques[0].level && !save.technique)
    choices.push({ tab: 3, label: "Pick dash" });
  else if (
    techniques.some((t) => t.level <= lv && t.level > (save.seenDash || 0))
  )
    choices.push({ tab: 3, label: "New dash" });
  if (points > 0)
    choices.push({
      tab: 3,
      label: points + " talent point" + (points === 1 ? "" : "s"),
    });
  const summary = choices.map((c) => c.label).join(" · ");
  const first = choices[0];
  const label = first
    ? first.label +
      (points > 0 && choices.length > 1
        ? " · " + points + " pt" + (points === 1 ? "" : "s")
        : "")
    : "";
  return { choices, summary, label, points, tab: first?.tab ?? 0 };
}
