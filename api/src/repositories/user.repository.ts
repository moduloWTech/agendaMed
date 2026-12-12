import { enabled, assertFeature, familyTrialEnd, planFor, BillingError } from '../billing/policy';
import { IUserRepository, IUserCreate } from '../interfaces/user.interface';
import type { User } from '../generated/prisma/client';

import { prisma } from '../DB/prisma.config';

export class UserRepository implements IUserRepository {
  async create(data: IUserCreate): Promise<User> {
    const payload: any = {
      phoneWhats: data.phoneWhats,
      name: data.name || null,
      email: data.email || null,
      role: data.role || 'CARE_GIVER',
    };
    if (data.tenantId) {
      payload.tenantId = data.tenantId;
    }
    if (data.passwordHash) {
      payload.passwordHash = data.passwordHash;
    }
    if (data.termsAcceptedAt !== undefined) payload.termsAcceptedAt = data.termsAcceptedAt;
    if (data.termsVersion !== undefined) payload.termsVersion = data.termsVersion;
    if (data.privacyAcceptedAt !== undefined) payload.privacyAcceptedAt = data.privacyAcceptedAt;
    if (data.privacyVersion !== undefined) payload.privacyVersion = data.privacyVersion;
    if (data.healthDataConsentAt !== undefined) payload.healthDataConsentAt = data.healthDataConsentAt;
    if (data.patientId) {
      payload.patients = {
        connect: { id: data.patientId }
      };
    }
    if (enabled() && data.tenantId) {
      return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT "tenantId" FROM "BillingAccount" WHERE "tenantId" = ${data.tenantId} FOR UPDATE`;
        const account = await tx.billingAccount.findUnique({ where: { tenantId: data.tenantId } });
        if (account) {
          assertFeature(planFor(account), 'team');
          if (!data.patientId || !await tx.patient.findFirst({ where: { id: data.patientId, tenantId: data.tenantId } })) {
            throw new BillingError('O paciente do convite não pertence a esta família.', 403, 'FORBIDDEN');
          }
        }
        return tx.user.create({ data: payload });
      });
    }
    return await prisma.user.create({ data: payload });
  }

  async findByEmail(email: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { email },
    });
  }

  async findByPhoneWhats(phoneWhats: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { phoneWhats },
    });
  }

  async findById(id: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { id },
    });
  }

  async findByPatientId(patientId: string): Promise<User[]> {
    return await prisma.user.findMany({
      where: {
        patients: {
          some: { id: patientId }
        }
      }
    });
  }

  async update(id: string, data: any): Promise<User> {
    return await prisma.user.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.user.delete({
      where: { id },
    });
  }

  async createAdminWithTenant(userData: any, tenantName: string): Promise<{ user: User, tenant: any }> {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: userData.name,
          email: userData.email,
          phoneWhats: userData.phoneWhats,
          passwordHash: userData.passwordHash,
          role: 'ADMIN',
          termsAcceptedAt: userData.termsAcceptedAt ?? null,
          termsVersion: userData.termsVersion ?? null,
          privacyAcceptedAt: userData.privacyAcceptedAt ?? null,
          privacyVersion: userData.privacyVersion ?? null,
          healthDataConsentAt: userData.healthDataConsentAt ?? null,
        }
      });

      const tenant = await tx.tenant.create({
        data: {
          name: tenantName,
          ownerId: user.id,
        }
      });

      if (enabled() && process.env.BILLING_ENROLL_NEW_TENANTS === 'true') {
        await tx.billingAccount.create({
          data: { tenantId: tenant.id, trialUntil: familyTrialEnd(tenant.createdAt) }
        });
      }

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { tenantId: tenant.id }
      });

      return { user: updatedUser, tenant };
    });
  }
}
