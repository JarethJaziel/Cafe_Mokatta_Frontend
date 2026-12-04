import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { installMockApi } from '../mock-api';

const USE_API_MOCK = process.env.USE_API_MOCK === 'true';
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8080';
const PROD_API_ORIGIN = process.env.PROD_API_ORIGIN || 'https://mokattapi-production.up.railway.app';
const EMAIL = process.env.MOKATTA_EMAIL || 'qa@mokatta.com';
const PASSWORD = process.env.MOKATTA_PASSWORD || (USE_API_MOCK ? 'MokattaCiMock123!' : '');

function getScreenshotDir(): string {
  const dir = path.resolve(process.cwd(), 'test-results/screenshots');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function proxyProdApiToLocal(page: Page): Promise<void> {
  await page.route(`${PROD_API_ORIGIN}/api/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
          'access-control-allow-headers': '*',
        },
      });
      return;
    }

    const targetUrl = req.url().replace(PROD_API_ORIGIN, API_BASE_URL);
    const forwardHeaders = { ...req.headers() };
    delete forwardHeaders['host'];
    delete forwardHeaders['origin'];
    delete forwardHeaders['referer'];
    delete forwardHeaders['content-length'];

    const response = await page.request.fetch(targetUrl, {
      method: req.method(),
      headers: forwardHeaders,
      data: req.postDataBuffer() ?? undefined,
    });

    const respHeaders = { ...response.headers() };
    respHeaders['access-control-allow-origin'] = '*';
    respHeaders['access-control-allow-headers'] = '*';

    await route.fulfill({
      status: response.status(),
      headers: respHeaders,
      body: await response.body(),
    });
  });
}

async function loginAndGoToInventory(page: Page): Promise<void> {
  await page.goto('login');
  await page.locator('#email').fill(EMAIL);
  await page.locator('#password').fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.locator('a[routerlink="/inventory"]').click();
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();
  await expect(page.locator('tbody')).toContainText('Cafe en Grano Arabica');
}

test.describe('Suites E2E y UI Mokatta (AUT-UI-01 a AUT-UI-06)', () => {
  test.beforeEach(async ({ page }) => {
    if (USE_API_MOCK) {
      await installMockApi(page);
    } else {
      await proxyProdApiToLocal(page);
    }
  });

  test('AUT-UI-01: Acceso directo a /inventory sin sesion redirige a /login', async ({ page }) => {
    await page.goto('inventory');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Mokatta System')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-01-redirect-login.png'),
      fullPage: true,
    });
  });

  test('AUT-UI-02: Login en /login carga /dashboard y navega a /inventory con tabla poblada', async ({ page }) => {
    await loginAndGoToInventory(page);

    const rowCount = await page.locator('tbody tr').count();
    expect(rowCount).toBeGreaterThanOrEqual(10);

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-02-login-inventory.png'),
      fullPage: true,
    });
  });

  test('AUT-UI-03: Filtrado local en /inventory ejecuta 0 peticiones XHR adicionales (CP-0001/CON-04)', async ({ page }) => {
    await loginAndGoToInventory(page);

    let extraInventoryRequests = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/inventory')) {
        extraInventoryRequests++;
      }
    });

    const searchInput = page.locator('input[placeholder="Search inventory..."]');
    await searchInput.fill('Leche');
    await expect(page.locator('tbody tr')).toHaveCount(2);
    await expect(page.locator('tbody')).toContainText('Leche Entera');
    await expect(page.locator('tbody')).toContainText('Leche Deslactosada');

    await searchInput.fill('InsumoInexistenteXYZ');
    await expect(page.getByText('No matching supplies found.')).toBeVisible();

    await searchInput.fill('');
    await expect(page.locator('tbody tr')).toHaveCount(10);
    expect(extraInventoryRequests).toBe(0);

    await searchInput.fill('Leche');
    await expect(page.locator('tbody tr')).toHaveCount(2);

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-03-filtrado-local-0xhr.png'),
      fullPage: true,
    });
  });

  test('AUT-UI-04: Verificacion visual de alertas de escasez (Canela Molida, Matcha Ceremonial)', async ({ page }) => {
    await loginAndGoToInventory(page);

    const nextPageLink = page.locator('pagination-controls a:has-text("Sig")');
    await expect(nextPageLink).toBeVisible();
    await nextPageLink.click();

    const canelaRow = page.locator('tbody tr', { hasText: 'Canela Molida' });
    const matchaRow = page.locator('tbody tr', { hasText: 'Matcha Ceremonial' });

    await expect(canelaRow).toBeVisible();
    await expect(matchaRow).toBeVisible();
    await expect(canelaRow.locator('.badge')).toContainText(/Critical|Low/);
    await expect(matchaRow.locator('.badge')).toContainText(/Critical|Low/);

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-04-alerta-escasez.png'),
      fullPage: true,
    });
  });

  test('AUT-UI-05: Ajuste de stock con sobregiro via window.prompt captura toast de error e INC-0001', async ({ page }) => {
    await loginAndGoToInventory(page);

    const targetRow = page.locator('tbody tr', { hasText: 'Cafe en Grano Arabica' });
    await expect(targetRow).toBeVisible();

    let promptSeen = false;
    let promptMessage = '';
    page.once('dialog', async (dialog) => {
      promptSeen = true;
      promptMessage = dialog.message();
      expect(dialog.type()).toBe('prompt');
      await dialog.accept('9999');
    });

    await targetRow.locator('button[title="Subtract stock"]').click();

    const errorToast = page.locator('.swal2-popup');
    await expect(errorToast).toBeVisible({ timeout: 10000 });
    await expect(errorToast).toContainText('Error al ajustar stock');
    await expect(errorToast).toContainText('Cannot subtract more than current stock');
    expect(promptSeen).toBe(true);
    expect(promptMessage).toContain('subtract');

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-05-ajuste-sobregiro-inc0001.png'),
      fullPage: true,
    });
  });

  test('AUT-UI-06: Modulo POS /order agrega producto al carrito y calcula total visible en pantalla', async ({ page }) => {
    await loginAndGoToInventory(page);

    await page.locator('a[routerlink="/order"]').click();
    await expect(page).toHaveURL(/\/order/);
    await expect(page.getByRole('heading', { name: 'Order POS' })).toBeVisible();

    const firstCard = page.locator('.product-card').first();
    await expect(firstCard).toBeVisible();

    const productName = (await firstCard.locator('.fw-bold.text-dark').textContent())?.trim() || '';
    const productPriceText = (await firstCard.locator('.text-primary.fw-bold').textContent())?.trim() || '$0';
    const unitPrice = parseFloat(productPriceText.replace('$', ''));
    expect(unitPrice).toBeGreaterThan(0);

    await firstCard.locator('img.product-img').click();
    await expect(page.locator('.cart-item')).toHaveCount(1);
    await expect(page.locator('.cart-item')).toContainText(productName);

    const expectedTotal = `$${unitPrice.toFixed(2)}`;
    await expect(page.locator('.cart-container h4.text-primary')).toHaveText(expectedTotal);

    await page.screenshot({
      path: path.join(getScreenshotDir(), 'ui-06-pos-order-carrito.png'),
      fullPage: true,
    });
  });
});
