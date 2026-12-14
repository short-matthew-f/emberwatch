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
    if (b.owner !== player.id) continue;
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
