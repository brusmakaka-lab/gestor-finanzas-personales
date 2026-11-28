import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const backendRoot = fileURLToPath(new URL("../../", import.meta.url));

export function databaseSettings(url) {
  if (typeof url !== "string") throw new Error("Configura DATABASE_URL.");
  if (url.startsWith("file:")) {
    const separator = url.indexOf("?");
    const filename = url.slice(5, separator === -1 ? undefined : separator);
    const options = separator === -1 ? "" : url.slice(separator);
    const absolutePath = resolve(backendRoot, "prisma", filename).replaceAll(
      "\\",
      "/",
    );
    return {
      provider: "sqlite",
      schema: "prisma-sqlite/schema.prisma",
      url: `file:${absolutePath}${options}`,
    };
  }
  if (/^postgres(?:ql)?:\/\//.test(url)) {
    return { provider: "postgresql", schema: "prisma/schema.prisma", url };
  }
  throw new Error("DATABASE_URL debe usar file:, postgresql:// o postgres://.");
}
