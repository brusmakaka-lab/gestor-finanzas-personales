import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

test("esquemas: PostgreSQL y SQLite mantienen los mismos modelos", () => {
  const models = (path) =>
    readFileSync(path, "utf8")
      .replace(/generator client\s*\{[^}]*\}/s, "")
      .replace(/datasource db\s*\{[^}]*\}/s, "")
      .trim();
  assert.equal(
    models("prisma/schema.prisma"),
    models("prisma-sqlite/schema.prisma"),
  );
});

function configResult(patch = {}) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      'const {config}=await import("./src/config.js"); console.log(JSON.stringify({host:config.host,port:config.port}));',
    ],
    {
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://test:offline@localhost:5432/test",
        DIRECT_URL: "postgresql://test:offline@localhost:5432/test",
        JWT_SECRET: "x".repeat(64),
        CORS_ORIGINS: "https://finanzas.example.com",
        HOST: "",
        PORT: "10000",
        ...patch,
      },
      encoding: "utf8",
    },
  );
}

test("producción: escucha en 0.0.0.0 y respeta PORT", () => {
  const result = configResult();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { host: "0.0.0.0", port: 10000 });
});

test("producción: rechaza SQLite, secreto de desarrollo y CORS ausente", () => {
  for (const patch of [
    { DATABASE_URL: "file:./dev.db" },
    { JWT_SECRET: "supersecreto123" },
    { CORS_ORIGINS: "" },
  ]) {
    assert.notEqual(configResult(patch).status, 0);
  }
});
