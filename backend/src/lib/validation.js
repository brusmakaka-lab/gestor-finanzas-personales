export const CATEGORIES = [
  "Comida",
  "Transporte",
  "Vivienda",
  "Ocio",
  "Salario",
  "Otros",
];
export const TYPES = ["INCOME", "EXPENSE"];

export function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

export function validateBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("Envía un objeto JSON válido.");
  }
}

export function transactionId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw badRequest("El identificador de la transacción no es válido.");
  }
  return Number(value);
}

export function transactionData(body, partial = false) {
  validateBody(body);
  const fields = ["title", "amount", "type", "category", "date"];
  if (Object.keys(body).some((key) => !fields.includes(key))) {
    throw badRequest("La solicitud contiene campos no permitidos.");
  }
  if (partial && Object.keys(body).length === 0)
    throw badRequest("No hay cambios para guardar.");
  const data = {};
  for (const field of fields) {
    if (partial && !Object.hasOwn(body, field)) continue;
    const value = body[field];
    if (field === "title") {
      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.trim().length > 100
      ) {
        throw badRequest("El título debe tener entre 1 y 100 caracteres.");
      }
      data.title = value.trim();
    } else if (field === "amount") {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value <= 0 ||
        value > 999999999 ||
        Math.abs(value * 100 - Math.round(value * 100)) > 0.00001
      ) {
        throw badRequest(
          "El monto debe ser positivo, de hasta 999.999.999 y con dos decimales como máximo.",
        );
      }
      data.amount = Math.round(value * 100) / 100;
    } else if (field === "type") {
      if (!TYPES.includes(value))
        throw badRequest("El tipo debe ser INCOME o EXPENSE.");
      data.type = value;
    } else if (field === "category") {
      if (!CATEGORIES.includes(value))
        throw badRequest("Selecciona una categoría válida.");
      data.category = value;
    } else {
      const validFormat =
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value);
      const parsed = validFormat
        ? new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value)
        : null;
      if (
        !parsed ||
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== value.slice(0, 10)
      ) {
        throw badRequest(
          "La fecha debe ser una fecha real en formato YYYY-MM-DD o ISO UTC.",
        );
      }
      data.date = parsed;
    }
  }
  return data;
}
