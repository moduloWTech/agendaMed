import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { UserUseCase } from './user.usecase';
import { IUserRepository } from '../interfaces/user.interface';
import { prisma } from '../DB/prisma.config';

describe('UserUseCase.deleteOwnAccount (LGPD)', () => {
  const originalUserFindMany = prisma.user.findMany;
  const originalUserUpdate = prisma.user.update;
  const originalTenantFindUnique = prisma.tenant.findUnique;
  const originalTenantUpdate = prisma.tenant.update;
  const originalPushDeleteMany = prisma.pushSubscription.deleteMany;

  afterEach(() => {
    prisma.user.findMany = originalUserFindMany;
    prisma.user.update = originalUserUpdate;
    prisma.tenant.findUnique = originalTenantFindUnique;
    prisma.tenant.update = originalTenantUpdate;
    prisma.pushSubscription.deleteMany = originalPushDeleteMany;
  });

  function createMockRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
    return {
      create: async () => { throw new Error('not implemented'); },
      findByEmail: async () => null,
      findByPhoneWhats: async () => null,
      findById: async () => null,
      findByPatientId: async () => [],
      update: async () => { throw new Error('not implemented'); },
      delete: async () => {},
      createAdminWithTenant: async () => { throw new Error('not implemented'); },
      ...overrides,
    };
  }

  it('deve lançar erro quando o usuário não existir', async () => {
    const repo = createMockRepo({ findById: async () => null });
    const useCase = new UserUseCase(repo);

    await assert.rejects(
      () => useCase.deleteOwnAccount('missing-user-id'),
      { message: 'Usuário não encontrado.' }
    );
  });

  it('deve transferir a posse do tenant para outro membro, promover a ADMIN se necessário, limpar push e anonimizar dados', async () => {
    let promotedUserId: string | null = null;
    let newTenantOwnerId: string | null = null;
    let deletedPushForUserId: string | null = null;
    let anonymizedPayload: any = null;
    let physicallyDeletedId: string | null = null;

    const repo = createMockRepo({
      findById: async () =>
        ({
          id: 'owner-1',
          name: 'Maria',
          email: 'maria@teste.com',
          phoneWhats: '11999999999',
          role: 'ADMIN',
          tenantId: 'tenant-1',
        }) as any,
      delete: async (id) => {
        physicallyDeletedId = id;
      },
    });

    (prisma.user as any).findMany = async () => [
      { id: 'caregiver-2', role: 'CARE_GIVER', tenantId: 'tenant-1' },
    ];
    (prisma.tenant as any).findUnique = async () => ({
      id: 'tenant-1',
      ownerId: 'owner-1',
    });
    (prisma.user as any).update = async (args: any) => {
      if (args.where.id === 'caregiver-2' && args.data.role === 'ADMIN') {
        promotedUserId = args.where.id;
      }
      if (args.where.id === 'owner-1') {
        anonymizedPayload = args.data;
      }
      return args.data;
    };
    (prisma.tenant as any).update = async (args: any) => {
      newTenantOwnerId = args.data.ownerId;
      return args.data;
    };
    (prisma.pushSubscription as any).deleteMany = async (args: any) => {
      deletedPushForUserId = args.where.userId;
      return { count: 1 };
    };

    const useCase = new UserUseCase(repo);
    await useCase.deleteOwnAccount('owner-1');

    assert.equal(promotedUserId, 'caregiver-2');
    assert.equal(newTenantOwnerId, 'caregiver-2');
    assert.equal(deletedPushForUserId, 'owner-1');
    assert.equal(physicallyDeletedId, 'owner-1');
    assert.equal(anonymizedPayload.name, 'Conta excluída');
    assert.equal(anonymizedPayload.email, null);
    assert.equal(anonymizedPayload.passwordHash, null);
    assert.equal(anonymizedPayload.tenantId, null);
    assert.match(anonymizedPayload.phoneWhats, /^deleted_owner-1_/);
  });

  it('deve concluir sem erro quando a exclusão física falhar por FK, mantendo o usuário 100% anonimizado', async () => {
    let anonymized = false;

    const repo = createMockRepo({
      findById: async () =>
        ({
          id: 'user-with-history',
          name: 'João',
          email: 'joao@teste.com',
          phoneWhats: '11888888888',
          role: 'CARE_GIVER',
          tenantId: null,
        }) as any,
      delete: async () => {
        throw new Error('Foreign key constraint failed');
      },
    });

    (prisma.pushSubscription as any).deleteMany = async () => ({ count: 0 });
    (prisma.user as any).update = async (args: any) => {
      if (args.where.id === 'user-with-history' && args.data.email === null) {
        anonymized = true;
      }
      return args.data;
    };

    const useCase = new UserUseCase(repo);
    await assert.doesNotReject(() => useCase.deleteOwnAccount('user-with-history'));
    assert.equal(anonymized, true);
  });
});
