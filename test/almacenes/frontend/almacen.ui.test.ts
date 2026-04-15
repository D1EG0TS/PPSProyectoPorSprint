import { test, expect } from "@playwright/test";

const WEB_URL = process.env.WEB_URL || "http://localhost:3000";
const TEST_EMAIL = "superadmin@exprooftecmx.tech";
const TEST_PASSWORD = "SuperAdmin123!";

async function login(page: any, email: string, password: string) {
  await page.goto(`${WEB_URL}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${WEB_URL}/dashboard`, { timeout: 15000 });
}

test.describe("Frontend - Módulo Almacén", () => {
  test("debería carregar la página de login", async ({ page }) => {
    await page.goto(`${WEB_URL}/login`);
    await expect(page.locator('input[name="email"]')).toBeVisible({
      timeout: 10000,
    });
  });

  test("debería navegar a /warehouse/locations con autenticación", async ({
    page,
  }) => {
    await login(page, TEST_EMAIL, TEST_PASSWORD);
    await page.goto(`${WEB_URL}/warehouse/locations`);
    await expect(page.locator("h1")).toBeVisible({ timeout: 15000 });
  });

  test("debería navegar a /warehouse/transfers con autenticación", async ({
    page,
  }) => {
    await login(page, TEST_EMAIL, TEST_PASSWORD);
    await page.goto(`${WEB_URL}/warehouse/transfers`);
    await expect(page.locator("h1")).toBeVisible({ timeout: 15000 });
  });
});
