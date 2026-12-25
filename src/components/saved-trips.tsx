"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSavedTrips } from "@/lib/device";

export function SavedTrips() {
  const trips = useSavedTrips();
  if (!trips.length) return null;
  return (
    <section className="mb-10">
      <h2 className="mb-2 text-xl font-semibold">Your trips</h2>
      <ul className="divide-y border-y">
        {trips.map((trip) => (
          <li key={trip.id}>
            <Link
              href={`/t/${trip.id}`}
              className="flex min-h-14 items-center justify-between gap-3 font-medium"
            >
              <span className="min-w-0 truncate">{trip.name}</span>
              <ChevronRight
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
