import type { Page } from '@playwright/test';

const INITIAL_INGREDIENTS = [
  { id: 'ing-01', name: 'Cafe en Grano Arabica', quantity: 10.0, unit: 'kg', minStock: 2.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-02', name: 'Leche Entera', quantity: 20.0, unit: 'L', minStock: 5.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-03', name: 'Leche Deslactosada', quantity: 15.0, unit: 'L', minStock: 4.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-04', name: 'Jarabe Vainilla', quantity: 8.0, unit: 'L', minStock: 2.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-05', name: 'Cacao en Polvo', quantity: 6.0, unit: 'kg', minStock: 1.5, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-06', name: 'Azucar Morena', quantity: 12.0, unit: 'kg', minStock: 3.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-07', name: 'Vaso 12 oz', quantity: 120, unit: 'pcs', minStock: 30, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-08', name: 'Tapa Biodegradable', quantity: 110, unit: 'pcs', minStock: 25, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-09', name: 'Crema Batida', quantity: 9.0, unit: 'L', minStock: 2.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-10', name: 'Caramelo Salado', quantity: 4.0, unit: 'L', minStock: 1.0, active: true, lowStock: false, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-11', name: 'Canela Molida', quantity: 0.4, unit: 'kg', minStock: 2.0, active: true, lowStock: true, updatedAt: '2026-12-03T10:00:00Z' },
  { id: 'ing-12', name: 'Matcha Ceremonial', quantity: 1.5, unit: 'kg', minStock: 2.0, active: true, lowStock: true, updatedAt: '2026-12-03T10:00:00Z' },
];

const INLINE_COFFEE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="#6f4e37"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial" font-size="16">Mokatta</text></svg>'
  );

const PRODUCTS = [
  {
    id: 'prod-01',
    name: 'Latte Vainilla',
    description: 'Espresso doble con leche vaporizada',
    price: 65.0,
    categoryId: 'cat-01',
    categoryName: 'Bebidas Calientes',
    imageUrl: INLINE_COFFEE_SVG,
    available: true,
    active: true,
    createdAt: '2026-12-03T10:00:00Z',
  },
  {
    id: 'prod-02',
    name: 'Cold Brew Citrico',
    description: 'Extraccion en frio 18 horas',
    price: 72.0,
    categoryId: 'cat-02',
    categoryName: 'Bebidas Frias',
    imageUrl: INLINE_COFFEE_SVG,
    available: true,
    active: true,
    createdAt: '2026-12-03T10:00:00Z',
  },
];

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'access-control-allow-headers': '*',
  'content-type': 'application/json',
};

export async function installMockApi(page: Page): Promise<void> {
  const ingredients = INITIAL_INGREDIENTS.map((item) => ({ ...item }));

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const payload = req.postDataJSON() as { email?: string };
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJxYUBtb2thdHRhLmNvbSJ9.mockSig',
          tokenType: 'Bearer',
          user: {
            id: 'user-ci-01',
            name: 'QA CI Operador',
            email: payload?.email || 'qa@mokatta.com',
          },
        }),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/reports/today') {
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ totalSales: 1450.0, ordersCount: 18, avgOrderValue: 80.56 }),
      });
      return;
    }

    if (method === 'GET' && pathname.startsWith('/api/reports/')) {
      await route.fulfill({ status: 200, headers: CORS_HEADERS, body: JSON.stringify([]) });
      return;
    }

    if (method === 'GET' && pathname === '/api/orders') {
      await route.fulfill({ status: 200, headers: CORS_HEADERS, body: JSON.stringify([]) });
      return;
    }

    if (method === 'POST' && pathname === '/api/orders') {
      const body = req.postDataJSON() as { paymentMethod: string; items: { productId: string; quantity: number }[] };
      await route.fulfill({
        status: 201,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          id: 'order-ci-01',
          userId: 'user-ci-01',
          userEmail: 'qa@mokatta.com',
          paymentMethod: body.paymentMethod,
          subtotal: 65.0,
          total: 65.0,
          notes: '',
          createdAt: '2026-12-03T12:00:00Z',
          items: [],
        }),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/inventory') {
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify(ingredients.filter((i) => i.active)),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/inventory/low-stock') {
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify(ingredients.filter((i) => i.active && i.lowStock)),
      });
      return;
    }

    const adjustMatch = pathname.match(/^\/api\/inventory\/([^/]+)\/adjust$/);
    if (method === 'PATCH' && adjustMatch) {
      const id = adjustMatch[1];
      const item = ingredients.find((i) => i.id === id);
      const body = req.postDataJSON() as { type: 'ADD' | 'SUBTRACT'; amount: number };

      if (!item) {
        await route.fulfill({
          status: 400,
          headers: CORS_HEADERS,
          body: JSON.stringify({ status: 400, message: 'Ingredient not found' }),
        });
        return;
      }

      const nextQty = body.type === 'ADD' ? item.quantity + body.amount : item.quantity - body.amount;
      if (nextQty < 0) {
        await route.fulfill({
          status: 400,
          headers: CORS_HEADERS,
          body: JSON.stringify({ status: 400, message: 'Cannot subtract more than current stock' }),
        });
        return;
      }

      item.quantity = nextQty;
      item.lowStock = item.quantity <= item.minStock;
      await route.fulfill({ status: 200, headers: CORS_HEADERS, body: JSON.stringify(item) });
      return;
    }

    if (method === 'GET' && pathname === '/api/products') {
      await route.fulfill({ status: 200, headers: CORS_HEADERS, body: JSON.stringify(PRODUCTS) });
      return;
    }

    if (method === 'GET' && pathname === '/api/categories') {
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify([{ id: 'cat-01', name: 'Bebidas Calientes', active: true, createdAt: '2026-12-03T10:00:00Z' }]),
      });
      return;
    }

    await route.fulfill({ status: 200, headers: CORS_HEADERS, body: JSON.stringify({}) });
  });
}
