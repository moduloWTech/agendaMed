import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authMiddleware } from '../middlewares/auth.middleware';
import { prisma } from '../DB/prisma.config';
import { BillingService, billingService } from './service';
import { BillingError, enabled, verifySignature } from './policy';
import { MercadoPagoRequestError } from './mercadopago';

export function registerBillingRoutes(app: FastifyInstance, service: BillingService = billingService, authenticate = authMiddleware) {
  app.register(async scoped => {
    scoped.addHook('preHandler', authenticate);
    scoped.setErrorHandler((error, request, reply) => {
      if (error instanceof MercadoPagoRequestError) {
        request.log.warn({
          operation: error.operation,
          providerStatus: error.providerStatus,
          providerRequestId: error.providerRequestId,
        }, 'Mercado Pago rejeitou a operação de assinatura');
      }
      if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
      if (error instanceof z.ZodError) return reply.status(400).send({ error: error.issues[0].message });
      request.log.error({ message: 'Falha na operação de assinatura' });
      return reply.status(503).send({ error: 'Não foi possível atualizar sua assinatura. Tente novamente.' });
    });
    scoped.get('/api/billing/status', async (request: any) => service.status(request.user.tenantId));
    for (const action of ['checkout', 'sync', 'cancel'] as const) {
      scoped.post(`/api/billing/${action}`, async (request: any) => {
        if (request.user.role !== 'ADMIN') throw new BillingError('Apenas administradores podem gerenciar a assinatura.', 403, 'FORBIDDEN');
        const tenantId = request.user.tenantId;
        if (action === 'checkout') {
          const user = await prisma.user.findUniqueOrThrow({ where: { id: request.user.id } });
          const email = z.email('Cadastre um e-mail válido no seu perfil antes de assinar.').parse(user.email);
          return service.checkout(tenantId, email);
        }
        if (action === 'sync') await service.sync(tenantId);
        else await service.cancel(tenantId);
        return service.status(tenantId);
      });
    }
  });
  app.post('/api/billing/webhook', { bodyLimit: 65536 }, async (request, reply) => {
    if (!enabled()) return reply.status(503).send({ error: 'Assinaturas desativadas.' });
    const query = request.query as Record<string, string>;
    const body = request.body as { type?: string; data?: { id?: string | number } };
    const id = query['data.id'];
    const signature = request.headers['x-signature'];
    const requestId = request.headers['x-request-id'];
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/i.test(id) || typeof signature !== 'string' || typeof requestId !== 'string' || !verifySignature(id, requestId, signature, process.env.MP_WEBHOOK_SECRET ?? '') || (body?.data?.id !== undefined && String(body.data.id).toLowerCase() !== id.toLowerCase())) {
      return reply.status(401).send({ error: 'Notificação de pagamento inválida.' });
    }
    const topic = body?.type ?? query.type;
    if (!['payment', 'subscription_preapproval', 'subscription_authorized_payment'].includes(topic ?? '')) return reply.send({ received: true });
    try {
      await service.webhook(topic, id);
      return reply.send({ received: true });
    } catch {
      // Não confirmar notificações cuja persistência falhou: o provedor deve tentar novamente.
      return reply.status(503).send({ error: 'Não foi possível processar a notificação. Tente novamente.' });
    }
  });
}
