"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, message } from "@/lib/api";
import { setMe } from "@/lib/device";
import { currencies } from "@/lib/money";
import { Button } from "./ui/button";

export function NewTrip() {
  const router = useRouter();
  const [friends, setFriends] = useState([""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const trip = await api("", "POST", {
        name: form.get("name"),
        currency: form.get("currency"),
        members: [
          form.get("you"),
          ...friends.filter((friend) => friend.trim()),
        ],
      });
      setMe(trip.id, trip.members[0].id);
      router.push(`/t/${trip.id}`);
    } catch (problem) {
      setError(message(problem));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={create} className="space-y-5">
      <h2 className="text-xl font-semibold">Start a trip</h2>
      <label className="block">
        <span className="label">Trip name</span>
        <input
          name="name"
          required
          maxLength={60}
          autoComplete="off"
          className="field"
        />
      </label>
      <label className="block">
        <span className="label">Your name</span>
        <input
          name="you"
          required
          maxLength={30}
          autoComplete="given-name"
          className="field"
        />
      </label>
      <fieldset>
        <legend className="label">Who else is on it?</legend>
        <div className="space-y-2">
          {friends.map((friend, index) => (
            <input
              key={index}
              aria-label={`Friend ${index + 1}`}
              value={friend}
              maxLength={30}
              autoComplete="off"
              className="field"
              onChange={(event) =>
                setFriends(
                  friends.map((old, i) =>
                    i === index ? event.target.value : old,
                  ),
                )
              }
            />
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          className="-ml-4 mt-1"
          disabled={friends.length >= 29}
          onClick={() => setFriends([...friends, ""])}
        >
          Add another person
        </Button>
      </fieldset>
      <label className="block">
        <span className="label">Currency</span>
        <select name="currency" defaultValue="INR" className="field">
          {currencies.map(([code, name]) => (
            <option key={code} value={code}>
              {name} ({code})
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <Button size="lg" className="w-full" disabled={busy}>
        {busy ? "Starting…" : "Start trip"}
      </Button>
    </form>
  );
}
