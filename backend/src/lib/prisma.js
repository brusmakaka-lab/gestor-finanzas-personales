import "../config.js";
import { createRequire } from "node:module";
import { databaseSettings } from "./database.js";

const settings = databaseSettings(process.env.DATABASE_URL);
const require = createRequire(import.meta.url);
const { PrismaClient } = require(`../../generated/${settings.provider}`);
export const prisma = new PrismaClient({ datasourceUrl: settings.url });
