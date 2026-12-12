import { prisma } from '../DB/prisma.config';

export type AuditAction =
  | 'USER_CONSENT_RECORDED'
  | 'USER_DATA_EXPORTED'
  | 'USER_ACCOUNT_DELETED'
  | 'CAREGIVER_INVITED'
  | 'CAREGIVER_REMOVED'
  | 'DOCUMENT_CREATED'
  | 'DOCUMENT_DELETED'
  | 'MEDICATION_CREATED'
  | 'MEDICATION_UPDATED'
  | 'MEDICATION_DELETED';

export interface AuditEventInput {
  tenantId?: string | null;
  userId?: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId?: string | null;
}

/**
 * Registra um evento na trilha de auditoria LGPD (Art. 46).
 * Armazena apenas identificadores e metadados — nunca conteúdo médico sensível.
 * Execução segura (não-bloqueante): falhas de log não interrompem o fluxo do usuário.
 */
export async function recordAuditLog(
  event: AuditEventInput,
  db: any = prisma
): Promise<boolean> {
  try {
    if (!db?.auditLog?.create) return false;
    await db.auditLog.create({
      data: {
        tenantId: event.tenantId ?? null,
        userId: event.userId ?? null,
        action: event.action,
        resourceType: event.resourceType,
        resourceId: event.resourceId ?? null,
      },
    });
    return true;
  } catch {
    return false;
  }
}
