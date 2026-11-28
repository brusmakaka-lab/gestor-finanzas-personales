import { prisma } from "../lib/prisma.js";
import {
  badRequest,
  CATEGORIES,
  TYPES,
  transactionData,
  transactionId,
} from "../lib/validation.js";

export async function listTransactions(req, res) {
  const { category, type } = req.query;
  if (category !== undefined && !CATEGORIES.includes(category))
    throw badRequest("La categoría del filtro no es válida.");
  if (type !== undefined && !TYPES.includes(type))
    throw badRequest("El tipo del filtro no es válido.");
  const transactions = await prisma.transaction.findMany({
    where: {
      userId: req.user.id,
      ...(category && { category }),
      ...(type && { type }),
    },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  res.json(transactions);
}

export async function createTransaction(req, res) {
  const data = transactionData(req.body);
  const transaction = await prisma.transaction.create({
    data: { ...data, userId: req.user.id },
  });
  res.status(201).json(transaction);
}

export async function updateTransaction(req, res) {
  const id = transactionId(req.params.id);
  const data = transactionData(req.body, true);
  // El propietario forma parte de la escritura, sin una verificación separada vulnerable a carreras.
  const transaction = await prisma.transaction.update({
    where: { id, userId: req.user.id },
    data,
  });
  res.json(transaction);
}

export async function deleteTransaction(req, res) {
  const id = transactionId(req.params.id);
  await prisma.transaction.delete({ where: { id, userId: req.user.id } });
  res.status(204).end();
}
