import { respond } from "@/lib/respond";
import { deleteExpense, saveExpense } from "@/lib/trips";

type Context = RouteContext<"/api/trips/[id]/expenses/[expenseId]">;

export function PUT(request: Request, { params }: Context) {
  return respond(async () => {
    const { id, expenseId } = await params;
    return saveExpense(id, expenseId, await request.json());
  });
}

export function DELETE(_: Request, { params }: Context) {
  return respond(async () => {
    const { id, expenseId } = await params;
    return deleteExpense(id, expenseId);
  });
}
