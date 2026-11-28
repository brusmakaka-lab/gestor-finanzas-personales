import { today } from "./format.js";

function textCell(value) {
  let text = String(value);
  // Las celdas de texto nunca deben interpretarse como fórmulas de Excel.
  if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function transactionsCsv(transactions) {
  const rows = [
    ["Fecha", "Título", "Categoría", "Tipo", "Monto"],
    ...transactions.map((transaction) => [
      transaction.date.slice(0, 10),
      transaction.title,
      transaction.category,
      transaction.type === "INCOME" ? "Ingreso" : "Gasto",
      transaction.amount.toFixed(2).replace(".", ","),
    ]),
  ];
  // BOM conserva acentos; sep= fuerza el separador sin depender de la región de Excel.
  return `\uFEFFsep=;\r\n${rows.map((row) => row.map(textCell).join(";")).join("\r\n")}\r\n`;
}

export function downloadTransactionsCsv(transactions) {
  const blob = new Blob([transactionsCsv(transactions)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `movimientos-${today()}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
