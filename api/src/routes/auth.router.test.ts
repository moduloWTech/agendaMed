import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import jwt from 'jsonwebtoken';
import { prisma } from '../DB/prisma.config';
import { UserRepository } from '../repositories/user.repository';
import { AuthUseCase } from '../usecases/auth.usecase';
import { AuthRouter } from './auth.router';

test('Android restaura a sessão com o usuário autenticado e recebe somente os dados do perfil', async () => {
  const secret = 'session-test-secret';
  const oldSecret = process.env.JWT_SECRET;
  const oldBilling = process.env.BILLING_ENABLED;
  const originalFindUnique = prisma.user.findUnique;
  process.env.JWT_SECRET = secret;
  process.env.BILLING_ENABLED = 'false';
  const app = Fastify();
  try {
    const user = {
      id: 'owner', tenantId: 'family', role: 'ADMIN', name: 'Titular', email: 'owner@example.invalid',
      phoneWhats: '0000000000', passwordHash: 'private-hash', darkMode: true,
      defaultIntensiveAlerts: false, defaultAlertAdvance: '15',
    };
    prisma.user.findUnique = (async ({ where }: { where: { id: string } }) =>
      where.id === user.id ? user : null) as unknown as typeof originalFindUnique;
    new AuthRouter(new AuthUseCase(new UserRepository())).register(app);

    const withoutToken = await app.inject('/api/auth/me');
    assert.equal(withoutToken.statusCode, 401);
    const expired = jwt.sign({ id: user.id }, secret, { expiresIn: -1 });
    const expiredSession = await app.inject({ url: '/api/auth/me', headers: { authorization: `Bearer ${expired}` } });
    assert.equal(expiredSession.statusCode, 401);

    const token = jwt.sign({ id: user.id, tenantId: 'old-family', role: 'CARE_GIVER' }, secret);
    const response = await app.inject({
      url: '/api/auth/me?id=another-user',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(response.statusCode, 200);
    const { passwordHash, ...profile } = user;
    assert.deepEqual(response.json(), profile);
  } finally {
    prisma.user.findUnique = originalFindUnique;
    await app.close();
    if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret;
    if (oldBilling === undefined) delete process.env.BILLING_ENABLED; else process.env.BILLING_ENABLED = oldBilling;
  }
});
