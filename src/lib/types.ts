export type Member = { id: string; name: string };

export type Expense = {
  id: string;
  /** "payment" is someone paying another person back. */
  kind: "expense" | "payment";
  description: string;
  /** Whole minor units (paise, cents), so there are no rounding surprises. */
  amount: number;
  paidBy: string;
  splitMode: "equal" | "exact";
  /** Member id to the minor units that person owes. Adds up to `amount`. */
  splits: Record<string, number>;
  /** YYYY-MM-DD, as picked on the phone that added it. */
  date: string;
};

export type ExpenseInput = Omit<Expense, "id">;

export type Trip = {
  id: string;
  name: string;
  currency: string;
  members: Member[];
  expenses: Expense[];
};
