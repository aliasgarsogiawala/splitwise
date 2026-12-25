"use client";

import { useState } from "react";
import { message } from "@/lib/api";
import type { Trip } from "@/lib/types";
import { Button } from "./ui/button";

export function PeopleForm({
  trip,
  me,
  onPick,
  onAdd,
  onRemove,
}: {
  trip: Trip;
  me?: string;
  onPick: (id: string) => void;
  onAdd: (name: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (problem) {
      setError(message(problem));
    }
    setBusy(false);
  }

  const used = new Set(
    trip.expenses.flatMap((e) => [e.paidBy, ...Object.keys(e.splits)]),
  );

  return (
    <div className="space-y-5">
      <ul className="divide-y border-y">
        {trip.members.map((member) => (
          <li key={member.id} className="flex min-h-14 items-center gap-1">
            <span className="min-w-0 flex-1 truncate">{member.name}</span>
            {member.id === me ? (
              <span className="px-3 text-sm font-medium">You</span>
            ) : (
              <>
                {!used.has(member.id) && (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    aria-label={`Remove ${member.name}`}
                    onClick={() => run(() => onRemove(member.id))}
                  >
                    Remove
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`I'm ${member.name}`}
                  onClick={() => onPick(member.id)}
                >
                  That&apos;s me
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            await onAdd(name);
            setName("");
          });
        }}
      >
        <label htmlFor="new-person" className="label">
          Add someone
        </label>
        <div className="flex gap-2">
          <input
            id="new-person"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={30}
            autoComplete="off"
            className="field"
          />
          <Button className="h-12" disabled={busy}>
            Add
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        You can remove someone who isn&apos;t part of any expense yet.
      </p>
    </div>
  );
}
