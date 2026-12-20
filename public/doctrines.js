// Per-kit alternatives to the signature form. Stable branch numbers preserve
// saved towers, sponsorship, and the respec UI on older checkpoints.
const styles = [
  [
    ["Pinning fire", "Catch a runner with a brief slow."],
    ["Spotter", "Mark the target for nearby automatic towers."],
  ],
  [
    ["Shield drill", "Repair the nearest damaged blocker within 5."],
    ["Brace", "Interrupt a charging enemy on impact."],
  ],
  [
    ["Afterburn", "Set the target alight for 2 seconds."],
    ["Fork", "Arc to one more nearby target for half damage."],
  ],
  [
    ["Renewal", "Mend a wounded ally within 5."],
    ["Purify", "Remove a nearby tower hex."],
  ],
  [
    ["Harvest", "Generate a soul near a dying enemy."],
    ["Grave chill", "Slow the target and its close escorts."],
  ],
  [
    ["Primer", "Coat the target in oil."],
    ["Solvent", "Strip plates and corrode the target."],
  ],
];
const kits = [
  0,
  0,
  0,
  null,
  1,
  1,
  1,
  2,
  2,
  2,
  3,
  3,
  3,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  5,
];
export const discipline = (type) => kits[type];
export function disciplines(type) {
  return styles[kits[type]].map(([name, tip], i) => ({
    name,
    text:
      (i ? "Range +20%. " : "20% faster cycle. ") +
      tip +
      " Every 2s while firing.",
  }));
}
