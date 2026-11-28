import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { backendRoot } from "../src/lib/database.js";

const directory = resolve(
  backendRoot,
  "prisma/migrations/20261128000000_init_postgresql",
);
if (existsSync(directory))
  throw new Error("La migración PostgreSQL ya existe; no se sobrescribe.");
const url = "postgresql://migration:offline@localhost:5432/finanzas";
const sql = execFileSync(
  process.execPath,
  [
    resolve(backendRoot, "node_modules/prisma/build/index.js"),
    "migrate",
    "diff",
    "--from-empty",
    "--to-schema-datamodel",
    "prisma/schema.prisma",
    "--script",
  ],
  {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    encoding: "utf8",
  },
);
mkdirSync(directory, { recursive: true });
writeFileSync(resolve(directory, "migration.sql"), sql);
writeFileSync(
  resolve(backendRoot, "prisma/migrations/migration_lock.toml"),
  'provider = "postgresql"\n',
);
console.log("Migración inicial de PostgreSQL generada desde los tres modelos.");
