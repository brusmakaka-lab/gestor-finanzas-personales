import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import dotenv from "dotenv";

const root = fileURLToPath(new URL("../", import.meta.url));
const envPath = resolve(root, ".env");
if (!existsSync(envPath)) copyFileSync(resolve(root, ".env.example"), envPath);
dotenv.config({ path: envPath, quiet: true });
const url = process.env.DATABASE_URL;
if (url?.startsWith("file:")) {
  const databasePath = resolve(root, "prisma", url.slice(5));
  mkdirSync(dirname(databasePath), { recursive: true });
  // Prisma en Windows puede fallar al inspeccionar un SQLite aún inexistente.
  if (!existsSync(databasePath)) writeFileSync(databasePath, "");
}
const cli = resolve(root, "node_modules/prisma/build/index.js");
execFileSync(process.execPath, [cli, "migrate", "deploy"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync(process.execPath, [cli, "generate"], {
  cwd: root,
  stdio: "inherit",
});
console.log("Base de datos y cliente Prisma listos.");
