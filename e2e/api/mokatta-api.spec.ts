import { expect, test, type APIRequestContext } from '@playwright/test';

const EMAIL = process.env.MOKATTA_EMAIL || 'qa@mokatta.com';
const PASSWORD = process.env.MOKATTA_PASSWORD || '';

test.describe('Suite 2 - Pruebas de APIs REST Mokatta (AUT-API-01 a AUT-API-12)', () => {
  let token = '';
  const createdIngredientIds: string[] = [];

  async function loginAsQa(request: APIRequestContext): Promise<string> {
    const res = await request.post('/api/auth/login', {
      data: { email: EMAIL, password: PASSWORD },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(typeof body.accessToken).toBe('string');
    return body.accessToken as string;
  }

  async function createSyntheticIngredient(
    request: APIRequestContext,
    authToken: string,
    suffix: string,
    quantity = 10.0,
    minStock = 2.0
  ) {
    const name = `AUTO_TEST_${suffix}_${Date.now()}`;
    const res = await request.post('/api/inventory', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        name,
        unit: 'kg',
        quantity,
        minStock,
      },
    });
    expect([200, 201]).toContain(res.status());
    const created = await res.json();
    createdIngredientIds.push(created.id);
    return created as { id: string; name: string; quantity: number; unit: string; minStock: number; active: boolean };
  }

  test.beforeAll(async ({ request }) => {
    token = await loginAsQa(request);
  });

  test.afterAll(async ({ request }) => {
    if (!token) return;
    for (const id of createdIngredientIds) {
      try {
        const getRes = await request.get(`/api/inventory/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (getRes.ok()) {
          const item = await getRes.json();
          if (item.active) {
            await request.patch(`/api/inventory/${id}/toggle-active`, {
              headers: { Authorization: `Bearer ${token}` },
            });
          }
        }
      } catch {
        // Ignorar errores de limpieza puntual para no enmascarar resultados
      }
    }
  });

  test('AUT-API-01: POST /api/auth/login valido retorna 200 y accessToken JWT', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { email: EMAIL, password: PASSWORD },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.accessToken).toBeTruthy();
    expect(body.accessToken.split('.').length).toBe(3);
    expect(body.user?.email).toBe(EMAIL);
  });

  test('AUT-API-02: POST /api/auth/login con contrasena invalida retorna 401 o 400', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { email: EMAIL, password: 'WrongPassword123!' },
    });
    expect([400, 401]).toContain(res.status());
  });

  test('AUT-API-03: GET /api/inventory sin token y con JWT alterado retorna 401 o 403 (CP-0008/CON-21)', async ({ request }) => {
    const noAuthRes = await request.get('/api/inventory');
    expect([401, 403]).toContain(noAuthRes.status());

    const parts = token.split('.');
    const tamperedSignature = parts[2].slice(0, -4) + 'XXXX';
    const tamperedJwt = `${parts[0]}.${parts[1]}.${tamperedSignature}`;

    const tamperedRes = await request.get('/api/inventory', {
      headers: { Authorization: `Bearer ${tamperedJwt}` },
    });
    expect([401, 403]).toContain(tamperedRes.status());
  });

  test('AUT-API-04: GET /api/inventory y /api/inventory/low-stock autenticados retornan datos semilla', async ({ request }) => {
    const invRes = await request.get('/api/inventory', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(invRes.status()).toBe(200);
    const items = await invRes.json();
    expect(Array.isArray(items)).toBe(true);
    const activeItems = items.filter((i: { active: boolean }) => i.active);
    expect(activeItems.length).toBeGreaterThanOrEqual(12);

    const lowRes = await request.get('/api/inventory/low-stock', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(lowRes.status()).toBe(200);
    const lowItems = await lowRes.json();
    expect(Array.isArray(lowItems)).toBe(true);
    expect(lowItems.length).toBeGreaterThanOrEqual(2);
  });

  test('AUT-API-05: Ciclo CRUD completo + ajuste ADD y SUBTRACT exacto a 0.00 (CON-07, CON-09/EC-30)', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'CRUD', 10.0, 2.0);

    const getRes = await request.get(`/api/inventory/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(getRes.status()).toBe(200);
    const fetched = await getRes.json();
    expect(fetched.name).toBe(created.name);

    const patchRes = await request.patch(`/api/inventory/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { minStock: 4.5 },
    });
    expect(patchRes.status()).toBe(200);
    const patched = await patchRes.json();
    expect(Number(patched.minStock)).toBe(4.5);
    expect(Number(patched.quantity)).toBe(10.0);

    const addRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'ADD', amount: 5.0 },
    });
    expect(addRes.status()).toBe(200);
    const afterAdd = await addRes.json();
    expect(Number(afterAdd.quantity)).toBe(15.0);

    const subRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'SUBTRACT', amount: 15.0 },
    });
    expect(subRes.status()).toBe(200);
    const afterSub = await subRes.json();
    expect(Number(afterSub.quantity)).toBe(0.0);
  });

  test('AUT-API-06: Sobregiro por 0.01 en PATCH /api/inventory/{id}/adjust retorna 400 y saldo intacto (CON-10/EC-31)', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'OVERDRAFT', 10.0, 2.0);

    const adjRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'SUBTRACT', amount: 10.01 },
    });
    expect(adjRes.status()).toBe(400);

    const getRes = await request.get(`/api/inventory/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(getRes.status()).toBe(200);
    const current = await getRes.json();
    expect(Number(current.quantity)).toBe(10.0);
  });

  test('AUT-API-07: Valores limite invalidos en POST /api/inventory (151 chars y quantity -0.01) retornan 400', async ({ request }) => {
    const longNameRes = await request.post('/api/inventory', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: 'A'.repeat(151),
        unit: 'kg',
        quantity: 5.0,
        minStock: 1.0,
      },
    });
    expect(longNameRes.status()).toBe(400);

    const negQtyRes = await request.post('/api/inventory', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: `AUTO_TEST_NEG_${Date.now()}`,
        unit: 'kg',
        quantity: -0.01,
        minStock: 1.0,
      },
    });
    expect(negQtyRes.status()).toBe(400);
  });

  test('AUT-API-08: Validacion decimal en PATCH /api/inventory/{id}/adjust (amount 0.00 y -1.00) retorna 400', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'DEC', 10.0, 2.0);

    const zeroRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'ADD', amount: 0.0 },
    });
    expect(zeroRes.status()).toBe(400);

    const negRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'ADD', amount: -1.0 },
    });
    expect(negRes.status()).toBe(400);
  });

  test('AUT-API-09: Orden POS POST /api/orders con producto real calcula total exacto y genera ticket PDF', async ({ request }) => {
    const prodRes = await request.get('/api/products', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(prodRes.status()).toBe(200);
    const products = await prodRes.json();
    const product = products.find((p: { active: boolean; available: boolean }) => p.active && p.available);
    expect(product).toBeTruthy();

    const qty = 2;
    const expectedTotal = Number((Number(product.price) * qty).toFixed(2));

    const orderRes = await request.post('/api/orders', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        paymentMethod: 'CASH',
        notes: 'Orden sintetica Playwright AUT-API-09',
        items: [{ productId: product.id, quantity: qty }],
      },
    });
    expect([200, 201]).toContain(orderRes.status());
    const order = await orderRes.json();
    expect(order.id).toBeTruthy();
    expect(Number(order.total)).toBe(expectedTotal);

    const pdfRes = await request.get(`/api/tickets/${order.id}/pdf`);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
  });

  test('AUT-API-10 (INC-0004): PATCH /api/inventory/{id} con name solo espacios ("     ") debe rechazarse con 400', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'BLANK_NAME', 10.0, 2.0);

    const patchRes = await request.patch(`/api/inventory/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: '      ',
        unit: 'kg',
        minStock: 2.0,
      },
    });
    if (patchRes.ok()) {
      await request.patch(`/api/inventory/${created.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { name: created.name },
      });
    }
    expect(patchRes.status()).toBe(400);
  });

  test('AUT-API-11 (INC-0005): Re-crear insumo con nombre de insumo inactivo debe retornar 400 o 409', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'DUP_INACTIVE', 10.0, 2.0);

    const toggleRes = await request.patch(`/api/inventory/${created.id}/toggle-active`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect([200, 204]).toContain(toggleRes.status());

    const dupRes = await request.post('/api/inventory', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        name: created.name,
        unit: 'kg',
        quantity: 5.0,
        minStock: 1.0,
      },
    });
    expect([400, 409]).toContain(dupRes.status());
  });

  test('AUT-API-12 (INC-0003): Mensaje de error por sobregiro debe informar el saldo actual', async ({ request }) => {
    const created = await createSyntheticIngredient(request, token, 'MSG_BAL', 10.0, 2.0);

    const adjRes = await request.patch(`/api/inventory/${created.id}/adjust`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { type: 'SUBTRACT', amount: 10.01 },
    });
    expect(adjRes.status()).toBe(400);
    const bodyText = await adjRes.text();
    expect(bodyText).toContain('10');
  });
});
