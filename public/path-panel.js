import {
  paths,
  pathCodes,
  rootOf,
  mastered,
  validSpec,
  forkLevel,
  masteryLevel,
  pathLabel,
} from "./paths.js";

const runes = {
  falcon: "M16 13 3 5l3 9 7 4-4 6 7-3 7 3-4-6 7-4 3-9ZM13 24l3 4 3-4",
  banner: "M7 29V4m1 2q6-5 11-1t8 0v13q-4 4-9 0t-10 1M3 29h9",
  orbit:
    "M16 6a10 10 0 1 0 .1 0M4 24Q-1 21 14 12T28 8Q33 11 18 20T4 24ZM16 14v4m-2-2h4",
  clock: "M16 3a13 13 0 1 0 .1 0M16 8v8l6 4M6 16h2m16 0h2M16 24v2",
  lantern: "M5 12h22L16 3ZM8 12l2 14h12l2-14M16 16l3 4-3 3-3-3ZM13 29h6",
  bud: "M16 29V16M16 25Q3 24 3 14q10 0 13 11Zm0 0q13-1 13-11-10 0-13 11ZM16 17Q6 10 16 3q10 7 0 14Z",
  skull:
    "M8 20Q0 14 7 7Q16 -1 25 7Q32 14 24 20L22 27H10ZM10 12L13 15H10ZM22 12L19 15H22ZM14 23V27M18 23V27",
  tomb: "M4 27H28M7 27V12A9 9 0 0 1 25 12V27M11 13H21M16 8V22",
  fire: "M16 29Q0 24 10 11L12 16Q18 10 15 3Q37 19 20 28L18 19Z",
  flask: "M11 4H21M13 4V13L4 26L6 28H26L28 26L19 13V4M10 19H22M14 23H15",

  arrow: "M5 27L26 6M16 6H26V16M7 19L5 27 13 25M4 13Q17 15 19 28",
  snare:
    "M16 3L28 16 16 29 4 16Z M4 4L28 28 M28 4L4 28M16 11L21 16 16 21 11 16Z",
  blade: "M6 26L12 20M8 16L16 24M12 17L22 5 28 4 27 10 15 20ZM4 24L8 28",
  shield: "M16 3L28 8V14Q28 24 16 29Q4 24 4 14V8ZM16 8V24M10 14H22",
  bolt: "M18 3L5 19H15L13 29 27 12H17ZM4 5L8 9M24 23L28 27",
  rune: "M16 3L28 11V21L16 29 4 21V11ZM16 3L10 18 16 23 22 18ZM16 23V29M10 18L4 21M22 18L28 21",
  frost:
    "M16 3V29M4 9L28 23M4 23L28 9M12 5L16 9 20 5M12 27L16 23 20 27M5 14L9 12 9 7M23 25L23 20 27 18M5 18L9 20 9 25M27 14L23 12 23 7",
  leaf: "M6 25Q1 9 26 4Q31 28 6 25ZM3 29L21 10M12 20V13M15 17H21",
};
function badge(id) {
  return `<svg aria-hidden="true" class="seal" viewBox="0 0 60 60">
 <path d="M30 2L54 16V44L30 58 6 44V16Z" fill="#091827" stroke="currentColor"/>
 <path d="M30 7L50 19V41L30 53 10 41V19Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".6"/>
 <path d="${runes[id]}" transform="translate(14 14)" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 </svg>`;
}
function link(fork, selected) {
  return `<svg class="trails ${fork ? "split" : "merge"}" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
 ${[25, 75].map((x, i) => `<path class="${selected === i ? "lit" : ""}" d="M50 0V5Q50 10 ${50 + (i ? 5 : -5)} 10H${x + (i ? -5 : 5)}Q${x} 10 ${x} 15V20"/>`).join("")}</svg>`;
}
export function pathPanel(h, save, lv) {
  const spec = validSpec(save.spec, lv);
  return `<div class="pathHeading"><div><h3>Specialization</h3><p>Pick one path and one perk. Switch freely between waves.</p></div><button data-spec="0" ${!spec ? "disabled" : ""}>Clear path</button></div>
 <div class="pathTrees">${paths[h]
   .map((branch, index) => {
     const [root, first] = pathCodes[index],
       active = rootOf(spec) === index + 1,
       choice = active && spec !== root ? spec - first : -1;
     const ready = active && mastered(spec, lv);
     return `<section class="pathTree ${active ? "active" : ""}">
 <button class="pathRoot" data-spec="${root}" aria-pressed="${active}">
 ${badge(branch.sigil)}<span><small>${active ? "✓ Active" : index === 2 ? "Field path" : "Select path"} · Lv 1</small><strong>${branch.name}</strong>${branch.text}</span></button>
 ${link(true, choice)}
 <div class="pathFork">${branch.forks.map(([name, text], i) => `<button data-spec="${first + i}" aria-pressed="${choice === i}" ${lv < forkLevel ? "disabled" : ""}><small>${choice === i ? "✓ Active" : lv < forkLevel ? "Locked" : "Perk"} · Lv ${forkLevel}</small><strong>${name}</strong>${text}</button>`).join("")}</div>
 ${link(false, ready ? choice : -1)}
 <div class="mastery ${ready ? "earned" : ""}"><small>${ready ? "✦ Active" : lv < masteryLevel ? "Unlocks at level " + masteryLevel : "Choose a perk"} · Skill upgrade</small><strong>${branch.mastery[0]}</strong>${branch.mastery[1]}</div>
 </section>`;
   })
   .join("")}</div>
 <p class="fieldNote"><b>${paths[h][2].name}</b> · Your usual Q also creates a 4s field at your last active ping. Without a ping it centers on ${paths[h][2].home ? "you" : "the nearest foe in range, or you if none is nearby"}.</p>
 <div class="pathStatus" role="status">${spec ? pathLabel(h, spec) + (mastered(spec, lv) ? " · " + paths[h][rootOf(spec) - 1].mastery[0] : "") : "Choose a path to begin."} ${lv < forkLevel ? " · Perks unlock at level 3" : lv < masteryLevel ? " · Skill upgrades at level 6" : ""}</div>`;
}
