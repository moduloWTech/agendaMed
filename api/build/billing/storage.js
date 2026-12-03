"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reserveUpload = reserveUpload;
const prisma_config_1 = require("../DB/prisma.config");
const service_1 = require("./service");
const policy_1 = require("./policy");
async function reserveUpload(tenantId, bytes, purpose, mimetype, dependencies = {
    account: (id) => service_1.billingService.account(id),
    db: prisma_config_1.prisma,
}) {
    const account = await dependencies.account(tenantId);
    const plan = (0, policy_1.planFor)(account);
    if (plan === 'LEGACY')
        return async () => { };
    if (purpose === 'document' || !mimetype.startsWith('image/'))
        (0, policy_1.assertFeature)(plan, 'vault');
    const result = await dependencies.db.billingAccount.updateMany({
        where: { tenantId, uploadedBytes: { lte: policy_1.STORAGE_BYTES - bytes } },
        data: { uploadedBytes: { increment: bytes } },
    });
    if (result.count !== 1)
        throw new policy_1.BillingError('Sua família atingiu o limite de 100 MB de arquivos armazenados.', 403, 'STORAGE_LIMIT');
    // Arquivos permanecem no storage ao excluir apenas o registro do documento.
    // Portanto, somente uploads que falham devolvem a reserva.
    return async () => {
        await dependencies.db.billingAccount.update({ where: { tenantId }, data: { uploadedBytes: { decrement: bytes } } });
    };
}
