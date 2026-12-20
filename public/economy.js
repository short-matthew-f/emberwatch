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
  // Leave defenses intact and give control to the least occupied builder.
  for (const b of s.builds) {
    if (b.funding && (b.owner === player.id || b.funding.id === player.id))
      returnFunding(s, b);
    if (b.owner !== player.id) continue;
    // Keep the original builder's investment separate from the new owner.
    b.contributions ??= [[b.owner, b.spent]];
    b.owner = s.players.reduce((a, p) =>
      usage(s, p).used < usage(s, a).used ? p : a,
    ).id;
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
    lent = 0,
    borrowed = 0;
  for (const b of s.builds) {
    if (b.lender === p.id) lent++;
    if (b.owner !== p.id) continue;
    used++;
    if (b.lender != null) borrowed++;
    if (isLight(b.type)) light++;
  }
  if (light >= 2) used--;
  return { used, light, lent, borrowed };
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
  // Existing towers survive late joins even when the new shares cannot
  // all be honored yet. Only fully covered reservations may be offered.
  const free = Math.max(0, cap - used);
  const shared = Math.max(0, free - reserved - offers);
  const available = offers - mine.offered;
  const open = Math.min(free, mine.held + shared + available);
  return {
    used,
    quota,
    shared,
    open,
    available,
    held: Math.min(free, mine.held),
    offered: mine.offered,
    lent: mine.lent,
    borrowed: mine.borrowed,
    pairOpen: mine.light === 1,
    canLend: s.players.length > 1 && mine.held > 0 && free >= reserved + offers,
    // Spend personal and common space before accepting a teammate's offer.
    lender: mine.held || shared ? undefined : lender,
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
  if (info.pairOpen && isLight(type)) return {};
  if (info.open) return { lender: info.lender };
  if (info.used >= cap) return { error: "Team defense limit reached" };
  if (info.offered) return { error: "Take back an unused slot to build" };
  return { error: "Remaining slots reserved for teammates" };
}

export function removeDefense(s, b) {
  s.builds.splice(s.builds.indexOf(b), 1);
  if (!s.personal || !isLight(b.type)) return;
  // The two oldest surviving lights share the oldest one's slot. If
  // that one leaves, its partner keeps the slot. The next light to join
  // the pair releases its own slot, even with more lights in reserve.
  const rest = s.builds.filter((t) => t.owner === b.owner && isLight(t.type));
  if (rest.length && b.id < rest[0].id && b.lender != null)
    rest[0].lender = b.lender;
  if (rest.length >= 2) delete rest[1].lender;
}
