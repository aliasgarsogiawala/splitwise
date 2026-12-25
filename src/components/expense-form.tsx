"use client";

import { useState } from "react";
import { message } from "@/lib/api";
import { decimals, formatMoney, parseMoney, toInput } from "@/lib/money";
import { splitEqually } from "@/lib/split";
import type { Expense, ExpenseInput, Trip } from "@/lib/types";
import { Button } from "./ui/button";

/** Today where the phone is, as YYYY-MM-DD. */
export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function AmountField({
  label,
  currency,
  value,
  onChange,
}: {
  label: string;
  currency: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="flex items-baseline gap-2 rounded-lg bg-brand px-4 py-3 text-brand-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
        <span className="text-xl font-semibold">{currency}</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode={decimals(currency) ? "decimal" : "numeric"}
          autoComplete="off"
          placeholder="0"
          required
          className="figure w-full min-w-0 bg-transparent text-right text-5xl outline-none placeholder:text-brand-foreground/40"
        />
      </span>
    </label>
  );
}

function Choice({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-lg border border-input px-4 text-base has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span className="truncate">{children}</span>
    </label>
  );
}

export function ExpenseForm({
  trip,
  me,
  expense,
  onSave,
  onDelete,
}: {
  trip: Trip;
  me?: string;
  expense?: Expense;
  onSave: (input: ExpenseInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const { currency, members } = trip;
  const [amountText, setAmountText] = useState(
    expense ? toInput(expense.amount, currency) : "",
  );
  const [description, setDescription] = useState(expense?.description ?? "");
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? me ?? members[0].id);
  const [mode, setMode] = useState(expense?.splitMode ?? "equal");
  const [date, setDate] = useState(expense?.date ?? today);
  const [included, setIncluded] = useState<string[]>(() =>
    expense?.splitMode === "equal"
      ? Object.keys(expense.splits)
      : members.map((member) => member.id),
  );
  const [shares, setShares] = useState<Record<string, string>>(() =>
    expense?.splitMode === "exact"
      ? Object.fromEntries(
          members.map((member) => [
            member.id,
            toInput(expense.splits[member.id] ?? 0, currency),
          ]),
        )
      : {},
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const amount = parseMoney(amountText, currency) ?? 0;
  // Keep the trip's order, so leftover paise always land on the same people.
  const sharing = members
    .map((member) => member.id)
    .filter((id) => included.includes(id));
  const equal = sharing.length ? splitEqually(amount, sharing) : {};

  // Typed shares. When only one box is empty, that person takes the rest.
  const blank = members.filter((member) => !shares[member.id]?.trim());
  const typed = members.map((member) =>
    shares[member.id]?.trim() ? parseMoney(shares[member.id], currency) : 0,
  );
  const badShare = typed.includes(null);
  const left = amount - typed.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const takesRest = blank.length === 1 && left > 0 ? blank[0].id : null;
  const remaining = takesRest ? 0 : left;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (problem) {
      setError(message(problem));
      setBusy(false);
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!amount) {
      return setError("Enter the amount as a number above zero.");
    }
    let splits: Record<string, number>;
    if (mode === "equal") {
      if (!sharing.length) return setError("Tick at least one person.");
      splits = equal;
    } else {
      if (badShare) return setError("One of the shares isn't a number.");
      if (remaining) {
        return setError(
          remaining > 0
            ? `${formatMoney(remaining, currency)} still needs to go to someone.`
            : `The shares are ${formatMoney(-remaining, currency)} over the total.`,
        );
      }
      splits = Object.fromEntries(
        members.map((member, index) => [
          member.id,
          member.id === takesRest ? left : (typed[index] ?? 0),
        ]),
      );
    }
    run(() =>
      onSave({
        kind: "expense",
        description,
        amount,
        paidBy,
        splitMode: mode,
        splits,
        date,
      }),
    );
  }

  const nameOf = (id: string, name: string) =>
    id === me ? `${name} (you)` : name;

  return (
    <form onSubmit={submit} className="space-y-5">
      <AmountField
        label="Amount"
        currency={currency}
        value={amountText}
        onChange={setAmountText}
      />
      <label className="block">
        <span className="label">What was it for?</span>
        <input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          required
          maxLength={80}
          autoComplete="off"
          className="field"
        />
      </label>
      <fieldset>
        <legend className="label">Who paid?</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((member) => (
            <Choice
              key={member.id}
              name="paid-by"
              checked={paidBy === member.id}
              onChange={() => setPaidBy(member.id)}
            >
              {nameOf(member.id, member.name)}
            </Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">How is it split?</legend>
        <div className="grid grid-cols-2 gap-2">
          <Choice
            name="mode"
            checked={mode === "equal"}
            onChange={() => setMode("equal")}
          >
            Equally
          </Choice>
          <Choice
            name="mode"
            checked={mode === "exact"}
            onChange={() => setMode("exact")}
          >
            By amount
          </Choice>
        </div>
        <ul className="mt-3 divide-y">
          {members.map((member) => (
            <li key={member.id}>
              {mode === "equal" ? (
                <label className="flex min-h-13 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={included.includes(member.id)}
                    onChange={(event) =>
                      setIncluded(
                        event.target.checked
                          ? [...included, member.id]
                          : included.filter((id) => id !== member.id),
                      )
                    }
                    className="size-5 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {nameOf(member.id, member.name)}
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(equal[member.id] ?? 0, currency)}
                  </span>
                </label>
              ) : (
                <label className="flex min-h-15 items-center gap-3">
                  <span className="min-w-0 flex-1 truncate">
                    {nameOf(member.id, member.name)}
                  </span>
                  <input
                    value={shares[member.id] ?? ""}
                    onChange={(event) =>
                      setShares({ ...shares, [member.id]: event.target.value })
                    }
                    inputMode={decimals(currency) ? "decimal" : "numeric"}
                    autoComplete="off"
                    placeholder={
                      member.id === takesRest ? toInput(left, currency) : "0"
                    }
                    className="field max-w-36 text-right tabular-nums"
                  />
                </label>
              )}
            </li>
          ))}
        </ul>
        {mode === "exact" && amount > 0 && (
          <p aria-live="polite" className="mt-2 text-sm font-medium">
            {badShare
              ? "One of the shares isn't a number."
              : remaining > 0
                ? `${formatMoney(remaining, currency)} left to split`
                : remaining < 0
                  ? `${formatMoney(-remaining, currency)} over the total`
                  : "Adds up to the total"}
          </p>
        )}
      </fieldset>
      <label className="block">
        <span className="label">Date</span>
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
          className="field appearance-none"
        />
      </label>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <Button size="lg" className="w-full" disabled={busy}>
        {busy ? "Saving…" : expense ? "Save changes" : "Add expense"}
      </Button>
      {onDelete && (
        <Button
          type="button"
          variant="danger"
          className="w-full"
          disabled={busy}
          onClick={() => (confirming ? run(onDelete) : setConfirming(true))}
        >
          {confirming ? "Tap again to delete for everyone" : "Delete expense"}
        </Button>
      )}
    </form>
  );
}
