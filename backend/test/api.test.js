import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Una base aislada impide que las pruebas alteren los datos de desarrollo.
const workRoot = resolve("work");
mkdirSync(workRoot, { recursive: true });
const testDirectory = mkdtempSync(resolve(workRoot, "api-"));
const databasePath = resolve(testDirectory, "test.db");
writeFileSync(databasePath, "");
const postgresTestUrl = process.env.TEST_DATABASE_URL;
if (postgresTestUrl && !/^postgres(?:ql)?:\/\//.test(postgresTestUrl))
  throw new Error("TEST_DATABASE_URL requiere PostgreSQL.");
process.env.DATABASE_URL =
  postgresTestUrl || `file:${databasePath.replaceAll("\\", "/")}`;
process.env.DIRECT_URL = postgresTestUrl
  ? process.env.TEST_DATABASE_DIRECT_URL || postgresTestUrl
  : process.env.DATABASE_URL;
process.env.JWT_SECRET = "secreto-exclusivo-de-las-pruebas";
const { app } = await import("../src/app.js");
const { prisma } = await import("../src/lib/prisma.js");
const api = request(app);
let owner;
let other;
let expenseId;
let budgetId;

before(async () => {
  execFileSync(
    process.execPath,
    [
      "node_modules/prisma/build/index.js",
      "migrate",
      "deploy",
      "--schema",
      postgresTestUrl ? "prisma/schema.prisma" : "prisma-sqlite/schema.prisma",
    ],
    { env: process.env, stdio: "pipe" },
  );
  owner = (
    await api
      .post("/api/auth/register")
      .send({
        name: "Ana Prueba",
        email: " ANA@example.com ",
        password: "Contraseña123!",
      })
      .expect(201)
  ).body;
  other = (
    await api
      .post("/api/auth/register")
      .send({
        name: "Otro Usuario",
        email: "otro@example.com",
        password: "Contraseña123!",
      })
      .expect(201)
  ).body;
});

after(async () => {
  if (postgresTestUrl) {
    const ids = [owner?.user.id, other?.user.id].filter(Number.isInteger);
    if (ids.length)
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
  await prisma.$disconnect();
  const target = resolve(testDirectory);
  assert.ok(target.startsWith(`${workRoot}${sep}`));
  rmSync(target, { recursive: true, force: true });
});

const asOwner = () => ({ Authorization: `Bearer ${owner.token}` });
const asOther = () => ({ Authorization: `Bearer ${other.token}` });
const expense = {
  title: "Supermercado",
  amount: 1234.56,
  type: "EXPENSE",
  category: "Comida",
  date: "2026-11-20",
};

test("registro: normaliza correo, devuelve usuario seguro y guarda un hash bcrypt", async () => {
  assert.equal(owner.user.email, "ana@example.com");
  assert.equal(owner.user.password, undefined);
  assert.equal(
    jwt.verify(owner.token, process.env.JWT_SECRET).sub,
    String(owner.user.id),
  );
  const saved = await prisma.user.findUnique({ where: { id: owner.user.id } });
  assert.notEqual(saved.password, "Contraseña123!");
  assert.equal(await bcrypt.compare("Contraseña123!", saved.password), true);
  await api
    .post("/api/auth/register")
    .send({
      name: "Duplicado",
      email: "ANA@example.com",
      password: "Contraseña123!",
    })
    .expect(409);
});

test("autenticación: login, restauración de sesión y rechazo de credenciales incorrectas", async () => {
  const login = await api
    .post("/api/auth/login")
    .send({ email: "ANA@example.com", password: "Contraseña123!" })
    .expect(200);
  assert.equal(login.body.user.id, owner.user.id);
  assert.equal(login.body.user.password, undefined);
  const me = await api.get("/api/auth/me").set(asOwner()).expect(200);
  assert.equal(me.body.user.email, owner.user.email);
  await api
    .post("/api/auth/login")
    .send({ email: "ana@example.com", password: "incorrecta123" })
    .expect(401);
  await api
    .post("/api/auth/login")
    .send({ email: "inexistente@example.com", password: "incorrecta123" })
    .expect(401);
});

test("validación de registro: nombre, correo, contraseña y cuerpos JSON", async () => {
  for (const payload of [
    {},
    { name: "A", email: "a@example.com", password: "12345678" },
    { name: "Ana", email: "no-es-correo", password: "12345678" },
    { name: "Ana", email: "a@example.com", password: "corta" },
    { name: "Ana", email: "a@example.com", password: "á".repeat(37) },
    [],
  ]) {
    await api.post("/api/auth/register").send(payload).expect(400);
  }
  await api
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send("{invalido")
    .expect(400);
});

test("seguridad: token ausente, alterado y vencido", async () => {
  await api.get("/api/transactions").expect(401);
  await api.post("/api/transactions").send(expense).expect(401);
  await api
    .get("/api/transactions")
    .set("Authorization", "Bearer invalido")
    .expect(401);
  const expired = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(owner.user.id),
    expiresIn: -1,
  });
  await api
    .get("/api/transactions")
    .set("Authorization", `Bearer ${expired}`)
    .expect(401);
});

test("CRUD: crea movimientos del propietario y conserva importe y fecha", async () => {
  const created = await api
    .post("/api/transactions")
    .set(asOwner())
    .send(expense)
    .expect(201);
  expenseId = created.body.id;
  assert.equal(created.body.userId, owner.user.id);
  assert.equal(created.body.amount, expense.amount);
  assert.equal(created.body.date, "2026-11-20T00:00:00.000Z");
  await api
    .post("/api/transactions")
    .set(asOwner())
    .send({
      ...expense,
      title: "Salario",
      amount: 5000,
      type: "INCOME",
      category: "Salario",
      date: "2026-11-21",
    })
    .expect(201);
  await api
    .post("/api/transactions")
    .set(asOwner())
    .send({
      ...expense,
      title: "Transporte",
      amount: 70,
      category: "Transporte",
      date: "2026-11-22",
    })
    .expect(201);
});

test("listado: orden descendente, filtros combinados y usuario aislado", async () => {
  const all = await api.get("/api/transactions").set(asOwner()).expect(200);
  assert.equal(all.body.length, 3);
  assert.deepEqual(
    all.body.map((item) => item.title),
    ["Transporte", "Salario", "Supermercado"],
  );
  const filtered = await api
    .get("/api/transactions?type=EXPENSE&category=Comida")
    .set(asOwner())
    .expect(200);
  assert.equal(filtered.body.length, 1);
  assert.equal(filtered.body[0].id, expenseId);
  assert.equal(
    (await api.get("/api/transactions?type=INCOME").set(asOwner())).body.length,
    1,
  );
  assert.deepEqual(
    (await api.get("/api/transactions").set(asOther()).expect(200)).body,
    [],
  );
  await api.get("/api/transactions?type=INVALIDO").set(asOwner()).expect(400);
  await api.get("/api/transactions?category=Otra").set(asOwner()).expect(400);
});

test("validación de transacciones: importes, fechas reales y campos permitidos", async () => {
  for (const patch of [
    { amount: -1 },
    { amount: 0 },
    { amount: 1.234 },
    { amount: "5" },
    { amount: null },
    { amount: 1000000000 },
    { type: "otro" },
    { category: "Inválida" },
    { title: "   " },
    { date: "2026-02-30" },
    { date: "hoy" },
    { date: "" },
    { userId: other.user.id },
  ]) {
    await api
      .post("/api/transactions")
      .set(asOwner())
      .send({ ...expense, ...patch })
      .expect(400);
  }
  await api.post("/api/transactions").set(asOwner()).send({}).expect(400);
  await api
    .put(`/api/transactions/${expenseId}`)
    .set(asOwner())
    .send({})
    .expect(400);
  await api.delete("/api/transactions/abc").set(asOwner()).expect(400);
});

test("aislamiento: nadie puede editar o eliminar movimientos de otra cuenta", async () => {
  await api
    .put(`/api/transactions/${expenseId}`)
    .set(asOther())
    .send({ amount: 1 })
    .expect(404);
  await api.delete(`/api/transactions/${expenseId}`).set(asOther()).expect(404);
  const saved = await prisma.transaction.findUnique({
    where: { id: expenseId },
  });
  assert.equal(saved.amount, expense.amount);
});

test("edición y eliminación: respuestas y persistencia en SQLite", async () => {
  const updated = await api
    .put(`/api/transactions/${expenseId}`)
    .set(asOwner())
    .send({ title: "Compra semanal", amount: 1000.25 })
    .expect(200);
  assert.equal(updated.body.title, "Compra semanal");
  assert.equal(updated.body.category, "Comida");
  assert.equal(
    (await prisma.transaction.findUnique({ where: { id: expenseId } })).amount,
    1000.25,
  );
  await api.delete(`/api/transactions/${expenseId}`).set(asOwner()).expect(204);
  assert.equal(
    await prisma.transaction.findUnique({ where: { id: expenseId } }),
    null,
  );
  await api
    .put(`/api/transactions/${expenseId}`)
    .set(asOwner())
    .send({ title: "No existe" })
    .expect(404);
  await api.delete(`/api/transactions/${expenseId}`).set(asOwner()).expect(404);
});

test("API: health, 404 en JSON y CORS de desarrollo", async () => {
  assert.equal((await api.get("/api/health").expect(200)).body.status, "ok");
  assert.equal(
    (await api.get("/api/ready").expect(200)).body.database,
    "connected",
  );
  assert.equal(
    (await api.get("/api/no-existe").expect(404)).body.message,
    "Ruta no encontrada.",
  );
  const response = await api
    .get("/api/health")
    .set("Origin", "http://localhost:5173");
  assert.equal(
    response.headers["access-control-allow-origin"],
    "http://localhost:5173",
  );
  const foreign = await api
    .get("/api/health")
    .set("Origin", "https://otro-ejemplo.test");
  assert.equal(foreign.headers["access-control-allow-origin"], undefined);
});

const budgetInput = {
  category: "Comida",
  limitAmount: 15000.75,
  month: 2,
  year: 2025,
};

test("presupuestos: todas las rutas requieren sesión", async () => {
  await api.get("/api/budgets").expect(401);
  await api.post("/api/budgets").send(budgetInput).expect(401);
  await api.delete("/api/budgets/1").expect(401);
});

test("presupuestos: creación, unicidad por categoría/mes/usuario y persistencia", async () => {
  const created = await api
    .post("/api/budgets")
    .set(asOwner())
    .send(budgetInput)
    .expect(201);
  budgetId = created.body.id;
  assert.equal(created.body.userId, owner.user.id);
  assert.equal(created.body.limitAmount, 15000.75);
  assert.equal(
    (await prisma.budget.findUnique({ where: { id: budgetId } })).category,
    "Comida",
  );
  const duplicate = await api
    .post("/api/budgets")
    .set(asOwner())
    .send(budgetInput)
    .expect(409);
  assert.match(duplicate.body.message, /presupuesto/);
  await api.post("/api/budgets").set(asOther()).send(budgetInput).expect(201);
  await api
    .post("/api/budgets")
    .set(asOwner())
    .send({ ...budgetInput, month: 3 })
    .expect(201);
  await api
    .post("/api/budgets")
    .set(asOwner())
    .send({ ...budgetInput, year: 2024 })
    .expect(201);
});

test("presupuestos: filtros de mes/año, período predeterminado y aislamiento del listado", async () => {
  const filtered = await api
    .get("/api/budgets?month=2&year=2025")
    .set(asOwner())
    .expect(200);
  assert.equal(filtered.body.length, 1);
  assert.equal(filtered.body[0].id, budgetId);
  const others = await api
    .get("/api/budgets?month=2&year=2025")
    .set(asOther())
    .expect(200);
  assert.equal(others.body.length, 1);
  assert.notEqual(others.body[0].id, budgetId);
  const now = new Date();
  await api
    .post("/api/budgets")
    .set(asOwner())
    .send({
      ...budgetInput,
      category: "Otros",
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    })
    .expect(201);
  const current = await api.get("/api/budgets").set(asOwner()).expect(200);
  assert.ok(current.body.some((item) => item.category === "Otros"));
  assert.ok(
    current.body.every(
      (item) =>
        item.month === now.getMonth() + 1 && item.year === now.getFullYear(),
    ),
  );
});

test("presupuestos: validación de límites, períodos, categorías y asignación de propietario", async () => {
  for (const patch of [
    { limitAmount: 0 },
    { limitAmount: -1 },
    { limitAmount: 1.234 },
    { limitAmount: "100" },
    { limitAmount: null },
    { limitAmount: 1000000000 },
    { month: 0 },
    { month: 13 },
    { month: 1.5 },
    { month: "2" },
    { year: 1969 },
    { year: 10000 },
    { year: 2026.5 },
    { year: null },
    { category: "Inventada" },
    { userId: other.user.id },
  ]) {
    await api
      .post("/api/budgets")
      .set(asOwner())
      .send({ ...budgetInput, ...patch })
      .expect(400);
  }
  await api.post("/api/budgets").set(asOwner()).send({}).expect(400);
  await api.post("/api/budgets").set(asOwner()).send([]).expect(400);
  for (const query of [
    "month=13",
    "month=",
    "month=abc",
    "month=1.2",
    "month=2&month=3",
    "year=10000",
    "year=2026.5",
  ]) {
    await api.get(`/api/budgets?${query}`).set(asOwner()).expect(400);
  }
  await api.delete("/api/budgets/abc").set(asOwner()).expect(400);
  await api.delete("/api/budgets/0").set(asOwner()).expect(400);
});

test("presupuestos: borrado solo por el propietario sin afectar movimientos", async () => {
  await api.delete(`/api/budgets/${budgetId}`).set(asOther()).expect(404);
  assert.notEqual(
    await prisma.budget.findUnique({ where: { id: budgetId } }),
    null,
  );
  const count = await prisma.transaction.count({
    where: { userId: owner.user.id },
  });
  await api.delete(`/api/budgets/${budgetId}`).set(asOwner()).expect(204);
  assert.equal(
    await prisma.budget.findUnique({ where: { id: budgetId } }),
    null,
  );
  assert.equal(
    await prisma.transaction.count({ where: { userId: owner.user.id } }),
    count,
  );
  await api.delete(`/api/budgets/${budgetId}`).set(asOwner()).expect(404);
});
