import { manifestResponse } from "@/lib/manifest";
import { getTrip } from "@/lib/trips";

/**
 * Each trip has its own manifest so that adding it to the home screen opens
 * that trip. An iPhone home-screen app can't see what Safari remembered.
 */
export async function GET(
  _: Request,
  { params }: RouteContext<"/t/[id]/app.webmanifest">,
) {
  const trip = await getTrip((await params).id);
  if (!trip) return new Response("Not found", { status: 404 });
  return manifestResponse(trip.name, `/t/${trip.id}`);
}
