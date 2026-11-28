import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
  quiet: true,
});

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  throw new Error(
    "Configura JWT_SECRET y DATABASE_URL en el entorno del backend.",
  );
}

const production = process.env.NODE_ENV === "production";
if (
  production &&
  (process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET === "supersecreto123")
) {
  throw new Error(
    "JWT_SECRET debe tener al menos 32 caracteres aleatorios en producción.",
  );
}
if (production && !process.env.CORS_ORIGINS)
  throw new Error("Configura CORS_ORIGINS en producción.");
if (production && !/^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL))
  throw new Error("Producción requiere PostgreSQL.");

export const config = {
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
  production,
  jwtSecret: process.env.JWT_SECRET,
  corsOrigins: (
    process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
