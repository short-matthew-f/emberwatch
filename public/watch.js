// One equipped dash technique, shared across classes. Campaign proficiency
// unlocks sidegrades. A fresh Game Night uses only the choices from this run.
export const techniques = [
  {
    level: 10,
    name: "Second wind",
    text: "Dash to recover 6% of your health.",
  },
  {
    level: 15,
    name: "Patchwork",
    text: "Dash to repair the most damaged defense within 6 units by 8%.",
  },
  {
    level: 20,
    name: "Slipstream",
    text: "Dash to slow nearby ordinary enemies for 1.2 seconds.",
  },
  {
    level: 25,
    name: "Quick study",
    text: "Dash to cut 0.6 seconds from your signature skill cooldown.",
  },
  { level: 30, name: "Reserve", text: "Dash to recover 8 mana." },
];
export const validTechnique = (id, level) =>
  Number.isInteger(id) && techniques[id - 1]?.level <= level ? id : 0;
export const renown = (xp) => Math.max(0, Math.floor((xp - 2900) / 300));
export const rankLabel = (xp) =>
  "Renown " + renown(xp) + " · " + ((xp - 2900) % 300) + " / 300 XP";
