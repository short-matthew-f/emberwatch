import {
  createQuest,
  recruit,
  restoreState,
  command,
  advance,
  choices,
} from "./quest.js";
import { heroKit, give, unlocked, load, save } from "./road-save.js";
import { patchFrame } from "./road-wire.js";

import { roadSlot } from "./road-checkpoint.js";
import { journalId } from "./night-paths.js";
const seatKey = (code) => "emberSeat." + code;
const uuid = () => crypto.getRandomValues(new Uint32Array(4)).join("-");
export async function startRoad(q) {
  sessionStorage.emberRoster ??=
    localStorage.emberRoster === "friends" ? "friends" : "main";
  const hero = Math.min(5, Math.max(0, +q.get("hero") | 0)),
    name = localStorage.ranger || "Ember";
  const args = {
    road: q.get("map"),
    kind: q.get("kind"),
    tier: +q.get("tier"),
    seed: +q.get("seed"),
    name,
    load: heroKit(hero),
  };
  const code = q.get("party");
  if (!code && !q.has("host")) {
    if (args.kind === "story" && !unlocked(args.road, args.tier))
      throw Error("Complete the previous chapter to unlock this road.");
    const slot = roadSlot(args.kind);
    const resume = q.get("resume");
    const run = resume || uuid();
    const key = q.get("run");
    const carry = key && JSON.parse(sessionStorage["night." + key] || "null");
    if (
      key &&
      (!carry ||
        carry.id !== args.road ||
        carry.hero !== hero ||
        carry.seed !== args.seed ||
        args.kind !== "long")
    )
      throw Error("This night has ended.");
    const s = resume
      ? slot.restore(run, args)
      : createQuest({
          ...args,
          id: args.road,
          stage: carry?.stage ?? 0,
          used: carry?.used,
          relics: carry?.relics,
        });
    let player = resume
      ? s.players[0]
      : recruit(s, 1, name, args.load, carry?.cards);
    let saved = true;
    const checkpoint = () => {
      saved = slot.write(run, s);
    };
    checkpoint();
    if (saved) {
      q.set("resume", run);
      q.delete("run");
      history.replaceState(null, "", "ferry.html?" + q);
      if (key) sessionStorage.removeItem("night." + key);
    }
    window.addEventListener("pagehide", () => {
      if (s.phase === "Build") checkpoint();
    });
    return {
      s,
      get saved() {
        return saved;
      },
      get player() {
        return player;
      },
      action(a) {
        if (a.op === "ready" && s.phase === "Build") checkpoint();
        const why = command(s, player, a);
        if (!why && s.phase === "Build") checkpoint();
        player = s.players[0];
        return why;
      },
      step(input) {
        const before = s.phase;
        advance(s, { 1: input });
        if (player.reward) {
          this.loot = give(
            {
              ...args,
              hero,
              token: run + "." + player.reward.wave,
              drop: player.reward,
              clear: s.phase === "Victory",
            },
            (receipt) => (this.receipt = receipt),
          );
          delete player.reward;
        }
        if (before === "Battle" && s.phase !== before) checkpoint();
      },
      vote(index) {
        const opt = choices(s.realm)[index];
        if (!opt) return;
        const params = new URLSearchParams(q);
        params.delete("resume");
        params.set("map", opt.id);
        params.set("tier", "0");
        if (s.realm.kind === "long") {
          const token = uuid();
          sessionStorage["night." + token] = JSON.stringify({
            id: opt.id,
            stage: s.realm.stage + 1,
            relics: [...s.realm.relics, s.realm.gift],
            cards: player.cards,
            used: s.realm.used,
            hero,
            seed: s.realm.seed,
          });
          params.set("run", token);
          if (key) sessionStorage.removeItem("night." + key);
        }
        location.replace("ferry.html?" + params);
      },
    };
  }
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/road",
    );
    let raw,
      leaving = false;
    const send = (a) => {
      if (ws.readyState === 1)
        ws.send(
          JSON.stringify({ ...a, road: client.s?.realm.id ?? args.road }),
        );
    };
    const client = {
      online: true,
      action: send,
      step: (input) => send({ ...input, op: "input" }),
      vote: (index) => send({ op: "vote", index }),
      leave() {
        leaving = true;
        send({ op: "leave" });
        sessionStorage.removeItem(seatKey(client.code));
      },
    };
    ws.onopen = () =>
      send({ ...args, op: "join", code, token: sessionStorage[seatKey(code)] });
    ws.onmessage = (event) => {
      if (leaving) return;
      const msg = JSON.parse(event.data);
      if (msg.error) {
        leaving = true;
        reject(Error(msg.error));
        return;
      }
      if (msg.code) {
        client.code = msg.code;
        client.seat = msg.id;
        sessionStorage[seatKey(msg.code)] = msg.token;
        history.replaceState(
          null,
          "",
          "ferry.html?party=" + msg.code + "&hero=" + hero,
        );
      }
      if (msg.reward) {
        client.loot = give(msg.reward, (receipt) => (client.receipt = receipt));
        if (client.loot && !msg.reward.clear) client.notice?.(client.loot);
        if (msg.reward.clear) client.refreshPanel?.();
        send({ op: "claim", token: msg.reward.token });
      }
      if (msg.travel) {
        leaving = true;
        location.reload();
        return;
      }
      if (msg.notice) client.notice?.(msg.notice);
      if (msg.frame || msg.delta) {
        raw = msg.frame ?? patchFrame(raw, msg.delta);
        client.s = restoreState(raw, client.s);
        client.player = client.s.players.find((p) => p.id === client.seat);
        if (client.update) client.update();
        else resolve(client);
      }
    };
    ws.onclose = (e) => {
      if (leaving) return;
      const error =
        e.code === 4001
          ? "This seat is open in another tab."
          : "Disconnected. Reload within 30 seconds to rejoin.";
      if (client.s) client.disconnect?.(error);
      else reject(Error("Cannot reach the party server."));
    };
  });
}

export function rememberNight(s, p) {
  const r = s.realm;
  if (r.kind !== "long" || s.phase !== "Victory") return;
  const log = load("nightJournal", { best: 0, heroes: [], cards: [] });
  log.best = Math.max(r.stage + 1, log.best);
  if (r.stage === 4 && !log.heroes.includes(p.hero)) log.heroes.push(p.hero);
  for (const id of p.cards) {
    const k = journalId(p.hero, id);
    if (!log.cards.includes(k)) log.cards.push(k);
  }
  log.seed = r.seed;
  save("nightJournal", log);
}
