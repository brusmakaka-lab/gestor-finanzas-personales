import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { publicUser } from "../controllers/auth.controller.js";

export async function authMiddleware(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || "");
  if (!match) return res.status(401).json({ message: "Debes iniciar sesión." });
  let payload;
  try {
    payload = jwt.verify(match[1], config.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return res
      .status(401)
      .json({
        message: "Tu sesión venció o no es válida. Inicia sesión nuevamente.",
      });
  }
  const id = Number(payload.sub);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(401).json({ message: "La sesión no es válida." });
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUser,
  });
  if (!user)
    return res
      .status(401)
      .json({ message: "La cuenta ya no está disponible." });
  req.user = user;
  next();
}
