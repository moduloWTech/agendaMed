"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PatientRepository = void 0;
const policy_1 = require("../billing/policy");
const prisma_config_1 = require("../DB/prisma.config");
class PatientRepository {
    db;
    constructor(db = prisma_config_1.prisma) {
        this.db = db;
    }
    async create(data) {
        const create = async (db) => db.patient.create({
            data: {
                name: data.name,
                birthDate: data.birthDate ? new Date(data.birthDate) : null,
                tenantId: data.tenantId,
                users: {
                    connect: { id: data.userId }
                }
            },
        });
        if (!(0, policy_1.enabled)())
            return create(this.db);
        return this.db.$transaction(async (tx) => {
            // Serializa cadastros concorrentes por família para não exceder um paciente.
            await tx.$queryRaw `SELECT "id" FROM "Tenant" WHERE "id" = ${data.tenantId} FOR UPDATE`;
            const account = await tx.billingAccount.findUnique({ where: { tenantId: data.tenantId } });
            if (account) {
                const user = await tx.user.findFirst({ where: { id: data.userId, tenantId: data.tenantId } });
                if (!user)
                    throw new policy_1.BillingError('O cuidador não pertence a esta família.', 403, 'FORBIDDEN');
                if (await tx.patient.count({ where: { tenantId: data.tenantId } }) >= 1)
                    throw new policy_1.BillingError('Seu plano permite um paciente por família.', 403, 'PATIENT_LIMIT');
            }
            return create(tx);
        });
    }
    async findById(id, tenantId) {
        return await this.db.patient.findUnique({
            where: { id, tenantId },
            include: {
                users: true
            }
        });
    }
    async findByTenantId(tenantId) {
        return await this.db.patient.findMany({
            where: {
                tenantId: tenantId
            },
            orderBy: { createdAt: 'desc' }
        });
    }
    async update(id, tenantId, data) {
        return await this.db.patient.update({
            where: { id, tenantId },
            data: {
                ...data,
                birthDate: data.birthDate ? new Date(data.birthDate) : undefined
            },
        });
    }
    async delete(id, tenantId) {
        await this.db.patient.delete({
            where: { id, tenantId },
        });
    }
}
exports.PatientRepository = PatientRepository;
