import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const email = `qa-${Date.now()}@example.com`;
const password = "PruebaSegura123!";
const screenshots = resolve("../work/qa");

test.afterAll(async () => {
  const { prisma } = await import("../../backend/src/lib/prisma.js");
  // Se borra exclusivamente la cuenta efímera creada por esta prueba.
  try {
    await prisma.user.deleteMany({ where: { email } });
  } finally {
    await prisma.$disconnect();
  }
});

test("flujo completo: registro, CRUD, filtros, persistencia, móvil y cierre de sesión", async ({
  page,
}) => {
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  await mkdir(screenshots, { recursive: true });
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Qué bueno verte" }),
  ).toBeVisible();
  await page.screenshot({
    path: resolve(screenshots, "login-desktop.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Crea una cuenta" }).click();
  await page.getByLabel("Tu nombre").fill("Lucía Demo");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Hola, Lucía." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Tu próximo paso: el primer movimiento",
    }),
  ).toBeVisible();

  const add = async (title, amount, type, category, date) => {
    await page.getByRole("button", { name: type, exact: true }).click();
    await page.getByLabel("Título", { exact: true }).fill(title);
    await page.getByLabel("Monto", { exact: false }).fill(amount);
    await page.getByLabel("Categoría", { exact: true }).selectOption(category);
    await page.getByLabel("Fecha", { exact: true }).fill(date);
    await page
      .getByRole("button", { name: "Agregar movimiento", exact: true })
      .click();
    await expect(
      page.getByRole("cell", {
        name: new RegExp(`^${title} (Ingreso|Gasto)$`),
      }),
    ).toBeVisible();
  };
  await add(
    "Salario de noviembre",
    "1250000",
    "Ingreso",
    "Salario",
    "2026-11-01",
  );
  await add(
    "Compra del supermercado",
    "84500",
    "Gasto",
    "Comida",
    "2026-11-21",
  );
  await add(
    "Alquiler de noviembre",
    "320000",
    "Gasto",
    "Vivienda",
    "2026-11-05",
  );
  await add(
    "Viajes en colectivo",
    "12800",
    "Gasto",
    "Transporte",
    "2026-11-22",
  );
  await add("Cena con amigos", "28500", "Gasto", "Ocio", "2026-11-20");

  const summary = page.getByRole("region", { name: "Resumen financiero" });
  await expect(summary).toContainText("804.200,00");
  await expect(
    page.getByRole("list", { name: "Detalle de gastos por categoría" }),
  ).toContainText("Vivienda");
  await page.screenshot({
    path: resolve(screenshots, "dashboard-desktop.png"),
    fullPage: true,
  });

  await page.getByLabel("Filtrar por tipo").selectOption("INCOME");
  await expect(
    page.getByRole("cell", {
      name: "Salario de noviembre Ingreso",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", {
      name: "Compra del supermercado Gasto",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(summary).toContainText("804.200,00");
  await page.getByLabel("Filtrar por tipo").selectOption("EXPENSE");
  await page.getByLabel("Filtrar por categoría").selectOption("Comida");
  await expect(
    page.getByRole("cell", {
      name: "Compra del supermercado Gasto",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", {
      name: "Alquiler de noviembre Gasto",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByLabel("Filtrar por tipo").selectOption("");
  await page.getByLabel("Filtrar por categoría").selectOption("");

  await page
    .getByRole("button", {
      name: "Editar Compra del supermercado",
      exact: true,
    })
    .click();
  await page.getByLabel("Monto", { exact: false }).fill("80000");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(summary).toContainText("808.700,00");
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(summary).toContainText("808.700,00");
  await page.getByLabel("Buscar movimientos").fill("sin coincidencias");
  await expect(
    page.getByRole("heading", { name: "No encontramos movimientos" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpiar filtros" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: resolve(screenshots, "dashboard-mobile.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page
    .getByRole("button", { name: "Eliminar Cena con amigos", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Cena con amigos Gasto", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Eliminar Cena con amigos", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Eliminar movimiento", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "Cena con amigos Gasto", exact: true }),
  ).toHaveCount(0);
  await expect(summary).toContainText("837.200,00");

  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta123");
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Correo o contraseña incorrectos.",
  );
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("cell", {
      name: "Compra del supermercado Gasto",
      exact: true,
    }),
  ).toBeVisible();
  expect(browserErrors).toEqual([]);
});
