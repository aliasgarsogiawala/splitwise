import { respond } from "@/lib/respond";
import { getTrip } from "@/lib/trips";

export function GET(_: Request, { params }: RouteContext<"/api/trips/[id]">) {
  return respond(async () => getTrip((await params).id));
}
