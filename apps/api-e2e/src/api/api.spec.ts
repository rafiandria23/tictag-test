import axios from 'axios';

// Runs against a live API (see CLAUDE.md §5 Testing). Inspect every status instead of throwing.
const api = axios.create({ validateStatus: () => true });

const PREFIX = '/api/v1';
const PASSWORD = 'secret123';

const unique = (role: string) =>
  `e2e.${role}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@example.com`;

const signUp = async (role: 'staffs' | 'customers') => {
  const res = await api.post(`${PREFIX}/auth/${role}/sign-up`, {
    first_name: 'E2E',
    email: unique(role),
    password: PASSWORD,
  });

  expect(res.status).toBe(201);

  return res.data.data.access_token as string;
};

const auth = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});

describe('API', () => {
  it('should serve Swagger UI at /', async () => {
    const res = await api.get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
  });

  it('should reject a request without a token in the envelope', async () => {
    const res = await api.get(`${PREFIX}/products`);

    expect(res.status).toBe(401);
    expect(res.data).toMatchObject({
      success: false,
      data: { message: 'Authorization header is not found!' },
    });
  });

  it('should return the signed-in user without the password', async () => {
    const token = await signUp('customers');

    // Tokens expire (JWT_EXPIRES_IN); the guard rejects any without `exp`.
    const claims = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64url').toString(),
    );
    expect(claims.exp).toBeGreaterThan(Date.now() / 1000);

    const res = await api.get(`${PREFIX}/users/me`, auth(token));

    expect(res.status).toBe(200);
    expect(res.data.data).toMatchObject({ first_name: 'E2E' });
    expect(res.data.data).not.toHaveProperty('password');
  });

  it('should forbid customers from creating products', async () => {
    const token = await signUp('customers');

    const res = await api.post(
      `${PREFIX}/dashboard/products`,
      { name: 'Not allowed', description: 'Customers cannot create.' },
      auth(token),
    );

    expect(res.status).toBe(403);
    expect(res.data.success).toBe(false);
  });

  it.each(['/dashboard/products', '/dashboard/warranty-claims'])(
    'should forbid customers from reading staff route %s',
    async (path) => {
      const token = await signUp('customers');

      const res = await api.get(`${PREFIX}${path}`, auth(token));

      expect(res.status).toBe(403);
      expect(res.data.success).toBe(false);
    },
  );

  it('should take a warranty claim from filing to approval once', async () => {
    const staff = await signUp('staffs');
    const customer = await signUp('customers');
    const otherCustomer = await signUp('customers');

    const product = await api.post(
      `${PREFIX}/dashboard/products`,
      { name: 'E2E Phone', description: 'Created by api-e2e.' },
      auth(staff),
    );
    expect(product.status).toBe(201);

    const claim = await api.post(
      `${PREFIX}/warranty-claims`,
      {
        name: 'Cracked screen',
        description: 'The screen cracked on its own.',
        product: product.data.data._id,
      },
      auth(customer),
    );
    expect(claim.status).toBe(201);
    expect(claim.data.data.status).toBe('pending');
    const claimId = claim.data.data._id;

    const otherList = await api.get(
      `${PREFIX}/warranty-claims`,
      auth(otherCustomer),
    );
    expect(otherList.status).toBe(200);
    expect(otherList.data.metadata.total).toBe(0);

    const approve = () =>
      api.patch(
        `${PREFIX}/dashboard/warranty-claims/${claimId}/approve`,
        undefined,
        auth(staff),
      );

    expect((await approve()).status).toBe(200);

    const again = await approve();
    expect(again.status).toBe(422);
    expect(again.data.data.message).toBe('Warranty claim is already approved!');

    const read = await api.get(
      `${PREFIX}/warranty-claims/${claimId}`,
      auth(customer),
    );
    expect(read.status).toBe(200);
    expect(read.data.data.status).toBe('approved');

    // Customers see every status by default; staff default to pending.
    const ownList = await api.get(`${PREFIX}/warranty-claims`, auth(customer));
    expect(ownList.status).toBe(200);
    expect(ownList.data.metadata.total).toBe(1);
    expect(ownList.data.data[0]).toMatchObject({
      _id: claimId,
      status: 'approved',
    });

    const remove = await api.delete(
      `${PREFIX}/dashboard/products/${product.data.data._id}`,
      auth(staff),
    );
    expect(remove.status).toBe(422);
    expect(remove.data.data.message).toBe('Product has warranty claims!');

    // Filter values are matched literally; an invalid pattern used to 500.
    const search = await api.get(`${PREFIX}/products`, {
      ...auth(customer),
      params: { name: 'E2E Phone (' },
    });
    expect(search.status).toBe(200);
    expect(search.data.metadata.total).toBe(0);
  });
});
