"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const policy_1 = require("../billing/policy");
const prisma_config_1 = require("../DB/prisma.config");
class UserRepository {
    async create(data) {
        const payload = {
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
        if (data.patientId) {
            payload.patients = {
                connect: { id: data.patientId }
            };
        }
        if ((0, policy_1.enabled)() && data.tenantId) {
            return prisma_config_1.prisma.$transaction(async (tx) => {
                await tx.$queryRaw `SELECT "tenantId" FROM "BillingAccount" WHERE "tenantId" = ${data.tenantId} FOR UPDATE`;
                const account = await tx.billingAccount.findUnique({ where: { tenantId: data.tenantId } });
                if (account) {
                    (0, policy_1.assertFeature)((0, policy_1.planFor)(account), 'team');
                    if (!data.patientId || !await tx.patient.findFirst({ where: { id: data.patientId, tenantId: data.tenantId } })) {
                        throw new policy_1.BillingError('O paciente do convite não pertence a esta família.', 403, 'FORBIDDEN');
                    }
                }
                return tx.user.create({ data: payload });
            });
        }
        return await prisma_config_1.prisma.user.create({ data: payload });
    }
    async findByEmail(email) {
        return await prisma_config_1.prisma.user.findUnique({
            where: { email },
        });
    }
    async findByPhoneWhats(phoneWhats) {
        return await prisma_config_1.prisma.user.findUnique({
            where: { phoneWhats },
        });
    }
    async findById(id) {
        return await prisma_config_1.prisma.user.findUnique({
            where: { id },
        });
    }
    async findByPatientId(patientId) {
        return await prisma_config_1.prisma.user.findMany({
            where: {
                patients: {
                    some: { id: patientId }
                }
            }
        });
    }
    async update(id, data) {
        return await prisma_config_1.prisma.user.update({
            where: { id },
            data,
        });
    }
    async delete(id) {
        await prisma_config_1.prisma.user.delete({
            where: { id },
        });
    }
    async createAdminWithTenant(userData, tenantName) {
        return await prisma_config_1.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name: userData.name,
                    email: userData.email,
                    phoneWhats: userData.phoneWhats,
                    passwordHash: userData.passwordHash,
                    role: 'ADMIN',
                }
            });
            const tenant = await tx.tenant.create({
                data: {
                    name: tenantName,
                    ownerId: user.id,
                }
            });
            if ((0, policy_1.enabled)() && process.env.BILLING_ENROLL_NEW_TENANTS === 'true') {
                await tx.billingAccount.create({ data: { tenantId: tenant.id } });
            }
            const updatedUser = await tx.user.update({
                where: { id: user.id },
                data: { tenantId: tenant.id }
            });
            return { user: updatedUser, tenant };
        });
    }
}
exports.UserRepository = UserRepository;
