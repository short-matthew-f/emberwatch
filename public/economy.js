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
      owned(s, p) < owned(s, a) ? p : a,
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

export function owned(s, p) {
  let count = 0;
  for (const b of s.builds) if (b.owner === p.id) count++;
  return count;
}

// The remainder is first come, first served. Existing towers survive late
// arrivals even if the new reservation cannot be met until a slot opens.
export function slotsLeft(s, p, cap) {
  const free = cap - s.builds.length;
  if (!s.personal) return free;
  const quota = Math.floor(cap / s.players.length);
  let reserved = 0;
  for (const other of s.players)
    if (other.id !== p.id) reserved += Math.max(0, quota - owned(s, other));
  const remaining = Math.max(0, quota - owned(s, p));
  return Math.min(free, Math.max(remaining, free - reserved));
}
