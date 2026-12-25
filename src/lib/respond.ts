import "server-only";
import { TripError } from "./trips";
import type { Trip } from "./types";

/** Runs a trip operation and turns the result, or the problem, into JSON. */
export async function respond(run: () => Promise<Trip | null>) {
  try {
    const trip = await run();
    if (!trip) throw new TripError("This trip doesn't exist.", 404);
    return Response.json(trip, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof TripError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "That request isn't valid." },
        { status: 400 },
      );
    }
    console.error(error);
    return Response.json(
      { error: "The server couldn't do that. Try again in a moment." },
      { status: 500 },
    );
  }
}
