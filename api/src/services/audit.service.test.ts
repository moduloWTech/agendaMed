import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { recordAuditLog } from './audit.service';

describe('recordAuditLog (LGPD Art. 46)', () => {
  it('registra apenas metadados de auditoria sem armazenar dados clínicos', async () => {
    let capturedData: any = null;
    const mockDb = {
      auditLog: {
        create: async ({ data }: any) => {
          capturedData = data;
          return { id: 'audit-1', ...data };
        },
      },
    };

    const ok = await recordAuditLog(
      {
        tenantId: 'tenant-1',
        userId: 'user-1',
        action: 'USER_DATA_EXPORTED',
        resourceType: 'User',
        resourceId: 'user-1',
      },
      mockDb
    );

    assert.equal(ok, true);
    assert.deepEqual(capturedData, {
      tenantId: 'tenant-1',
      userId: 'user-1',
      action: 'USER_DATA_EXPORTED',
      resourceType: 'User',
      resourceId: 'user-1',
    });
  });

  it('não lança exceção se o banco falhar ao gravar auditoria', async () => {
    const failingDb = {
      auditLog: {
        create: async () => {
          throw new Error('DB unavailable');
        },
      },
    };

    const ok = await recordAuditLog(
      {
        tenantId: 'tenant-1',
        userId: 'user-1',
        action: 'USER_ACCOUNT_DELETED',
        resourceType: 'User',
        resourceId: 'user-1',
      },
      failingDb
    );

    assert.equal(ok, false);
  });
});
