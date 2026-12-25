"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { rememberTrip, setMe, useMe } from "@/lib/device";
import { formatMoney } from "@/lib/money";
import { balances, settle, type Transfer } from "@/lib/split";
import type { Expense, ExpenseInput, Trip } from "@/lib/types";
import { ExpenseForm } from "./expense-form";
import { PaymentForm } from "./payment-form";
import { PeopleForm } from "./people-form";
import { Sheet } from "./sheet";
import { Button } from "./ui/button";

type Open =
  | { sheet: "expense"; id: string; expense?: Expense }
  | { sheet: "pay"; id: string; transfer: Transfer }
  | { sheet: "payment"; expense: Expense }
  | { sheet: "people" };

const REFRESH_MS = 5000;

function dayLabel(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function TripView({ initial }: { initial: Trip }) {
  const [trip, setTrip] = useState(initial);
  const [open, setOpen] = useState<Open | null>(null);
  const [copied, setCopied] = useState(false);
  // Goes up with every change made here, so a refresh that set off before the
  // change can't put the old numbers back.
  const version = useRef(0);

  const { id: tripId, currency, members, expenses } = trip;
  const stored = useMe(tripId);
  const me = members.find((member) => member.id === stored)?.id;
  const loaded = stored !== undefined;

  const net = balances(members, expenses);
  const transfers = settle(net);
  const widest = Math.max(1, ...Object.values(net).map(Math.abs));
  const spent = expenses
    .filter((expense) => expense.kind === "expense")
    .reduce((sum, expense) => sum + expense.amount, 0);

  const money = (minor: number) => formatMoney(minor, currency);
  const nameOf = (id: string) =>
    members.find((member) => member.id === id)?.name ?? "Someone";
  const subject = (id: string) => (id === me ? "You" : nameOf(id));
  const object = (id: string) => (id === me ? "you" : nameOf(id));

  useEffect(() => {
    rememberTrip({ id: tripId, name: trip.name });
  }, [tripId, trip.name]);

  useEffect(() => {
    async function refresh() {
      if (document.visibilityState !== "visible") return;
      const started = version.current;
      try {
        const latest = await api(`/${tripId}`);
        if (version.current === started) setTrip(latest);
      } catch {
        // Bad signal. The next refresh picks it up.
      }
    }
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [tripId]);

  async function change(
    path: string,
    method: "POST" | "PUT" | "DELETE",
    body?: unknown,
  ) {
    version.current += 1;
    try {
      setTrip(await api(`/${tripId}${path}`, method, body));
    } finally {
      version.current += 1;
    }
  }

  async function save(id: string, input: ExpenseInput) {
    await change(`/expenses/${id}`, "PUT", input);
    setOpen(null);
  }

  async function remove(id: string) {
    await change(`/expenses/${id}`, "DELETE");
    setOpen(null);
  }

  async function share() {
    const url = `${location.origin}/t/${tripId}`;
    if (navigator.share) {
      // Rejects when the person closes the share menu, which is fine.
      await navigator.share({ title: trip.name, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link", url);
    }
  }

  const mine = me ? net[me] : 0;
  const days = [...new Set(expenses.map((expense) => expense.date))];

  return (
    <main className="flex min-h-dvh flex-col md:grid md:grid-cols-[minmax(22rem,2fr)_3fr]">
      <section className="bg-brand px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-6 text-brand-foreground md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:p-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
          >
            All trips
          </Link>
          <Button onClick={share}>{copied ? "Link copied" : "Invite"}</Button>
        </div>

        <h1 className="mt-5 text-lg font-medium break-words">{trip.name}</h1>
        {!loaded ? (
          <div className="h-24" />
        ) : !me ? (
          <div className="mt-1">
            <p className="figure text-4xl">Which one are you?</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {members.map((member) => (
                <Button
                  key={member.id}
                  className="max-w-full"
                  onClick={() => setMe(tripId, member.id)}
                >
                  <span className="truncate">{member.name}</span>
                </Button>
              ))}
              <Button
                variant="ghost"
                className="border border-brand-foreground hover:bg-brand-foreground/10"
                onClick={() => setOpen({ sheet: "people" })}
              >
                I&apos;m not listed
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1">
            <span className="block text-2xl font-medium">
              {mine > 0
                ? "You get back"
                : mine < 0
                  ? "You owe"
                  : expenses.length
                    ? "You're all square"
                    : "Nothing spent yet"}
            </span>
            {mine !== 0 && (
              <span className="figure block text-6xl leading-none break-words md:text-7xl">
                {money(Math.abs(mine))}
              </span>
            )}
          </p>
        )}

        {/* Bars grow right for money owed to someone, left for money they owe. */}
        <ul className="mt-6 grid grid-cols-[minmax(0,5.5rem)_1fr_auto] gap-x-3 gap-y-1">
          {members.map((member) => {
            const amount = net[member.id];
            const width = `${(Math.abs(amount) / widest) * 50}%`;
            return (
              <li
                key={member.id}
                className="col-span-3 grid min-h-8 grid-cols-subgrid items-center"
              >
                <span className="truncate text-sm font-medium">
                  {subject(member.id)}
                </span>
                <span
                  aria-hidden
                  className="relative h-4 before:absolute before:inset-y-[-0.5rem] before:left-1/2 before:w-px before:bg-brand-foreground/40"
                >
                  <span
                    className={
                      amount >= 0
                        ? "absolute inset-y-0 left-1/2 rounded-r-sm bg-brand-foreground transition-[width] duration-300 motion-reduce:transition-none"
                        : "absolute inset-y-0 right-1/2 rounded-l-sm border-2 border-r-0 border-brand-foreground transition-[width] duration-300 motion-reduce:transition-none"
                    }
                    style={{ width }}
                  />
                </span>
                <span className="text-right text-sm tabular-nums">
                  <span className="sr-only">
                    {amount > 0 ? "gets back " : amount < 0 ? "owes " : ""}
                  </span>
                  {amount > 0 && "+"}
                  {money(amount)}
                </span>
              </li>
            );
          })}
        </ul>

        {transfers.length > 0 && (
          <div className="mt-6">
            <h2 className="font-semibold">To settle up</h2>
            <ul className="mt-1 divide-y divide-brand-foreground/25">
              {transfers.map((transfer) => (
                <li
                  key={`${transfer.from}-${transfer.to}`}
                  className="flex min-h-14 items-center justify-between gap-3 py-1.5"
                >
                  <span className="min-w-0 break-words">
                    {subject(transfer.from)}{" "}
                    {transfer.from === me ? "pay" : "pays"}{" "}
                    {object(transfer.to)}{" "}
                    <strong className="tabular-nums">
                      {money(transfer.amount)}
                    </strong>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="shrink-0 border border-brand-foreground hover:bg-brand-foreground/10"
                    onClick={() =>
                      setOpen({
                        sheet: "pay",
                        id: crypto.randomUUID(),
                        transfer,
                      })
                    }
                  >
                    Mark paid
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="flex min-w-0 flex-1 flex-col md:min-h-dvh md:px-8">
        <div className="flex-1 px-5 pt-6 md:pt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Expenses</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen({ sheet: "people" })}
            >
              People
            </Button>
          </div>
          {spent > 0 && (
            <p className="text-sm text-muted-foreground">
              {money(spent)} spent in total
            </p>
          )}

          {!expenses.length && (
            <p className="mt-6 max-w-sm text-muted-foreground">
              Add the first thing someone paid for. Tap Invite to send your
              friends the link, so they can add theirs too.
            </p>
          )}

          {days.map((day) => (
            <div key={day} className="mt-6">
              <h3 className="text-sm text-muted-foreground">{dayLabel(day)}</h3>
              <ul className="divide-y">
                {expenses
                  .filter((expense) => expense.date === day)
                  .map((expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      me={me}
                      subject={subject}
                      object={object}
                      money={money}
                      onOpen={() =>
                        setOpen(
                          expense.kind === "payment"
                            ? { sheet: "payment", expense }
                            : { sheet: "expense", id: expense.id, expense },
                        )
                      }
                    />
                  ))}
              </ul>
            </div>
          ))}

          <details className="mt-10 mb-6 border-t pt-4 text-sm text-muted-foreground [@media(display-mode:standalone)]:hidden">
            <summary className="min-h-8 cursor-pointer font-medium text-foreground">
              Put this trip on your home screen
            </summary>
            <p className="mt-1">
              iPhone: open this page in Safari, tap the share button, then Add
              to Home Screen.
            </p>
            <p className="mt-1">
              Android: open it in Chrome, tap the three dots, then Add to Home
              screen.
            </p>
          </details>
        </div>

        <div className="sticky bottom-0 border-t bg-background px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <Button
            size="lg"
            className="w-full"
            onClick={() =>
              setOpen({ sheet: "expense", id: crypto.randomUUID() })
            }
          >
            Add expense
          </Button>
        </div>
      </section>

      {open?.sheet === "expense" && (
        <Sheet
          title={open.expense ? "Edit expense" : "Add expense"}
          onClose={() => setOpen(null)}
        >
          <ExpenseForm
            trip={trip}
            me={me}
            expense={open.expense}
            onSave={(input) => save(open.id, input)}
            onDelete={open.expense ? () => remove(open.id) : undefined}
          />
        </Sheet>
      )}
      {open?.sheet === "pay" && (
        <Sheet title="Record a payment" onClose={() => setOpen(null)}>
          <PaymentForm
            trip={trip}
            transfer={open.transfer}
            label={`${subject(open.transfer.from)} paid ${object(open.transfer.to)}.`}
            onSave={(input) => save(open.id, input)}
          />
        </Sheet>
      )}
      {open?.sheet === "payment" && (
        <Sheet title="Payment" onClose={() => setOpen(null)}>
          <PaymentForm
            trip={trip}
            transfer={{
              from: open.expense.paidBy,
              to: Object.keys(open.expense.splits)[0],
              amount: open.expense.amount,
            }}
            label={`${subject(open.expense.paidBy)} paid ${object(Object.keys(open.expense.splits)[0])} ${money(open.expense.amount)} on ${dayLabel(open.expense.date)}.`}
            onDelete={() => remove(open.expense.id)}
          />
        </Sheet>
      )}
      {open?.sheet === "people" && (
        <Sheet title="People" onClose={() => setOpen(null)}>
          <PeopleForm
            trip={trip}
            me={me}
            onPick={(id) => {
              setMe(tripId, id);
              setOpen(null);
            }}
            onAdd={(name) =>
              change("/members", "POST", { id: crypto.randomUUID(), name })
            }
            onRemove={(id) => change(`/members/${id}`, "DELETE")}
          />
        </Sheet>
      )}
    </main>
  );
}

function ExpenseRow({
  expense,
  me,
  subject,
  object,
  money,
  onOpen,
}: {
  expense: Expense;
  me?: string;
  subject: (id: string) => string;
  object: (id: string) => string;
  money: (minor: number) => string;
  onOpen: () => void;
}) {
  const isPayment = expense.kind === "payment";
  const share = me ? (expense.splits[me] ?? 0) : 0;
  const effect = me === expense.paidBy ? expense.amount - share : -share;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-16 w-full items-center justify-between gap-4 py-2 text-left"
      >
        {isPayment ? (
          <span className="min-w-0 break-words">
            {subject(expense.paidBy)} paid{" "}
            {object(Object.keys(expense.splits)[0])} back
          </span>
        ) : (
          <span className="min-w-0">
            <span className="block font-medium break-words">
              {expense.description}
            </span>
            <span className="block text-sm text-muted-foreground">
              {subject(expense.paidBy)} paid
            </span>
          </span>
        )}
        <span className="shrink-0 text-right">
          <span className="block font-semibold tabular-nums">
            {money(expense.amount)}
          </span>
          {!isPayment && me && (
            <span
              className={`block text-sm tabular-nums ${effect > 0 ? "text-positive" : effect < 0 ? "text-destructive" : "text-muted-foreground"}`}
            >
              {effect > 0
                ? `you lent ${money(effect)}`
                : effect < 0
                  ? `you owe ${money(-effect)}`
                  : "nothing owed"}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
