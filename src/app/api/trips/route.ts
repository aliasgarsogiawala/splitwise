import { respond } from "@/lib/respond";
import { createTrip } from "@/lib/trips";

export function POST(request: Request) {
  return respond(async () => createTrip(await request.json()));
}
