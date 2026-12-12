import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AuthUseCase } from './auth.usecase';
import { UserUseCase } from './user.usecase';
import { CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION } from '../config/legal';
import type { IUserRepository } from '../interfaces/user.interface';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-lgpd';

function createMockRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    create: async (data: any) => ({ id: 'user-1', ...data }),
    findByEmail: async () => null,
    findByPhoneWhats: async () => null,
    findById: async (id: string) => ({
      id,
      email: 'maria@exemplo.com',
      name: 'Maria',
      role: 'ADMIN',
      phoneWhats: '11999999999',
      tenantId: 'tenant-1',
      passwordHash: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      defaultIntensiveAlerts: true,
      defaultAlertAdvance: '24h',
      syncGoogle: false,
      darkMode: false,
      termsAcceptedAt: null,
      termsVersion: null,
      privacyAcceptedAt: null,
      privacyVersion: null,
      healthDataConsentAt: null,
    } as any),
    findByPatientId: async () => [],
    update: async (id: string, data: any) => ({ id, ...data }),
    delete: async () => {},
    createAdminWithTenant: async (userData: any, tenantName: string) => ({
      user: { id: 'user-new', tenantId: 'tenant-new', role: 'ADMIN', ...userData },
      tenant: { id: 'tenant-new', name: tenantName },
    }),
    ...overrides,
  };
}

describe('LGPD Consent (Fase 1)', () => {
  it('rejeita cadastro sem consentimento explícito de Termos, Privacidade e Dados de Saúde', async () => {
    const authUseCase = new AuthUseCase(createMockRepo());
    await assert.rejects(
      () =>
        authUseCase.register({
          name: 'Ana Silva',
          email: 'ana@exemplo.com',
          phoneWhats: '11988887777',
          password: 'password123',
        }),
      (err: any) => err?.name === 'ZodError'
    );
  });

  it('registra data e versão do consentimento LGPD ao criar conta com aceite explícito', async () => {
    let capturedUserData: any = null;
    const repo = createMockRepo({
      createAdminWithTenant: async (userData: any, tenantName: string) => {
        capturedUserData = userData;
        return {
          user: { id: 'user-new', tenantId: 'tenant-new', role: 'ADMIN', ...userData },
          tenant: { id: 'tenant-new', name: tenantName },
        };
      },
    });

    const authUseCase = new AuthUseCase(repo);
    const result = await authUseCase.register({
      name: 'Ana Silva',
      email: 'ana@exemplo.com',
      phoneWhats: '11988887777',
      password: 'password123',
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedHealthData: true,
    });

    assert.ok(result.accessToken);
    assert.ok(capturedUserData.termsAcceptedAt instanceof Date);
    assert.equal(capturedUserData.termsVersion, CURRENT_TERMS_VERSION);
    assert.ok(capturedUserData.privacyAcceptedAt instanceof Date);
    assert.equal(capturedUserData.privacyVersion, CURRENT_PRIVACY_VERSION);
    assert.ok(capturedUserData.healthDataConsentAt instanceof Date);
  });

  it('recordConsent registra consentimento para usuário existente e rejeita aceite falso', async () => {
    let capturedUpdate: any = null;
    const repo = createMockRepo({
      update: async (id: string, data: any) => {
        capturedUpdate = data;
        return { id, ...data } as any;
      },
    });

    const userUseCase = new UserUseCase(repo);

    await assert.rejects(
      () =>
        userUseCase.recordConsent('user-1', {
          acceptedTerms: true,
          acceptedPrivacy: true,
          acceptedHealthData: false,
        }),
      (err: any) => err?.name === 'ZodError'
    );

    const updated = await userUseCase.recordConsent('user-1', {
      acceptedTerms: true,
      acceptedPrivacy: true,
      acceptedHealthData: true,
    });

    assert.ok(updated.healthDataConsentAt instanceof Date);
    assert.equal(capturedUpdate.termsVersion, CURRENT_TERMS_VERSION);
    assert.equal(capturedUpdate.privacyVersion, CURRENT_PRIVACY_VERSION);
  });
});
