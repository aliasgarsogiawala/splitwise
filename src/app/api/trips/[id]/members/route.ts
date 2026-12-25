import { respond } from "@/lib/respond";
import { addMember } from "@/lib/trips";

export function POST(
  request: Request,
  { params }: RouteContext<"/api/trips/[id]/members">,
) {
  return respond(async () =>
    addMember((await params).id, await request.json()),
  );
}
