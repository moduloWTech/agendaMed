import { prisma } from '../DB/prisma.config';
import { billingService } from './service';
import { assertFeature, BillingError, planFor, STORAGE_BYTES } from './policy';

export async function reserveUpload(tenantId: string, bytes: number, purpose: string, mimetype: string, dependencies = {
  account: (id: string) => billingService.account(id),
  db: prisma,
}) {
  const account = await dependencies.account(tenantId);
  const plan = planFor(account);
  if (plan === 'LEGACY') return async () => {};
  if (purpose === 'document' || !mimetype.startsWith('image/')) assertFeature(plan, 'vault');
  const result = await dependencies.db.billingAccount.updateMany({
    where: { tenantId, uploadedBytes: { lte: STORAGE_BYTES - bytes } },
    data: { uploadedBytes: { increment: bytes } },
  });
  if (result.count !== 1) throw new BillingError('Sua família atingiu o limite de 100 MB de arquivos armazenados.', 403, 'STORAGE_LIMIT');
  // Arquivos permanecem no storage ao excluir apenas o registro do documento.
  // Portanto, somente uploads que falham devolvem a reserva.
  return async () => {
    await dependencies.db.billingAccount.update({ where: { tenantId }, data: { uploadedBytes: { decrement: bytes } } });
  };
}
