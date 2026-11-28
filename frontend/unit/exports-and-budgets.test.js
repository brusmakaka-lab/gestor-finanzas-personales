import { test } from "node:test";
import assert from "node:assert/strict";
import { transactionsCsv } from "../src/lib/csv.js";
import { budgetProgress } from "../src/lib/budgets.js";

const budget = { category: "Comida", month: 11, year: 2026, limitAmount: 100 };
const expense = {
  title: "Café",
  category: "Comida",
  date: "2026-11-01T00:00:00.000Z",
  type: "EXPENSE",
  amount: 80,
};

test("CSV: UTF-8 BOM, separador explícito, cinco columnas, acentos e importe numérico", () => {
  const csv = transactionsCsv([expense]);
  assert.deepEqual([...Buffer.from(csv).subarray(0, 3)], [239, 187, 191]);
  assert.equal(
    csv,
    '\uFEFFsep=;\r\n"Fecha";"Título";"Categoría";"Tipo";"Monto"\r\n"2026-11-01";"Café";"Comida";"Gasto";"80,00"\r\n',
  );
  assert.match(
    transactionsCsv([{ ...expense, type: "INCOME", amount: 12.34 }]),
    /"Ingreso";"12,34"/,
  );
});

test("CSV: escape de comillas, punto y coma y saltos de línea dentro de títulos", () => {
  assert.ok(
    transactionsCsv([
      { ...expense, title: 'Cena; "especial"\ncon amigos' },
    ]).includes('"Cena; ""especial""\ncon amigos"'),
  );
  assert.equal(
    transactionsCsv([]),
    '\uFEFFsep=;\r\n"Fecha";"Título";"Categoría";"Tipo";"Monto"\r\n',
  );
});

test("CSV: títulos con fórmulas se exportan como texto", () => {
  for (const title of [
    "=1+1",
    "+SUM(A1)",
    "-2+3",
    "@SUM(A1)",
    "  =HYPERLINK(A1)",
    "\t=1+1",
    "\r=1+1",
  ]) {
    assert.ok(transactionsCsv([{ ...expense, title }]).includes(`"'${title}"`));
  }
});

test("presupuestos: umbrales estrictos en 80%, 100% y sus valores adyacentes", () => {
  for (const [amount, status] of [
    [0, "normal"],
    [80, "normal"],
    [80.01, "warning"],
    [100, "warning"],
    [100.01, "exceeded"],
  ]) {
    const actual = budgetProgress(budget, [{ ...expense, amount }]);
    assert.equal(actual.status, status);
    assert.equal(actual.spent, amount);
  }
});

test("presupuestos: solo gastos de la categoría, mes y año elegidos; suma en centavos", () => {
  const items = [
    { ...expense, amount: 0.1 },
    { ...expense, amount: 0.2 },
    { ...expense, type: "INCOME", amount: 1000 },
    { ...expense, category: "Ocio" },
    { ...expense, date: "2026-10-31T23:59:59.999Z" },
    { ...expense, date: "2026-12-01T00:00:00.000Z" },
    { ...expense, date: "2025-11-01T00:00:00.000Z" },
  ];
  const actual = budgetProgress(budget, items);
  assert.equal(actual.spent, 0.3);
  assert.equal(actual.remaining, 99.7);
  assert.equal(budgetProgress(budget, []).percentage, 0);
});
