// Personal rooms keep s.gold as the team total for snapshots. Only the
// player's own wallet is spendable. Solo and Shared Gold use s.gold directly.
export const goldOf = (s, p) => (s.personal ? p.gold : s.gold);
export const giftAmounts = [10, 25, 50];

// Keep the chapter bonus and add enough for each extra builder.
const bonus = [0, 0, 30, 70, 110];
export function startingGold(base, count) {
  return base + bonus[count];
}

export function earn(s, amount) {
  s.gold += amount;
  if (!s.personal) return;
  const n = s.players.length;
  const share = Math.floor(amount / n);
  for (const p of s.players) p.gold += share;
  // Small drops rotate through the roster so no coin is lost to rounding.
  for (let i = 0; i < amount % n; i++) {
    s.players[s.bank.next % n].gold++;
    s.bank.next = (s.bank.next + 1) % n;
  }
}

export function resetWallets(s, base = s.gold) {
  clearLoans(s);
  s.personal = true;
  const peak = s.players.length;
  s.bank = { base, peak, next: 0, locked: false };
  s.gold = 0;
  for (const p of s.players) p.gold = 0;
  if (peak) earn(s, startingGold(base, peak));
}

export function openWallet(s, player) {
  const bank = s.bank;
  if (!bank.locked) return resetWallets(s, bank.base);
  clearLoans(s);
  // Never withdraw committed funds or mint money by cycling a seat.
  const peak = Math.max(bank.peak, s.players.length);
  player.gold = bonus[peak] - bonus[bank.peak];
  s.gold += player.gold;
  bank.peak = peak;
}

export function closeWallet(s, player) {
  // Called only after a permanent departure, never during the reconnect grace period.
  if (!s.personal || !s.players.length) return;
  if (!s.bank.locked) return resetWallets(s, s.bank.base);
  clearLoans(s);
  s.gold -= player.gold;
  earn(s, player.gold);
  // Hand off an existing light pair as one occupied slot. The discount
  // stays with the original seat until either half goes away. A new player
  // cycling through that seat cannot add another discount in the meantime.
  const paired = usage(s, player).paired;
  const recipients = new Map();
  let lights = 0;
  for (const b of s.builds) {
    if (b.funding && (b.owner === player.id || b.funding.id === player.id))
      returnFunding(s, b);
    if (b.owner !== player.id) continue;
    if (isLight(b.type) && b.inherited == null)
      b.inherited = paired && lights++ < 2 ? player.slot : -1;
    // Keep the original builder's investment separate from the new owner.
    b.contributions ??= [[b.owner, b.spent]];
    b.owner =
      recipients.get(b.inherited) ??
      s.players.reduce((a, p) => (usage(s, p).used < usage(s, a).used ? p : a))
        .id;
    if (b.inherited >= 0) recipients.set(b.inherited, b.owner);
  }
}

export function spend(s, p, amount) {
  s.gold -= amount;
  if (s.personal) {
    s.bank.locked = true;
    p.gold -= amount;
  }
}

// Reserved gold is unavailable until the owner chooses a path or the
// pledge is released. A permanent departure shares unclaimed funds.
export function returnFunding(s, b) {
  const { id, amount } = b.funding;
  delete b.funding;
  const payer = s.players.find((p) => p.id === id);
  if (payer) spend(s, payer, -amount);
  else earn(s, amount);
}

export function invest(s, b, p, cost) {
  const payer = b.funding?.id ?? p.id;
  if (b.funding) delete b.funding;
  else spend(s, p, cost);
  // Most defenses have only one payer. Start recording individual amounts
  // when a teammate first contributes, or when ownership changes.
  if (s.personal && (b.contributions || payer !== b.owner)) {
    b.contributions ??= [[b.owner, b.spent]];
    const prior = b.contributions.find(([id]) => id === payer);
    if (prior) prior[1] += cost;
    else b.contributions.push([payer, cost]);
  }
  b.spent += cost;
}

// Round the 80% refund once per tower. Give leftover coins to the largest
// fractional shares, breaking ties by contribution order.
export function saleShares(s, b) {
  const total = Math.floor(b.spent * 0.8);
  if (!b.contributions) return new Map([[b.owner, total]]);
  const rows = b.contributions.map(([id, paid]) => ({
    id,
    refund: Math.floor((paid * 4) / 5),
    remainder: (paid * 4) % 5,
  }));
  let extra = total - rows.reduce((sum, row) => sum + row.refund, 0);
  const shares = new Map(s.players.map((p) => [p.id, 0]));
  let departed = 0;
  for (const row of rows.sort((a, b) => b.remainder - a.remainder)) {
    const amount = row.refund + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    if (shares.has(row.id)) shares.set(row.id, amount);
    else departed += amount;
  }
  if (departed) {
    const share = Math.floor(departed / s.players.length);
    const remainder = departed % s.players.length;
    s.players.forEach(({ id }, i) =>
      shares.set(id, shares.get(id) + share + Number(i < remainder)),
    );
  }
  return shares;
}

export function sellDefense(s, b) {
  if (b.funding) returnFunding(s, b);
  if (!s.personal) return earn(s, Math.floor(b.spent * 0.8));
  const shares = saleShares(s, b);
  for (const player of s.players) {
    const refund = shares.get(player.id);
    if (refund) spend(s, player, -refund);
  }
}

export function giveGold(s, p, to, amount) {
  const recipient = s.players.find((u) => u.id === to);
  if (
    !s.personal ||
    !recipient ||
    recipient === p ||
    recipient.offline ||
    p.offline ||
    !giftAmounts.includes(amount)
  )
    return "Gift unavailable";
  if (p.gold < amount) return "Need more gold";
  s.bank.locked = true;
  p.gold -= amount;
  recipient.gold += amount;
}

// One pair per builder in Personal Gold. Only the second concurrent light
// is free of slot cost. Both still cost gold and mana.
const lights = new Set([13, 15, 17, 19, 24, 29]);
export const isLight = (type) => lights.has(type);

function clearLoans(s) {
  for (const p of s.players) delete p.offered;
  for (const b of s.builds) delete b.lender;
}

function usage(s, p) {
  let used = 0,
    light = 0,
    inherited = 0,
    pairBlocked = false,
    lent = 0,
    borrowed = 0;
  for (const b of s.builds) {
    if (b.lender === p.id) lent++;
    if (b.inherited === p.slot) pairBlocked = true;
    if (b.owner !== p.id) continue;
    // A negative marker is an inherited single. Neither singles nor pairs
    // can regroup with lights built by the new owner.
    if (b.inherited >= 0) {
      const bit = 1 << b.inherited;
      if (inherited & bit) continue;
      inherited |= bit;
    }
    used++;
    if (b.lender != null) borrowed++;
    if (isLight(b.type) && b.inherited == null) light++;
  }
  const paired = !pairBlocked && light >= 2;
  if (paired) used--;
  return { used, light, lent, borrowed, paired, pairBlocked };
}

export function slotsUsed(s) {
  if (!s.personal) return s.builds.length;
  return s.players.reduce((n, p) => n + usage(s, p).used, 0);
}

// A loan stays attached to its defense. Count that slot against the lender
// so the borrower can still replace a lost defense on their own share.
export function slotInfo(s, p, cap) {
  if (!s.personal) {
    const used = s.builds.length;
    return { used, open: Math.max(0, cap - used) };
  }
  const quota = Math.floor(cap / s.players.length);
  let used = 0,
    reserved = 0,
    offers = 0,
    lender,
    mine;
  for (const other of s.players) {
    const row = usage(s, other);
    const offered = other.offered || 0;
    const held = Math.max(
      0,
      quota - row.lent - offered - row.used + row.borrowed,
    );
    used += row.used;
    reserved += held;
    offers += offered;
    if (other.id === p.id) mine = { ...row, held, offered };
    else if (offered) lender ??= other.id;
  }
  // A late join can have only part of its quota free. Allow lending that
  // part without double-counting offers or displacing other reservations.
  const free = Math.max(0, cap - used);
  const shared = Math.max(0, free - reserved - offers);
  const available = offers - mine.offered;
  const held = Math.min(mine.held, Math.max(0, free - offers));
  const open = held + shared + available;
  return {
    used,
    quota,
    shared,
    open,
    available,
    held,
    mine: mine.used,
    offered: mine.offered,
    lent: mine.lent,
    borrowed: mine.borrowed,
    paired: mine.paired,
    pairBlocked: mine.pairBlocked,
    pairOpen: !mine.pairBlocked && mine.light === 1,
    canLend:
      s.players.length > 1 && held > 0 && free > reserved - mine.held + offers,
    // Spend personal and common space before accepting a teammate's offer.
    lender: held || shared ? undefined : lender,
  };
}

export const slotsLeft = (s, p, cap) => slotInfo(s, p, cap).open;

export function changeLoan(s, p, cap, action) {
  if (!s.personal || s.phase !== "Build" || p.offline || s.players.length < 2)
    return "Lend slots during co-op Build";
  const slots = slotInfo(s, p, cap);
  if (action.from !== slots.offered) return "Slot availability changed";
  if (action.op === "lendSlot") {
    if (!slots.canLend) return "No protected slot available";
    p.offered = slots.offered + 1;
  } else {
    if (!slots.offered) return "No unused loan available";
    p.offered--;
  }
}

export function placementSlots(s, p, cap, type) {
  const info = slotInfo(s, p, cap);
  if (info.pairOpen && isLight(type)) return { pair: true };
  if (info.open) return { lender: info.lender };
  if (info.used >= cap) return { error: "Team defense limit reached" };
  if (info.offered) return { error: "Take back an unused slot to build" };
  return { error: "Remaining slots reserved for teammates" };
}

export function removeDefense(s, b) {
  s.builds.splice(s.builds.indexOf(b), 1);
  if (!s.personal || !isLight(b.type)) return;
  if (b.inherited === -1) return;
  if (b.inherited >= 0) {
    const partner = s.builds.find((t) => t.inherited === b.inherited);
    if (partner) partner.inherited = -1;
    // A replacement may already have paid for two independent lights.
    // Release the second one's loan as its own pair becomes active.
    const seat = s.players.find((p) => p.slot === b.inherited);
    if (!seat) return;
    const second = ownLights(s, seat.id)[1];
    if (second) delete second.lender;
    return;
  }
  const player = s.players.find((p) => p.id === b.owner);
  if (player && usage(s, player).pairBlocked) return;
  // The two oldest surviving lights share the oldest one's slot. If
  // that one leaves, its partner keeps the slot. The next light to join
  // the pair releases its own slot, even with more lights in reserve.
  const rest = ownLights(s, b.owner);
  if (rest.length && b.id < rest[0].id && b.lender != null)
    rest[0].lender = b.lender;
  if (rest.length >= 2) delete rest[1].lender;
}

function ownLights(s, owner) {
  return s.builds.filter(
    (t) => t.owner === owner && t.inherited == null && isLight(t.type),
  );
}
