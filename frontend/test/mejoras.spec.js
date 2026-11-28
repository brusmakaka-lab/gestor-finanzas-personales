import { test, expect } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const email = `qa-mejoras-${Date.now()}@example.com`;
const screenshots = resolve("../work/qa");

test.afterAll(async () => {
  const { prisma } = await import("../../backend/src/lib/prisma.js");
  try {
    await prisma.user.deleteMany({ where: { email } });
  } finally {
    await prisma.$disconnect();
  }
});

test("presupuestos por mes, alertas actualizadas, CSV filtrado y tema oscuro persistente", async ({
  page,
}) => {
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  await mkdir(screenshots, { recursive: true });
  await page.goto("/register");
  await page.getByLabel("Tu nombre").fill("Prueba Mejoras");
  await page.getByLabel("Correo electrónico").fill(email);
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("MejorasSeguras123!");
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const token = await page.evaluate(() =>
    localStorage.getItem("finanzas.token.v1"),
  );
  for (const item of [
    {
      title: 'Café; "especial"',
      amount: 80,
      type: "EXPENSE",
      category: "Comida",
      date: "2026-11-20",
    },
    {
      title: "Fuera del mes",
      amount: 9000,
      type: "EXPENSE",
      category: "Comida",
      date: "2026-10-31",
    },
    {
      title: "Ingreso de Comida",
      amount: 500,
      type: "INCOME",
      category: "Comida",
      date: "2026-11-21",
    },
    {
      title: "Cena de ocio",
      amount: 20,
      type: "EXPENSE",
      category: "Ocio",
      date: "2026-11-21",
    },
  ]) {
    const response = await page.request.post(
      "http://127.0.0.1:4000/api/transactions",
      { headers: { Authorization: `Bearer ${token}` }, data: item },
    );
    expect(response.status()).toBe(201);
  }
  await page.reload();
  await page.getByLabel("Mes de los presupuestos").fill("2026-11");
  const section = page.getByRole("region", { name: "Presupuestos del Mes" });
  await section.getByLabel("Categoría del presupuesto").selectOption("Comida");
  await section.getByLabel("Límite mensual (ARS)").fill("100");
  await section
    .getByRole("button", { name: "Crear presupuesto", exact: true })
    .click();
  const card = page.getByRole("article", {
    name: "Presupuesto de Comida",
    exact: true,
  });
  await expect(card).toHaveAttribute("data-budget-status", "normal");
  await expect(card.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "80",
  );
  await expect(card).toContainText("20,00");

  await page.getByLabel("Título", { exact: true }).fill("Compra extra");
  await page.getByLabel("Monto", { exact: false }).fill("0.01");
  await page.getByLabel("Categoría", { exact: true }).selectOption("Comida");
  await page.getByLabel("Fecha", { exact: true }).fill("2026-11-22");
  await page
    .getByRole("button", { name: "Agregar movimiento", exact: true })
    .click();
  await expect(card).toHaveAttribute("data-budget-status", "warning");
  await expect(card).toContainText("80,01% utilizado");
  await page
    .getByRole("button", { name: 'Editar Café; "especial"', exact: true })
    .click();
  await page.getByLabel("Monto", { exact: false }).fill("100");
  await page
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await expect(card).toHaveAttribute("data-budget-status", "exceeded");
  await expect(card.getByRole("alert")).toContainText("Límite superado");
  await expect(card.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await page.screenshot({
    path: resolve(screenshots, "mejoras-claro.png"),
    fullPage: true,
  });

  await page
    .getByRole("button", { name: "Activar modo oscuro", exact: true })
    .click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(
    await page.evaluate(() => localStorage.getItem("finanzas.theme.v1")),
  ).toBe("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByLabel("Mes de los presupuestos").fill("2026-11");
  await expect(card).toHaveAttribute("data-budget-status", "exceeded");
  await page.screenshot({
    path: resolve(screenshots, "mejoras-oscuro.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: 'Eliminar Café; "especial"', exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const dialogBackground = await dialog.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  expect(dialogBackground).not.toBe("rgb(255, 255, 255)");
  await page.screenshot({
    path: resolve(screenshots, "modal-oscuro.png"),
    fullPage: true,
  });
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();

  await page.getByLabel("Filtrar por tipo").selectOption("EXPENSE");
  await page.getByLabel("Filtrar por categoría").selectOption("Comida");
  await page.getByLabel("Buscar movimientos").fill("Café");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar CSV", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^movimientos-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const csvPath = resolve(screenshots, "movimientos-filtrados.csv");
  await download.saveAs(csvPath);
  const csv = await readFile(csvPath);
  expect([...csv.subarray(0, 3)]).toEqual([239, 187, 191]);
  expect(csv.toString("utf8")).toBe(
    '\uFEFFsep=;\r\n"Fecha";"Título";"Categoría";"Tipo";"Monto"\r\n"2026-11-20";"Café; ""especial""";"Comida";"Gasto";"100,00"\r\n',
  );
  await page.getByLabel("Buscar movimientos").fill("no existe");
  await expect(
    page.getByRole("button", { name: "Exportar CSV", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Limpiar filtros", exact: true })
    .click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: resolve(screenshots, "mejoras-movil-oscuro.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByLabel("Mes de los presupuestos").fill("2026-10");
  await expect(card).toHaveCount(0);
  await page.getByLabel("Mes de los presupuestos").fill("2026-11");
  await expect(card).toBeVisible();
  await card
    .getByRole("button", {
      name: "Eliminar presupuesto de Comida",
      exact: true,
    })
    .click();
  await card
    .getByRole("button", { name: "Confirmar eliminación", exact: true })
    .click();
  await expect(card).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: 'Café; "especial" Gasto', exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Activar modo claro", exact: true })
    .click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  expect(browserErrors).toEqual([]);
});
