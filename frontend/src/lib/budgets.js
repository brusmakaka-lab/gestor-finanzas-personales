export function budgetProgress(budget, transactions) {
  const period = `${budget.year}-${String(budget.month).padStart(2, "0")}`;
  const spentCents = transactions.reduce(
    (sum, item) =>
      item.type === "EXPENSE" &&
      item.category === budget.category &&
      item.date.slice(0, 7) === period
        ? sum + Math.round(item.amount * 100)
        : sum,
    0,
  );
  const limitCents = Math.round(budget.limitAmount * 100);
  const percentage = (spentCents / limitCents) * 100;
  return {
    spent: spentCents / 100,
    remaining: (limitCents - spentCents) / 100,
    percentage,
    status:
      spentCents > limitCents
        ? "exceeded"
        : spentCents * 5 > limitCents * 4
          ? "warning"
          : "normal",
  };
}
