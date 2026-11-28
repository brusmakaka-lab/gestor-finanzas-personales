import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import dotenv from "dotenv";
import { databaseSettings } from "../src/lib/database.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const envPath = resolve(root, ".env");
if (!existsSync(envPath)) copyFileSync(resolve(root, ".env.example"), envPath);
dotenv.config({ path: envPath, quiet: true });
const url = process.env.DATABASE_URL;
const settings = databaseSettings(url);
process.env.DATABASE_URL = settings.url;
process.env.DIRECT_URL ||= settings.url;
if (settings.provider === "sqlite") {
  const databasePath = settings.url.slice(5).split("?")[0];
  mkdirSync(dirname(databasePath), { recursive: true });
  // Prisma en Windows puede fallar al inspeccionar un SQLite aún inexistente.
  if (!existsSync(databasePath)) writeFileSync(databasePath, "");
}
const cli = resolve(root, "node_modules/prisma/build/index.js");
execFileSync(
  process.execPath,
  [cli, "migrate", "deploy", "--schema", settings.schema],
  {
    cwd: root,
    stdio: "inherit",
  },
);
execFileSync(process.execPath, [cli, "generate", "--schema", settings.schema], {
  cwd: root,
  stdio: "inherit",
});
console.log("Base de datos y cliente Prisma listos.");
