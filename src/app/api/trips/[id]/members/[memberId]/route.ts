import { respond } from "@/lib/respond";
import { removeMember } from "@/lib/trips";

export function DELETE(
  _: Request,
  { params }: RouteContext<"/api/trips/[id]/members/[memberId]">,
) {
  return respond(async () => {
    const { id, memberId } = await params;
    return removeMember(id, memberId);
  });
}
