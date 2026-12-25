"use client";

import { useSyncExternalStore } from "react";

// What this phone remembers: which trips it has opened, and who its owner is
// in each one. Nothing here is needed to open a trip from its link.

const listeners = new Set<() => void>();

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked or full. The app still works, it just won't remember.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function useStored(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => undefined,
  );
}

/** `undefined` until the page has loaded, then the member id or null. */
export function useMe(tripId: string) {
  return useStored(`kitty:me:${tripId}`);
}

export function setMe(tripId: string, memberId: string) {
  write(`kitty:me:${tripId}`, memberId);
}

export type SavedTrip = { id: string; name: string };

function parseTrips(raw: string | null | undefined): SavedTrip[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function useSavedTrips() {
  return parseTrips(useStored("kitty:trips"));
}

export function rememberTrip({ id, name }: SavedTrip) {
  const others = parseTrips(read("kitty:trips")).filter((t) => t.id !== id);
  write("kitty:trips", JSON.stringify([{ id, name }, ...others].slice(0, 30)));
}
