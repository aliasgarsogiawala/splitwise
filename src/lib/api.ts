import type { Trip } from "./types";

export async function api(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: unknown,
): Promise<Trip> {
  let response: Response;
  try {
    response = await fetch(`/api/trips${path}`, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error("No connection, so nothing was saved. Try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? "The server didn't answer. Try again.");
  }
  return data;
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}
