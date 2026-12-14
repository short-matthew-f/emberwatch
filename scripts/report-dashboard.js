import { createServer } from "node:http";
import { settings } from "../public/campaign.js";

const number = (n) => (n == null ? "—" : n.toLocaleString("en-US"));
const percent = (n, d) => (d ? Math.round((100 * n) / d) + "%" : "—");
const ratio = (a, b) => (b ? (a / b).toFixed(1) : "—");
const table = (
  title,
  headers,
  rows,
) => `<section><h2>${title}</h2><div class="scroll"><table>
<thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((x) => "<td>" + x + "</td>").join("") + "</tr>").join("")}</tbody></table></div></section>`;

// Only fixed labels and aggregate numbers returned by our own server are
// displayed. Untrusted query values are used for comparisons only.
export function dashboard(data, params, local) {
  const { totals: t, waves, towers, heroes } = data;
  function select(name, label, options, defaultValue = "") {
    const selected = params.get(name) ?? defaultValue;
    return `<label>${label}<select name="${name}">${Object.entries(options)
      .map(
        ([v, text]) =>
          `<option value="${v}" ${v === selected ? "selected" : ""}>${text}</option>`,
      )
      .join("")}</select></label>`;
  }
  const list = (all, values) =>
    Object.fromEntries([["", all], ...values.map((v, i) => [i, v])]);
  const filters = [
    select(
      "days",
      "Window",
      { 1: "Today", 7: "7 days", 14: "14 days", 30: "30 days" },
      "30",
    ),
    select("source", "Source", {
      "": "All sessions",
      online: "Online",
      solo: "Solo",
    }),
    select("map", "Map", list("All maps", data.maps)),
    select("game", "Game", {
      "": "All games",
      campaign: "Campaign",
      free: "Free Play",
      night: "Game Night",
    }),
    select("mode", "Difficulty", list("All modes", settings)),
    select("party", "Party", { "": "Any", 1: "1", 2: "2", 3: "3", 4: "4" }),
    select("personal", "Gold", {
      "": "Any",
      true: "Personal",
      false: "Shared or solo",
    }),
    select(
      "build",
      "Build",
      Object.fromEntries([
        ["", "All builds"],
        ...data.builds.map((v) => [
          v,
          v + (v === data.build ? " · current" : ""),
        ]),
      ]),
    ),
  ];
  const cards = [
    ["Matches", number(t.matches)],
    ["Victories", number(t.victory)],
    ["Defeats", number(t.defeat)],
    ["Left early", number(t.left)],
    ["Mean latency", t.ping === null ? "—" : t.ping + " ms"],
    ["Disconnects", number(t.drops)],
  ];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Emberwatch · Playtest reports</title><style>
 :root{color-scheme:dark;background:#0b1420;color:#edf3f5;font:15px/1.5 system-ui;font-variant-numeric:tabular-nums}
 body{max-width:1180px;margin:auto;padding:clamp(16px,4vw,60px)}h1,h2{font-family:Georgia,serif;font-weight:normal;margin:.2em 0 .55em}h1{font-size:clamp(32px,5vw,48px)}h2{font-size:25px}header{letter-spacing:2px;color:#ffce83;font-weight:700;font-size:12px;text-transform:uppercase}
 form,.cards{display:flex;flex-wrap:wrap;gap:10px;align-items:end}label,.cards div{flex:1;color:#b4c8d8;font-size:13px}button,select,.cards div,.scroll{border-radius:8px;border:1px solid #314558;background:#121f2f}button,select{padding:10px;font:inherit;display:block;margin-top:5px;width:100%;cursor:pointer}button{width:auto;background:#ffce83;color:#192334;font:bold 14px system-ui}
 .cards{margin-top:24px}.cards div{padding:15px;min-width:105px}.cards b{display:block;font-size:25px;color:#88dfcc}section{margin-top:32px}.scroll{overflow-x:auto}table{border-collapse:collapse;min-width:100%;text-align:right;white-space:nowrap}td,th{padding:11px 14px;border-bottom:1px solid #29394b}th{color:#b4c8d8;font-size:13px}td:first-child,th:first-child{text-align:left}tr:last-child td{border:0}tr:hover td{background:#1c3045}p{color:#b4c8d8;font-size:14px}.pace{display:inline-block;width:80px;height:6px;border-radius:4px;background:#344658;margin-right:10px;text-align:left}.pace i{display:block;height:100%;border-radius:4px}
 </style><header>Emberwatch · ${local ? "Local" : "Fly"} · Private</header><h1>Playtest reports</h1>
 <form>${filters.join("")}<button>Update</button></form>
 <div class="cards">${cards.map(([label, v]) => `<div>${label}<b>${v}</b></div>`).join("")}</div>
 ${
   !t.matches
     ? "<h2>No matching reports yet</h2>"
     : `
 <p>Gold earned <strong>${number(t.earned)}</strong> · Invested in defenses <strong>${number(t.spent)}</strong> · Latency averages online match means.</p>
 ${table(
   "Wave pressure",
   [
     "Wave",
     "Cleared",
     "Mean time",
     "Left",
     "Breaches · L / C / R",
     "Base HP lost",
     "Tower damage",
     "Hero damage",
     "Tower share",
   ],
   waves.map((w) => [
     w.wave + (w.rush ? " · Rush" : ""),
     w.clears + " / " + w.attempts,
     w.seconds == null
       ? "—"
       : `<span class="pace"><i style="width:${Math.min(100, w.seconds / 1.2)}%;background:${w.seconds >= 60 && w.seconds <= 90 ? "#88dfcc" : "#ffce83"}"></i></span>${w.seconds}s`,
     number(w.left),
     w.breaches.map(number).join(" / "),
     number(w.losses.reduce((a, b) => a + b, 0)),
     number(w.defense),
     number(w.hero),
     percent(w.defense, w.defense + w.hero),
   ]),
 )}
 <p>Times cover cleared waves from first spawn. Green marks 60–90 seconds. Left counts exits during or just after that wave. Each enemy that damages a base counts once per wave.</p>
 ${table(
   "Defense performance",
   [
     "Tower",
     "Placed",
     "Failed",
     "Canceled",
     "Gold invested",
     "Damage",
     "Damage / gold",
   ],
   towers.map((v) => [
     v.name,
     ...[v.placed, v.failed, v.canceled, v.cost, v.damage].map(number),
     ratio(v.damage, v.cost),
   ]),
 )}
 ${table(
   "Hero activity",
   [
     "Hero",
     "Matches",
     "Direct damage",
     "Signature casts",
     "Second skill casts",
   ],
   heroes.map((v) => [
     v.name,
     ...[v.matches, v.damage, v.burst, v.art].map(number),
   ]),
 )}`
 }
 <p>Opt-in sessions only · UTC days · Solo reports are browser submissions. Online reports come from the room server.</p></html>`;
}
export function serveDashboard(load, local) {
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
    );
    if (
      req.method !== "GET" ||
      req.headers.host !== "127.0.0.1:" + server.address().port ||
      !/^\/(\?|$)/.test(req.url) ||
      ["cross-site", "same-site"].includes(req.headers["sec-fetch-site"])
    )
      return res.writeHead(403).end();
    try {
      const params = new URLSearchParams(req.url.slice(1));
      const data = await load(params);
      const html = dashboard(data, params, local);
      res
        .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
        .end(html);
    } catch {
      res
        .writeHead(502)
        .end("Could not read reports. Check the game server and reader key.");
    }
  });
  server.listen(0, "127.0.0.1", () =>
    console.log(
      "Private dashboard at http://127.0.0.1:" + server.address().port + "/",
    ),
  );
}
