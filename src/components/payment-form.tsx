"use client";

import { useState } from "react";
import { message } from "@/lib/api";
import { parseMoney, toInput } from "@/lib/money";
import type { Transfer } from "@/lib/split";
import type { ExpenseInput, Trip } from "@/lib/types";
import { AmountField, today } from "./expense-form";
import { Button } from "./ui/button";

export function PaymentForm({
  trip,
  transfer,
  label,
  onSave,
  onDelete,
}: {
  trip: Trip;
  transfer: Transfer;
  label: string;
  onSave?: (input: ExpenseInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [text, setText] = useState(toInput(transfer.amount, trip.currency));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const amount = parseMoney(text, trip.currency);
    if (onSave && !amount) {
      return setError("Enter the amount as a number above zero.");
    }
    setBusy(true);
    setError("");
    try {
      if (onDelete) await onDelete();
      else {
        await onSave?.({
          kind: "payment",
          description: "Payment",
          amount: amount ?? 0,
          paidBy: transfer.from,
          splitMode: "exact",
          splits: { [transfer.to]: amount ?? 0 },
          date: today(),
        });
      }
    } catch (problem) {
      setError(message(problem));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-lg">{label}</p>
      {onSave && (
        <>
          <AmountField
            label="Amount paid"
            currency={trip.currency}
            value={text}
            onChange={setText}
          />
          <p className="text-sm text-muted-foreground">
            Kitty only keeps the record. Send the money yourselves, in cash or
            however you usually do.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <Button
        size="lg"
        variant={onDelete ? "danger" : "default"}
        className="w-full"
        disabled={busy}
      >
        {busy ? "Saving…" : onDelete ? "Delete payment" : "Record payment"}
      </Button>
    </form>
  );
}
