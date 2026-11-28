import express from "express";
import cors from "cors";
import { config } from "./config.js";
import authRoutes from "./routes/auth.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import budgetRoutes from "./routes/budget.routes.js";

export const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "16kb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.get("/api/ready", async (_req, res) => {
  const { prisma } = await import("./lib/prisma.js");
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});
app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);
app.use((_req, res) =>
  res.status(404).json({ message: "Ruta no encontrada." }),
);
app.use((error, _req, res, _next) => {
  if (error.code === "P2002")
    return res
      .status(409)
      .json({ message: "Ya existe una cuenta con ese correo." });
  if (error.code === "P2025")
    return res.status(404).json({ message: "Transacción no encontrada." });
  if (error.type === "entity.parse.failed")
    return res
      .status(400)
      .json({ message: "El JSON de la solicitud no es válido." });
  if (error.type === "entity.too.large")
    return res
      .status(413)
      .json({ message: "La solicitud es demasiado grande." });
  const status = error.status === 400 ? 400 : 500;
  if (status === 500) console.error("Error en la API:", error);
  res.status(status).json({
    message:
      status === 500
        ? "Ocurrió un error interno. Intenta nuevamente."
        : error.message,
  });
});
