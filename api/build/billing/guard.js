"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingGuard = billingGuard;
const prisma_config_1 = require("../DB/prisma.config");
const service_1 = require("./service");
const policy_1 = require("./policy");
// Executado somente depois da autenticação e da leitura do usuário atual no banco.
async function billingGuard(request, reply, dependencies = {
    account: (tenantId) => service_1.billingService.account(tenantId),
    tenant: (tenantId) => prisma_config_1.prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
}) {
    if (!(0, policy_1.enabled)())
        return;
    const user = request.user;
    try {
        const account = await dependencies.account(user.tenantId);
        const plan = (0, policy_1.planFor)(account);
        if (plan === 'LEGACY')
            return;
        const route = request.routeOptions.url ?? '';
        if (route.startsWith('/api/billing/'))
            return;
        const tenant = await dependencies.tenant(user.tenantId);
        if (plan === 'FREE' && user.id !== tenant.ownerId)
            throw new policy_1.BillingError('O acesso compartilhado requer o plano Família. Peça ao administrador para renovar a assinatura.', 403, 'BILLING_ACCESS_SUSPENDED');
        if (route === '/api/users/invite')
            (0, policy_1.assertFeature)(plan, 'team');
        if (route.endsWith('/report-data'))
            (0, policy_1.assertFeature)(plan, 'reports');
        if (route.includes('/documents'))
            (0, policy_1.assertFeature)(plan, 'vault');
        if (route.endsWith('/medications/history')) {
            const date = request.query.date;
            if (date && date < (0, policy_1.historyStart)())
                (0, policy_1.assertFeature)(plan, 'history');
        }
        if (route === '/api/medications/history/toggle') {
            const date = request.body?.date;
            if (date && date < (0, policy_1.historyStart)())
                (0, policy_1.assertFeature)(plan, 'history');
        }
        // Protege a administração de equipe também nas rotas genéricas já existentes.
        if ((route === '/api/users/:id' && request.method === 'PUT') || route === '/api/users/:id/role') {
            const body = request.body;
            if (body?.role) {
                if (user.role !== 'ADMIN')
                    throw new policy_1.BillingError('Apenas administradores podem alterar cargos.', 403, 'FORBIDDEN');
                (0, policy_1.assertFeature)(plan, 'team');
            }
        }
    }
    catch (error) {
        if (error instanceof policy_1.BillingError)
            return reply.status(error.statusCode).send({ error: error.message, code: error.code });
        request.log.error({ message: 'Falha ao verificar permissões do plano' });
        return reply.status(503).send({ error: 'Não foi possível verificar o plano. Tente novamente.' });
    }
}
