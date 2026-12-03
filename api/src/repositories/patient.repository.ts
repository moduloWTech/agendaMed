import { BillingError, enabled } from '../billing/policy';
import { IPatientRepository, IPatientCreate, IPatientUpdate } from '../interfaces/patient.interface';
import type { Patient, User } from '../generated/prisma/client';

import { prisma } from '../DB/prisma.config';

export class PatientRepository implements IPatientRepository {
  constructor(private db = prisma) {}
  async create(data: IPatientCreate): Promise<Patient> {
    const create = async (db: Pick<typeof prisma, 'patient'>) => db.patient.create({
      data: {
        name: data.name,
        birthDate: data.birthDate ? new Date(data.birthDate) : null,
        tenantId: data.tenantId,
        users: {
          connect: { id: data.userId }
        }
      },
    });
    if (!enabled()) return create(this.db);
    return this.db.$transaction(async tx => {
      // Serializa cadastros concorrentes por família para não exceder um paciente.
      await tx.$queryRaw`SELECT "id" FROM "Tenant" WHERE "id" = ${data.tenantId} FOR UPDATE`;
      const account = await tx.billingAccount.findUnique({ where: { tenantId: data.tenantId } });
      if (account) {
        const user = await tx.user.findFirst({ where: { id: data.userId, tenantId: data.tenantId } });
        if (!user) throw new BillingError('O cuidador não pertence a esta família.', 403, 'FORBIDDEN');
        if (await tx.patient.count({ where: { tenantId: data.tenantId } }) >= 1) throw new BillingError('Seu plano permite um paciente por família.', 403, 'PATIENT_LIMIT');
      }
      return create(tx);
    });
  }

  async findById(id: string, tenantId: string): Promise<(Patient & { users?: User[] }) | null> {
    return await this.db.patient.findUnique({
      where: { id, tenantId },
      include: {
        users: true
      }
    });
  }

  async findByTenantId(tenantId: string): Promise<Patient[]> {
    return await this.db.patient.findMany({
      where: {
        tenantId: tenantId
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async update(id: string, tenantId: string, data: IPatientUpdate): Promise<Patient> {
    return await this.db.patient.update({
      where: { id, tenantId },
      data: {
        ...data,
        birthDate: data.birthDate ? new Date(data.birthDate) : undefined
      },
    });
  }

  async delete(id: string, tenantId: string): Promise<void> {
    await this.db.patient.delete({
      where: { id, tenantId },
    });
  }
}
