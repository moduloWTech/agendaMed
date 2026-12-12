import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { UserUseCase } from './user.usecase';
import type { IUserRepository } from '../interfaces/user.interface';

function createMockRepo(user: any): IUserRepository {
  return {
    create: async (d: any) => d,
    findByEmail: async () => null,
    findByPhoneWhats: async () => null,
    findById: async (id: string) => (user && user.id === id ? user : null),
    findByPatientId: async () => [],
    update: async (_id: string, d: any) => d,
    delete: async () => {},
    createAdminWithTenant: async (u: any, t: string) => ({ user: u, tenant: { name: t } }),
  };
}

describe('UserUseCase.exportOwnData (LGPD Art. 18, V)', () => {
  it('exporta dados do titular e da família sem vazar passwordHash e respeitando tenantId', async () => {
    let capturedPatientWhere: any = null;
    const mockDb: any = {
      patient: {
        findMany: async ({ where }: any) => {
          capturedPatientWhere = where;
          return [{ id: 'pat-1', name: 'Dona Helena', birthDate: null, createdAt: new Date() }];
        },
      },
      medication: {
        findMany: async () => [{ id: 'med-1', patientId: 'pat-1', name: 'Losartana', dosage: '50mg' }],
      },
      medicationHistory: {
        findMany: async () => [],
      },
      appointment: {
        findMany: async () => [],
      },
      document: {
        findMany: async () => [{ id: 'doc-1', patientId: 'pat-1', title: 'Receita', category: 'Receita' }],
      },
    };

    const userUseCase = new UserUseCase(
      createMockRepo({
        id: 'user-1',
        name: 'Ana Silva',
        email: 'ana@exemplo.com',
        phoneWhats: '11999999999',
        role: 'ADMIN',
        tenantId: 'tenant-A',
        passwordHash: '$2b$10$secret-hash-must-not-leak',
        createdAt: new Date(),
        darkMode: false,
        defaultIntensiveAlerts: true,
        defaultAlertAdvance: '24h',
        syncGoogle: false,
        termsAcceptedAt: new Date(),
        termsVersion: '2026-12',
        privacyAcceptedAt: new Date(),
        privacyVersion: '2026-12',
        healthDataConsentAt: new Date(),
      })
    );

    const exported = await userUseCase.exportOwnData('user-1', mockDb);

    assert.equal(exported.format, 'AgendaMed-LGPD-Export-v1');
    assert.equal(exported.user.email, 'ana@exemplo.com');
    assert.equal((exported.user as any).passwordHash, undefined);
    assert.deepEqual(capturedPatientWhere, { tenantId: 'tenant-A' });
    assert.equal(exported.familyData.patients.length, 1);
    assert.equal(exported.familyData.medications.length, 1);
    assert.equal(exported.familyData.documents.length, 1);
    assert.equal(exported.user.lgpdConsent.privacyVersion, '2026-12');
  });

  it('restringe exportação de cuidador apenas aos pacientes vinculados a ele no mesmo tenant', async () => {
    let capturedPatientWhere: any = null;
    const mockDb: any = {
      patient: {
        findMany: async ({ where }: any) => {
          capturedPatientWhere = where;
          return [];
        },
      },
      medication: { findMany: async () => [] },
      medicationHistory: { findMany: async () => [] },
      appointment: { findMany: async () => [] },
      document: { findMany: async () => [] },
    };

    const userUseCase = new UserUseCase(
      createMockRepo({
        id: 'caregiver-1',
        name: 'Carlos',
        email: 'carlos@exemplo.com',
        phoneWhats: '11988887777',
        role: 'CARE_GIVER',
        tenantId: 'tenant-A',
        passwordHash: 'secret',
        createdAt: new Date(),
      })
    );

    await userUseCase.exportOwnData('caregiver-1', mockDb);
    assert.deepEqual(capturedPatientWhere, {
      tenantId: 'tenant-A',
      users: { some: { id: 'caregiver-1' } },
    });
  });
});
