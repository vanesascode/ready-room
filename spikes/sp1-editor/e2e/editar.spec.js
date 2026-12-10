import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const original = readFileSync("fixtures/guion-ejemplo.md", "utf8");
const guardado = (page) => page.evaluate(() => localStorage.getItem("sp1-guion"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("guardar sin tocar nada devuelve el guion idéntico", async ({ page }) => {
  await page.click("#guardar");
  expect(await guardado(page)).toBe(original);
});

test("escribir en una pieza, guardar y recargar conserva todo lo demás", async ({ page }) => {
  const p = page.locator("p", { hasText: "Es **decidir" }).or(page.locator("p", { hasText: "Es decidir qué no se va a hacer" }));
  await p.first().click();
  await page.keyboard.press("End");
  await page.keyboard.type(" Añadido a mano.");
  await page.click("#guardar");
  const md = await guardado(page);
  expect(md).toContain("Añadido a mano.");
  expect(md.replace(" Añadido a mano.", "")).toBe(original);
  await page.reload();
  await expect(page.locator("#editor")).toContainText("Añadido a mano.");
  await page.click("#guardar");
  expect(await guardado(page)).toBe(md);
});

test("aplicar resaltado y negrita a mano se guarda como == y **", async ({ page }) => {
  const p = page.locator("p", { hasText: "Un monolito modular se despliega" });
  await p.click({ clickCount: 3 });
  await page.keyboard.press("Control+b");
  await page.keyboard.press("Control+Shift+h");
  await page.click("#guardar");
  const md = await guardado(page);
  expect(md).toMatch(/==\*\*Un monolito modular[^\n]*\*\*==|\*\*==Un monolito modular[^\n]*==\*\*/);
  await page.reload();
  await expect(page.locator("#editor mark", { hasText: "Un monolito modular" })).toBeVisible();
});

test("un enlace #ID se ve en el editor y su pieza de destino existe", async ({ page }) => {
  const enlace = page.locator('a[href="#B1"]').first();
  await expect(enlace).toBeVisible();
  const ids = await page.$$eval("h2", (hs) => hs.map((h) => h.textContent.split(" ")[0]));
  expect(ids).toContain("B1");
});

test("los botones de la barra aplican negrita y resaltado", async ({ page }) => {
  await page.locator("p", { hasText: "Un monolito modular se despliega" }).click({ clickCount: 3 });
  await page.click('[data-cmd="toggleBold"]');
  await page.click('[data-cmd="toggleHighlight"]');
  await page.click("#guardar");
  const md = await guardado(page);
  expect(md).toMatch(/==\*\*Un monolito modular[^\n]*\*\*==|\*\*==Un monolito modular[^\n]*==\*\*/);
});

test("el botón cita convierte un párrafo en cita (>) y se puede quitar", async ({ page }) => {
  await page.locator("p", { hasText: "Un monolito modular se despliega" }).click();
  await page.click('[data-cmd="toggleBlockquote"]');
  await page.click("#guardar");
  expect(await guardado(page)).toContain("> Un monolito modular se despliega");
  await page.click('[data-cmd="toggleBlockquote"]');
  await page.click("#guardar");
  expect(await guardado(page)).toBe(original);
});
