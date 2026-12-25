import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { withDb } from "./db";
import { isCurrency, MAX_AMOUNT } from "./money";
import type { Expense, ExpenseInput, Trip } from "./types";

/** A problem the person can fix. The message is shown to them as is. */
export class TripError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const MAX_MEMBERS = 30;

function text(value: unknown, label: string, max: number) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean) throw new TripError(`${label} is empty.`);
  if (clean.length > max) {
    throw new TripError(`${label} is longer than ${max} characters.`);
  }
  return clean;
}

function uuid(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) {
    throw new TripError("That id isn't valid.");
  }
  return value;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TripError("That request isn't valid.");
  }
  return value as Record<string, unknown>;
}

async function load(client: PoolClient, id: string): Promise<Trip | null> {
  const trip = await client.query(
    "select id, name, currency from trips where id = $1",
    [id],
  );
  if (!trip.rowCount) return null;
  const members = await client.query(
    "select id, name from members where trip_id = $1 order by position",
    [id],
  );
  const expenses = await client.query(
    `select * from expenses where trip_id = $1
     order by spent_on desc, created_at desc, id`,
    [id],
  );
  return {
    ...trip.rows[0],
    members: members.rows,
    expenses: expenses.rows.map((row): Expense => ({
      id: row.id,
      kind: row.kind,
      description: row.description,
      amount: Number(row.amount),
      paidBy: row.paid_by,
      splitMode: row.split_mode,
      splits: row.splits,
      date: row.spent_on,
    })),
  };
}

export function getTrip(id: string) {
  return withDb((client) => load(client, id));
}

/**
 * Locks the trip while it changes, so removing a person and adding an expense
 * for them can't both succeed. Returns the trip as it is afterwards.
 */
function change(id: string, run: (client: PoolClient, trip: Trip) => unknown) {
  return withDb(async (client) => {
    await client.query("select 1 from trips where id = $1 for update", [id]);
    const trip = await load(client, id);
    if (!trip) throw new TripError("This trip doesn't exist.", 404);
    await run(client, trip);
    return (await load(client, id)) as Trip;
  });
}

export function createTrip(body: unknown) {
  const input = record(body);
  const name = text(input.name, "The trip name", 60);
  const { currency } = input;
  if (!isCurrency(currency)) throw new TripError("Pick a currency.");
  if (!Array.isArray(input.members) || !input.members.length) {
    throw new TripError("Add at least one person.");
  }
  if (input.members.length > MAX_MEMBERS) {
    throw new TripError(`A trip can have up to ${MAX_MEMBERS} people.`);
  }
  const names = input.members.map((member) => text(member, "A name", 30));
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
    throw new TripError("Two people have the same name. Change one of them.");
  }
  // The link is the only key to a trip, so it has to be impossible to guess.
  const id = randomBytes(12).toString("base64url");
  return withDb(async (client) => {
    await client.query(
      "insert into trips (id, name, currency) values ($1, $2, $3)",
      [id, name, currency],
    );
    for (const member of names) {
      await client.query(
        "insert into members (id, trip_id, name) values ($1, $2, $3)",
        [randomUUID(), id, member],
      );
    }
    return (await load(client, id)) as Trip;
  });
}

export function addMember(tripId: string, body: unknown) {
  const input = record(body);
  const id = uuid(input.id);
  const name = text(input.name, "The name", 30);
  return change(tripId, async (client, trip) => {
    if (trip.members.some((member) => member.id === id)) return;
    if (trip.members.length >= MAX_MEMBERS) {
      throw new TripError(`A trip can have up to ${MAX_MEMBERS} people.`);
    }
    if (
      trip.members.some(
        (member) => member.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw new TripError(`${name} is already on this trip.`);
    }
    await client.query(
      "insert into members (id, trip_id, name) values ($1, $2, $3)",
      [id, tripId, name],
    );
  });
}

export function removeMember(tripId: string, memberId: string) {
  return change(tripId, async (client, trip) => {
    if (
      trip.expenses.some(
        (expense) => expense.paidBy === memberId || memberId in expense.splits,
      )
    ) {
      throw new TripError(
        "They're part of an expense. Take them off it first, then remove them.",
      );
    }
    if (trip.members.length === 1) {
      throw new TripError("A trip needs at least one person.");
    }
    await client.query("delete from members where id = $1 and trip_id = $2", [
      memberId,
      tripId,
    ]);
  });
}

function checkExpense(body: unknown, trip: Trip): ExpenseInput {
  const input = record(body);
  const known = new Set(trip.members.map((member) => member.id));
  const { amount, paidBy, date } = input;
  const kind = input.kind === "payment" ? "payment" : "expense";
  if (
    !Number.isSafeInteger(amount) ||
    Number(amount) <= 0 ||
    Number(amount) > MAX_AMOUNT
  ) {
    throw new TripError("Enter an amount above zero.");
  }
  if (typeof paidBy !== "string" || !known.has(paidBy)) {
    throw new TripError("Pick who paid.");
  }
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date))
  ) {
    throw new TripError("Pick a date.");
  }
  const splits: Record<string, number> = {};
  let total = 0;
  for (const [id, share] of Object.entries(record(input.splits))) {
    if (!known.has(id)) {
      throw new TripError("Someone in this split is no longer on the trip.");
    }
    if (!Number.isSafeInteger(share) || Number(share) < 0) {
      throw new TripError("One of the shares isn't a valid amount.");
    }
    if (share === 0) continue;
    splits[id] = Number(share);
    total += Number(share);
  }
  if (total !== amount) {
    throw new TripError("The shares don't add up to the total.");
  }
  if (
    kind === "payment" &&
    (Object.keys(splits).length !== 1 || paidBy in splits)
  ) {
    throw new TripError("A payment goes from one person to another.");
  }
  return {
    kind,
    description: text(input.description, "The description", 80),
    amount: Number(amount),
    paidBy,
    splitMode: input.splitMode === "exact" ? "exact" : "equal",
    splits,
    date,
  };
}

/** The phone picks the id, so retrying on a bad signal can't add it twice. */
export function saveExpense(tripId: string, expenseId: string, body: unknown) {
  const id = uuid(expenseId);
  return change(tripId, async (client, trip) => {
    const expense = checkExpense(body, trip);
    await client.query(
      `insert into expenses
         (id, trip_id, kind, description, amount, paid_by, split_mode, splits, spent_on)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict (id) do update set
         description = excluded.description,
         amount = excluded.amount,
         paid_by = excluded.paid_by,
         split_mode = excluded.split_mode,
         splits = excluded.splits,
         spent_on = excluded.spent_on
       where expenses.trip_id = excluded.trip_id`,
      [
        id,
        tripId,
        expense.kind,
        expense.description,
        expense.amount,
        expense.paidBy,
        expense.splitMode,
        JSON.stringify(expense.splits),
        expense.date,
      ],
    );
  });
}

export function deleteExpense(tripId: string, expenseId: string) {
  return change(tripId, (client) =>
    client.query("delete from expenses where id = $1 and trip_id = $2", [
      expenseId,
      tripId,
    ]),
  );
}
