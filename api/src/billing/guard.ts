import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../DB/prisma.config';
import { billingService } from './service';
import { assertFeature, BillingError, enabled, historyStart, planFor } from './policy';

// Executado somente depois da autenticação e da leitura do usuário atual no banco.
export async function billingGuard(request: FastifyRequest, reply: FastifyReply, dependencies = {
  account: (tenantId: string) => billingService.account(tenantId),
  tenant: (tenantId: string): Promise<{ ownerId: string }> => prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
}) {
  if (!enabled()) return;
  const user = (request as any).user;
  try {
    const account = await dependencies.account(user.tenantId);
    const plan = planFor(account);
    if (plan === 'LEGACY') return;
    const route = request.routeOptions.url ?? '';
    if (route.startsWith('/api/billing/')) return;
    const tenant = await dependencies.tenant(user.tenantId);
    if (plan === 'FREE' && user.id !== tenant.ownerId) throw new BillingError('O acesso compartilhado requer o plano Família. Peça ao administrador para renovar a assinatura.', 403, 'BILLING_ACCESS_SUSPENDED');
    if (route === '/api/users/invite') assertFeature(plan, 'team');
    if (route.endsWith('/report-data')) assertFeature(plan, 'reports');
    if (route.includes('/documents')) assertFeature(plan, 'vault');
    if (route.endsWith('/medications/history')) {
      const date = (request.query as { date?: string }).date;
      if (date && date < historyStart()) assertFeature(plan, 'history');
    }
    if (route === '/api/medications/history/toggle') {
      const date = (request.body as { date?: string })?.date;
      if (date && date < historyStart()) assertFeature(plan, 'history');
    }
    // Protege a administração de equipe também nas rotas genéricas já existentes.
    if ((route === '/api/users/:id' && request.method === 'PUT') || route === '/api/users/:id/role') {
      const body = request.body as { role?: string };
      if (body?.role) {
        if (user.role !== 'ADMIN') throw new BillingError('Apenas administradores podem alterar cargos.', 403, 'FORBIDDEN');
        assertFeature(plan, 'team');
      }
    }
  } catch (error) {
    if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
    request.log.error({ message: 'Falha ao verificar permissões do plano' });
    return reply.status(503).send({ error: 'Não foi possível verificar o plano. Tente novamente.' });
  }
}
