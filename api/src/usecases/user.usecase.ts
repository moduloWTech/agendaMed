import { IUserRepository } from '../interfaces/user.interface';
import { z } from 'zod';
import { getRequiredEnv } from '../config/env';
import { recordAuditLog } from '../services/audit.service';
import type { User } from '../generated/prisma/client';
import { prisma } from '../DB/prisma.config';

export class UserUseCase {
  constructor(private userRepository: IUserRepository) { }

  async createUser(data: any): Promise<User> {
    // Regra de Negócio: Validação estrita via Zod
    const schema = z.object({
      phoneWhats: z.string().min(10, 'O telefone deve ter pelo menos 10 dígitos'),
      name: z.string().optional(),
      email: z.string().email('E-mail inválido').optional(),
      role: z.string().optional(),
    });

    const parsedData = schema.parse(data);

    // Regra de Negócio: Verificar se o usuário já existe
    const existingUser = await this.userRepository.findByPhoneWhats(parsedData.phoneWhats);
    if (existingUser) {
      throw new Error('Telefone já cadastrado na plataforma.');
    }

    if (parsedData.email) {
      const existingEmail = await this.userRepository.findByEmail(parsedData.email);
      if (existingEmail) throw new Error('E-mail já cadastrado na plataforma.');
    }

    // Regras de negócio passaram, enviar para o repositório salvar
    return await this.userRepository.create(parsedData);
  }

  async getUserById(id: string, tenantId?: string): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }
    if (tenantId && user.tenantId !== tenantId) {
      throw new Error('Acesso negado. O usuário não pertence à sua família.');
    }
    return user;
  }

  async updateUser(id: string, data: any, tenantId?: string): Promise<User> {
    const schema = z.object({
      phoneWhats: z.string().optional(),
      name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres').optional(),
      email: z.string().email('E-mail inválido').optional(),
      role: z.string().optional(),
    });

    const parsedData = schema.parse(data);

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }
    if (tenantId && user.tenantId !== tenantId) {
      throw new Error('Acesso negado. O usuário não pertence à sua família.');
    }

    return await this.userRepository.update(id, parsedData);
  }

  async deleteUser(requesterId?: string, targetId?: string, tenantId?: string): Promise<void> {
    if (!requesterId || !targetId) {
      throw new Error('Identificador de usuário inválido.');
    }

    const requester = await this.userRepository.findById(requesterId);
    if (!requester || requester.role !== 'ADMIN') {
      throw new Error('Apenas administradores podem remover membros da equipe.');
    }

    if (requesterId === targetId) {
      throw new Error('Você não pode remover a si mesmo.');
    }

    const targetUser = await this.userRepository.findById(targetId);
    if (!targetUser) {
      throw new Error('Usuário não encontrado.');
    }

    const effectiveTenantId = tenantId || requester.tenantId;
    if (effectiveTenantId && targetUser.tenantId && targetUser.tenantId !== effectiveTenantId) {
      throw new Error('Acesso negado. O usuário não pertence à sua família.');
    }

    // Se o usuário a ser removido for o owner do Tenant, transfere a posse para o Admin requisitante
    if (targetUser.tenantId) {
      const tenant = await prisma.tenant.findUnique({ where: { id: targetUser.tenantId } });
      if (tenant && tenant.ownerId === targetId) {
        await prisma.tenant.update({
          where: { id: targetUser.tenantId },
          data: { ownerId: requesterId }
        });
      }
    }

    // Remove a vinculação do usuário com o Tenant e Pacientes
    await prisma.user.update({
      where: { id: targetId },
      data: {
        tenantId: null,
        patients: {
          set: []
        }
      }
    });

    // Tenta deletar fisicamente o usuário se não houver impedimentos de chave estrangeira (ex: histórico)
    try {
      await this.userRepository.delete(targetId);
    } catch (e) {
      // Se houver histórico mantem o registro preservado mas 100% desvinculado do grupo
    }
  }

  async deleteOwnAccount(userId: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }

    if (user.tenantId) {
      const otherMembers = await prisma.user.findMany({
        where: {
          tenantId: user.tenantId,
          id: { not: userId },
        },
        orderBy: { createdAt: 'asc' },
      });

      const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
      if (tenant && tenant.ownerId === userId && otherMembers.length > 0) {
        const nextOwner = otherMembers.find((m) => m.role === 'ADMIN') || otherMembers[0];
        if (nextOwner.role !== 'ADMIN') {
          await prisma.user.update({
            where: { id: nextOwner.id },
            data: { role: 'ADMIN' },
          });
        }
        await prisma.tenant.update({
          where: { id: user.tenantId },
          data: { ownerId: nextOwner.id },
        });
      }
    }

    // Remove inscrições push do usuário
    await prisma.pushSubscription.deleteMany({
      where: { userId },
    });

    // Desvincula do grupo/pacientes e anonimiza dados pessoais (LGPD)
    await prisma.user.update({
      where: { id: userId },
      data: {
        name: 'Conta excluída',
        email: null,
        phoneWhats: `deleted_${userId.slice(0, 8)}_${Date.now()}`,
        passwordHash: null,
        tenantId: null,
        patients: {
          set: [],
        },
      },
    });

    // Tenta exclusão física definitiva; se houver FK (histórico ou owner único), permanece 100% anonimizado
    try {
      await this.userRepository.delete(userId);
    } catch {
      // Mantém registro anonimizado e inacessível
    }

    await recordAuditLog({
      tenantId: user.tenantId,
      userId: null,
      action: 'USER_ACCOUNT_DELETED',
      resourceType: 'User',
      resourceId: userId,
    });
  }

  async exportOwnData(userId: string, db: typeof prisma = prisma) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }

    let patients: any[] = [];
    let medications: any[] = [];
    let medicationHistory: any[] = [];
    let appointments: any[] = [];
    let documents: any[] = [];

    if (user.tenantId) {
      const patientWhere =
        user.role === 'ADMIN'
          ? { tenantId: user.tenantId }
          : { tenantId: user.tenantId, users: { some: { id: user.id } } };

      patients = await db.patient.findMany({
        where: patientWhere,
        select: {
          id: true,
          name: true,
          birthDate: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      });

      const patientIds = patients.map((p) => p.id);
      if (patientIds.length > 0) {
        [medications, medicationHistory, appointments, documents] = await Promise.all([
          db.medication.findMany({
            where: { patientId: { in: patientIds } },
            select: {
              id: true,
              patientId: true,
              name: true,
              dosage: true,
              frequency: true,
              startDate: true,
              startTime: true,
              times: true,
              instructions: true,
              active: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'asc' },
          }),
          db.medicationHistory.findMany({
            where: { patientId: { in: patientIds } },
            select: {
              id: true,
              medicationId: true,
              patientId: true,
              date: true,
              time: true,
              takenAt: true,
            },
            orderBy: { takenAt: 'desc' },
          }),
          db.appointment.findMany({
            where: { patientId: { in: patientIds } },
            select: {
              id: true,
              patientId: true,
              specialty: true,
              doctorName: true,
              date: true,
              time: true,
              location: true,
              notes: true,
              createdAt: true,
            },
            orderBy: { date: 'desc' },
          }),
          db.document.findMany({
            where: { patientId: { in: patientIds } },
            select: {
              id: true,
              patientId: true,
              title: true,
              category: true,
              date: true,
              createdAt: true,
            },
            orderBy: { date: 'desc' },
          }),
        ]);
      }
    }

    await recordAuditLog(
      {
        tenantId: user.tenantId,
        userId: user.id,
        action: 'USER_DATA_EXPORTED',
        resourceType: 'User',
        resourceId: user.id,
      },
      db
    );

    return {
      exportedAt: new Date().toISOString(),
      format: 'AgendaMed-LGPD-Export-v1',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phoneWhats: user.phoneWhats,
        role: user.role,
        createdAt: user.createdAt,
        preferences: {
          darkMode: user.darkMode,
          defaultIntensiveAlerts: user.defaultIntensiveAlerts,
          defaultAlertAdvance: user.defaultAlertAdvance,
          syncGoogle: user.syncGoogle,
        },
        lgpdConsent: {
          termsAcceptedAt: user.termsAcceptedAt,
          termsVersion: user.termsVersion,
          privacyAcceptedAt: user.privacyAcceptedAt,
          privacyVersion: user.privacyVersion,
          healthDataConsentAt: user.healthDataConsentAt,
        },
      },
      familyData: {
        patients,
        medications,
        medicationHistory,
        appointments,
        documents,
      },
    };
  }

  async recordConsent(userId: string, data: any): Promise<User> {
    const { CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION } = await import('../config/legal');
    const schema = z.object({
      acceptedTerms: z.literal(true, {
        error: 'É necessário aceitar os Termos de Uso.',
      }),
      acceptedPrivacy: z.literal(true, {
        error: 'É necessário aceitar a Política de Privacidade.',
      }),
      acceptedHealthData: z.literal(true, {
        error: 'É necessário autorizar o tratamento de dados sensíveis de saúde (LGPD).',
      }),
      termsVersion: z.string().optional(),
      privacyVersion: z.string().optional(),
    });

    const parsed = schema.parse(data);
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }

    const now = new Date();
    const updated = await this.userRepository.update(userId, {
      termsAcceptedAt: now,
      termsVersion: parsed.termsVersion || CURRENT_TERMS_VERSION,
      privacyAcceptedAt: now,
      privacyVersion: parsed.privacyVersion || CURRENT_PRIVACY_VERSION,
      healthDataConsentAt: now,
    });

    await recordAuditLog({
      tenantId: user.tenantId,
      userId: user.id,
      action: 'USER_CONSENT_RECORDED',
      resourceType: 'User',
      resourceId: user.id,
    });

    return updated;
  }

  async updatePreferences(id: string, data: any): Promise<User> {
    const schema = z.object({
      defaultIntensiveAlerts: z.boolean().optional(),
      defaultAlertAdvance: z.string().optional(),
      syncGoogle: z.boolean().optional(),
      darkMode: z.boolean().optional(),
    });

    const parsedData = schema.parse(data);

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('Usuário não encontrado.');
    }

    return await this.userRepository.update(id, parsedData);
  }

  async inviteCaregiver(adminId: string, data: any): Promise<{ success: boolean, message: string, inviteLink?: string }> {
    const schema = z.object({
      phoneWhats: z.string().min(10, 'O telefone deve ter pelo menos 10 dígitos'),
      name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres'),
      patientId: z.string().uuid('ID do paciente inválido'),
      patientName: z.string() // para enviar na mensagem
    });

    const parsedData = schema.parse(data);

    // Valida admin
    const admin = await this.userRepository.findById(adminId);
    if (!admin || admin.role !== 'ADMIN' || !admin.tenantId) {
      throw new Error('Apenas administradores de família podem convidar cuidadores.');
    }

    // Verifica se já existe
    let user = await this.userRepository.findByPhoneWhats(parsedData.phoneWhats);
    if (user) {
      throw new Error('Este número já está cadastrado no sistema.');
    }

    // Gera Token JWT para o convite (duração 48 horas)
    const jwt = require('jsonwebtoken');
    const inviteToken = jwt.sign(
      {
        tenantId: admin.tenantId,
        patientId: parsedData.patientId,
        invitedPhone: parsedData.phoneWhats,
        invitedName: parsedData.name
      },
      getRequiredEnv('JWT_SECRET'),
      { expiresIn: '48h' }
    );

    // Monta a mensagem de WhatsApp
    const message = `Olá, ${parsedData.name}! 👋\n\nVocê foi convidado(a) por *${admin.name || 'um administrador'}* para fazer parte da equipe de cuidados de *${parsedData.patientName}* no aplicativo *AgendaMed*.\n\nAcesse o link abaixo para criar sua conta de cuidador(a):\n${process.env.FRONTEND_URL || 'http://localhost:5173'}/convite?token=${inviteToken}`;
    
    // Formata o número (remover caracteres especiais e adicionar 55 se precisar)
    let numericPhone = parsedData.phoneWhats.replace(/\D/g, '');
    if (numericPhone.length === 10 || numericPhone.length === 11) {
      numericPhone = `55${numericPhone}`;
    }

    // Gera o Deep Link
    const inviteLink = `https://wa.me/${numericPhone}?text=${encodeURIComponent(message)}`;

    return { success: true, message: 'Convite gerado com sucesso.', inviteLink };
  }

  async getCaregivers(patientId: string, tenantId?: string): Promise<User[]> {
    const users = await this.userRepository.findByPatientId(patientId);
    if (tenantId) {
      return users.filter(u => u.tenantId === tenantId);
    }
    return users;
  }

  async changeUserRole(adminId: string, targetUserId: string, newRole: string): Promise<User> {
    const schema = z.object({
      newRole: z.enum(['ADMIN', 'CARE_GIVER'])
    });

    const parsedData = schema.parse({ newRole });

    if (adminId === targetUserId) {
      throw new Error('Você não pode alterar o seu próprio cargo.');
    }

    const admin = await this.userRepository.findById(adminId);
    if (!admin || admin.role !== 'ADMIN') {
      throw new Error('Apenas administradores podem alterar cargos.');
    }

    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new Error('Usuário alvo não encontrado.');
    }
    if (targetUser.tenantId !== admin.tenantId) {
      throw new Error('O usuário não pertence à sua família.');
    }

    return await this.userRepository.update(targetUserId, { role: parsedData.newRole });
  }
}
