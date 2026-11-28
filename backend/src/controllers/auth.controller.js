import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { badRequest, validateBody } from "../lib/validation.js";

export const publicUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
};

function session(user) {
  const token = jwt.sign({}, config.jwtSecret, {
    subject: String(user.id),
    algorithm: "HS256",
    expiresIn: "7d",
  });
  return { token, user };
}

function credentials(body) {
  validateBody(body);
  if (
    typeof body.email !== "string" ||
    body.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
  ) {
    throw badRequest("Ingresa un correo electrónico válido.");
  }
  if (
    typeof body.password !== "string" ||
    body.password.length < 8 ||
    Buffer.byteLength(body.password, "utf8") > 72
  ) {
    throw badRequest(
      "La contraseña debe tener al menos 8 caracteres y no superar 72 bytes.",
    );
  }
  return { email: body.email.trim().toLowerCase(), password: body.password };
}

export async function register(req, res) {
  const { email, password } = credentials(req.body);
  if (
    typeof req.body.name !== "string" ||
    req.body.name.trim().length < 2 ||
    req.body.name.trim().length > 80
  ) {
    throw badRequest("El nombre debe tener entre 2 y 80 caracteres.");
  }
  const user = await prisma.user.create({
    data: {
      name: req.body.name.trim(),
      email,
      password: await bcrypt.hash(password, 12),
    },
    select: publicUser,
  });
  res.status(201).json(session(user));
}

export async function login(req, res) {
  const { email, password } = credentials(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res
      .status(401)
      .json({ message: "Correo o contraseña incorrectos." });
  }
  const { password: passwordHash, ...safeUser } = user;
  res.json(session(safeUser));
}

export function me(req, res) {
  res.json({ user: req.user });
}
