import type { Expense, Member } from "./types";

/** Share an amount out evenly. Leftover paise go to the first people listed. */
export function splitEqually(amount: number, memberIds: string[]) {
  const splits: Record<string, number> = {};
  const share = Math.floor(amount / memberIds.length);
  const leftover = amount - share * memberIds.length;
  memberIds.forEach((id, index) => {
    splits[id] = share + (index < leftover ? 1 : 0);
  });
  return splits;
}

/** Above zero: the group owes them. Below zero: they owe the group. */
export function balances(members: Member[], expenses: Expense[]) {
  const net: Record<string, number> = {};
  for (const member of members) net[member.id] = 0;
  for (const expense of expenses) {
    net[expense.paidBy] += expense.amount;
    for (const [id, share] of Object.entries(expense.splits)) net[id] -= share;
  }
  return net;
}

export type Transfer = { from: string; to: string; amount: number };

/** A short list of payments that brings every balance to zero. */
export function settle(net: Record<string, number>): Transfer[] {
  const owed = Object.entries(net).filter(([, amount]) => amount > 0);
  const owing = Object.entries(net)
    .filter(([, amount]) => amount < 0)
    .map(([id, amount]): [string, number] => [id, -amount]);
  const transfers: Transfer[] = [];
  while (owed.length && owing.length) {
    owed.sort((a, b) => b[1] - a[1]);
    owing.sort((a, b) => b[1] - a[1]);
    const amount = Math.min(owed[0][1], owing[0][1]);
    transfers.push({ from: owing[0][0], to: owed[0][0], amount });
    owed[0][1] -= amount;
    owing[0][1] -= amount;
    if (!owed[0][1]) owed.shift();
    if (!owing[0][1]) owing.shift();
  }
  return transfers;
}
