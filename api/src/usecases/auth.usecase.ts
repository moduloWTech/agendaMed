import { billingService } from '../billing/service';
import { assertFeature, planFor } from '../billing/policy';
import { IUserRepository } from '../interfaces/user.interface';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { User } from '../generated/prisma/client';
import { IRegisterData, ILoginData, IAcceptInviteData } from '../types/auth.types';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcrypt';
import { getRequiredEnv } from '../config/env';

export class AuthUseCase {
  async getSessionUser(id: string, tenantId: string) {
    const user = await this.userRepository.findById(id);
    if (!user || user.tenantId !== tenantId) return null;

    return {
      id: user.id,
      tenantId: user.tenantId,
      role: user.role,
      name: user.name,
      email: user.email,
      phoneWhats: user.phoneWhats,
      darkMode: user.darkMode,
      defaultIntensiveAlerts: user.defaultIntensiveAlerts,
      defaultAlertAdvance: user.defaultAlertAdvance,
    };
  }
  constructor(private userRepository: IUserRepository) {}

  async register(data: IRegisterData): Promise<{ user: User, accessToken: string }> {
    const schema = z.object({
      name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres'),
      email: z.string().email('E-mail inválido'),
      phoneWhats: z.string().min(10, 'Telefone inválido'),
      password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
    });

    const parsed = schema.parse(data);

    // Verifica se email ou telefone já existem
    const existingUserByEmail = await this.userRepository.findByEmail(parsed.email);
    if (existingUserByEmail) throw new Error('E-mail já cadastrado.');
    
    const existingUserByPhone = await this.userRepository.findByPhoneWhats(parsed.phoneWhats);
    if (existingUserByPhone) throw new Error('Telefone já cadastrado.');

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    // B2C: Cria o Tenant (Conta) e o Usuário Admin
    const tenantName = `Família de ${parsed.name.split(' ')[0]}`;

    // Precisamos usar transação para garantir que ambos criem
    const result = await this.userRepository.createAdminWithTenant({
      name: parsed.name,
      email: parsed.email,
      phoneWhats: parsed.phoneWhats,
      passwordHash: passwordHash
    }, tenantName);

    const accessToken = jwt.sign(
      { id: result.user.id, role: result.user.role, tenantId: result.user.tenantId },
      getRequiredEnv('JWT_SECRET'),
      { expiresIn: '7d' }
    );

    return { user: result.user, accessToken };
  }

  async login(data: ILoginData): Promise<{ user: User, accessToken: string }> {
    const schema = z.object({
      email: z.string().email('E-mail inválido'),
      password: z.string().min(1, 'Senha é obrigatória'),
    });

    const parsed = schema.parse(data);

    const user = await this.userRepository.findByEmail(parsed.email);
    if (!user || !user.passwordHash) {
      throw new Error('E-mail ou senha incorretos.');
    }

    const isMatch = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!isMatch) {
      throw new Error('E-mail ou senha incorretos.');
    }

    const accessToken = jwt.sign(
      { id: user.id, role: user.role, tenantId: user.tenantId },
      getRequiredEnv('JWT_SECRET'),
      { expiresIn: '7d' }
    );

    return { user, accessToken };
  }

  async loginWithGoogle(credential: string): Promise<{ user: User, accessToken: string }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const audiences = Array.from(
      new Set(
        [
          clientId,
          process.env.GOOGLE_ANDROID_CLIENT_ID,
          process.env.GOOGLE_IOS_CLIENT_ID,
          '836598383155-6ofm6dl0rcj9v0bgc8cbs7mlhmjht6ke.apps.googleusercontent.com',
        ].filter((id): id is string => Boolean(id))
      )
    );
    if (audiences.length === 0) throw new Error('Servidor não configurado para Login com Google.');

    const client = new OAuth2Client(clientId || audiences[0]);
    
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: audiences,
      });
      payload = ticket.getPayload();
    } catch (e: any) {
      throw new Error('Token do Google inválido ou expirado.');
    }

    if (!payload || !payload.email) {
      throw new Error('Não foi possível obter o e-mail do Google.');
    }

    const { email, name } = payload;
    
    // Procura usuário
    let user = await this.userRepository.findByEmail(email);

    if (!user) {
      // Cria usuário Admin B2C automaticamente (Não exige senha)
      const tenantName = `Família de ${name?.split(' ')[0] || 'Novo Usuário'}`;
      const dummyPhone = `google-${Date.now()}`;
      
      const result = await this.userRepository.createAdminWithTenant({
        name: name || 'Usuário do Google',
        email: email,
        phoneWhats: dummyPhone,
        passwordHash: null // Não tem senha!
      }, tenantName);
      user = result.user;
    }

    const accessToken = jwt.sign(
      { id: user.id, role: user.role, tenantId: user.tenantId },
      getRequiredEnv('JWT_SECRET'),
      { expiresIn: '7d' }
    );

    return { user, accessToken };
  }

  async acceptInvite(data: IAcceptInviteData): Promise<{ user: User, accessToken: string }> {
    const schema = z.object({
      token: z.string(),
      name: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres'),
      email: z.string().email('E-mail inválido'),
      phoneWhats: z.string().min(10, 'Telefone inválido'),
      password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
    });

    const parsed = schema.parse(data);

    // Valida o Token de Convite
    let inviteData: any;
    try {
      inviteData = jwt.verify(parsed.token, getRequiredEnv('JWT_SECRET'));
    } catch (e: any) {
      console.error('JWT VERIFY ERROR:', e);
      throw new Error(`Convite inválido ou expirado. Detalhe: ${e.message}`);
    }

    if (!inviteData.tenantId) {
      throw new Error('Convite inválido (Tenant ausente).');
    }
    assertFeature(planFor(await billingService.account(inviteData.tenantId)), 'team');

    // Verifica se email ou telefone já existem
    const existingUserByEmail = await this.userRepository.findByEmail(parsed.email);
    if (existingUserByEmail) throw new Error('E-mail já cadastrado.');
    
    const existingUserByPhone = await this.userRepository.findByPhoneWhats(parsed.phoneWhats);
    if (existingUserByPhone) throw new Error('Telefone já cadastrado.');

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    // Cria o usuário Cuidador atrelado ao Tenant do convite
    const user = await this.userRepository.create({
      name: parsed.name,
      email: parsed.email,
      phoneWhats: parsed.phoneWhats,
      passwordHash: passwordHash,
      role: 'CARE_GIVER',
      tenantId: inviteData.tenantId,
      patientId: inviteData.patientId
    });

    const accessToken = jwt.sign(
      { id: user.id, role: user.role, tenantId: user.tenantId },
      getRequiredEnv('JWT_SECRET'),
      { expiresIn: '7d' }
    );

    return { user, accessToken };
  }
}
