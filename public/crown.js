import { maps } from "./campaign.js";

// The HUD uses the authoritative snapshot, even during movement prediction.
export function crownDisplay(hud, send, mapId = 5) {
  const sites = [
    { key: "ward", name: "Ward", point: maps[mapId].ward, max: 850, lane: 0 },
    { key: "hp", name: "Crystal", point: maps[mapId].core, max: 1000, lane: 1 },
  ];

  const stats = hud.querySelector(".stats");
  const bosses = hud.querySelector("#boss");
  hud.classList.add("crown");
  stats.innerHTML = '<span class="money" id="gold"></span>';
  bosses.hidden = true;
  const cards = sites.map(({ key, name, max, point, lane }) => {
    const meter = document.createElement("button");
    meter.className = "site " + key;
    meter.title = "Ping " + name + " for your party";
    meter.innerHTML =
      "<span>♦ " + name + ' <b id="' + key + '"></b></span><i></i>';
    meter.onclick = () => send({ op: "pingMap", x: point.x, z: point.z });
    stats.insertBefore(meter, stats.lastElementChild);
    const value = meter.querySelector("b");
    const boss = document.createElement("div");
    boss.className = "sovereign " + key;
    boss.innerHTML = "<span>♦ " + name + " boss <b></b></span><i></i>";
    bosses.append(boss);
    const stage = boss.querySelector("b");
    let hp, info;
    return (s) => {
      if (hp !== s[key]) {
        hp = s[key];
        value.textContent = hp;
        meter.setAttribute(
          "aria-label",
          name + " " + hp + " of " + max + ". Ping for help",
        );
        meter.style.setProperty("--hp", hp / max);
        meter.classList.toggle("critical", hp <= max * 0.3);
      }
      const call = s.marks.some(
        (m) => m.kind === 2 && m.x === point.x && m.z === point.z,
      );
      meter.classList.toggle("called", call);
      const e = s.enemies.find((e) => e.type === 3 && e.lane === lane);
      const current = e
        ? [e.id, e.stage, e.hp, e.exposed > 0, e.shielded].join("-")
        : "";
      if (info !== current) {
        info = current;
        boss.hidden = !e;
        if (e) {
          boss.classList.toggle("exposed", !e.shielded && e.exposed > 0);
          boss.style.setProperty("--hp", e.hp / e.max);
          stage.textContent =
            (e.shielded
              ? "Shielded"
              : e.exposed > 0
                ? "Exposed"
                : "Phase " + e.stage) +
            " · " +
            Math.ceil((100 * e.hp) / e.max) +
            "%";
        }
      }
      return !!e;
    };
  });
  return (s) => {
    let active = false;
    for (const update of cards) if (update(s)) active = true;
    if (bosses.hidden === active) bosses.hidden = !active;
    return active;
  };
}
