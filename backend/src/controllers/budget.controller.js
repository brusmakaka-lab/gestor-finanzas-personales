import { prisma } from "../lib/prisma.js";
import { badRequest, CATEGORIES, validateBody } from "../lib/validation.js";

function validatePeriod(month, year) {
  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 1970 ||
    year > 9999
  ) {
    throw badRequest("Indica un mes entre 1 y 12 y un año entre 1970 y 9999.");
  }
  return { month, year };
}

export async function listBudgets(req, res) {
  const now = new Date();
  for (const key of ["month", "year"]) {
    if (
      req.query[key] !== undefined &&
      (typeof req.query[key] !== "string" || !/^\d+$/.test(req.query[key]))
    ) {
      throw badRequest("El mes y el año del filtro deben ser números enteros.");
    }
  }
  const period = validatePeriod(
    req.query.month === undefined
      ? now.getMonth() + 1
      : Number(req.query.month),
    req.query.year === undefined ? now.getFullYear() : Number(req.query.year),
  );
  const budgets = await prisma.budget.findMany({
    where: { userId: req.user.id, ...period },
    orderBy: { category: "asc" },
  });
  res.json(budgets);
}

export async function createBudget(req, res) {
  validateBody(req.body);
  const allowed = ["category", "limitAmount", "month", "year"];
  if (Object.keys(req.body).some((key) => !allowed.includes(key))) {
    throw badRequest("La solicitud contiene campos no permitidos.");
  }
  const { category, limitAmount, month, year } = req.body;
  if (!CATEGORIES.includes(category))
    throw badRequest("Selecciona una categoría válida.");
  const period = validatePeriod(month, year);
  if (
    typeof limitAmount !== "number" ||
    !Number.isFinite(limitAmount) ||
    limitAmount <= 0 ||
    limitAmount > 999999999 ||
    Math.abs(limitAmount * 100 - Math.round(limitAmount * 100)) >
      Number.EPSILON * Math.max(1, limitAmount * 100) * 4
  ) {
    throw badRequest(
      "El límite debe ser positivo, de hasta 999.999.999 y con dos decimales como máximo.",
    );
  }
  try {
    const budget = await prisma.budget.create({
      data: {
        category,
        limitAmount: Math.round(limitAmount * 100) / 100,
        ...period,
        userId: req.user.id,
      },
    });
    res.status(201).json(budget);
  } catch (error) {
    if (error.code === "P2002")
      return res
        .status(409)
        .json({
          message:
            "Ya existe un presupuesto para esa categoría en el mes seleccionado.",
        });
    throw error;
  }
}

export async function deleteBudget(req, res) {
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
    throw badRequest("El identificador del presupuesto no es válido.");
  }
  const result = await prisma.budget.deleteMany({
    where: { id, userId: req.user.id },
  });
  if (!result.count)
    return res.status(404).json({ message: "Presupuesto no encontrado." });
  res.status(204).end();
}
