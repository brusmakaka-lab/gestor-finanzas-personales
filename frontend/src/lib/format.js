export const CATEGORIES = [
  "Comida",
  "Transporte",
  "Vivienda",
  "Ocio",
  "Salario",
  "Otros",
];
const currency = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});
const shortDate = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export const money = (value) => currency.format(value);
export const formatDate = (value) => shortDate.format(new Date(value));
export function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
