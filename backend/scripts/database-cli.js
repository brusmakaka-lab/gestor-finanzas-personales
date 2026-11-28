import dotenv from "dotenv";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { backendRoot, databaseSettings } from "../src/lib/database.js";

dotenv.config({ path: resolve(backendRoot, ".env"), quiet: true });
const settings = databaseSettings(process.env.DATABASE_URL);
process.env.DATABASE_URL = settings.url;
process.env.DIRECT_URL ||= settings.url;
execFileSync(
  process.execPath,
  [
    resolve(backendRoot, "node_modules/prisma/build/index.js"),
    ...process.argv.slice(2),
    "--schema",
    settings.schema,
  ],
  {
    cwd: backendRoot,
    env: process.env,
    stdio: "inherit",
  },
);
