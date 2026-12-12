import type { User } from '../generated/prisma/client';

export interface IUserCreate {
  phoneWhats: string;
  name?: string;
  email?: string;
  role?: string;
  patientId?: string;
  tenantId?: string;
  passwordHash?: string;
  termsAcceptedAt?: Date | null;
  termsVersion?: string | null;
  privacyAcceptedAt?: Date | null;
  privacyVersion?: string | null;
  healthDataConsentAt?: Date | null;
}

export interface IUserUpdate {
  phoneWhats?: string;
  name?: string;
  email?: string;
  role?: string;
  defaultIntensiveAlerts?: boolean;
  defaultAlertAdvance?: string;
  syncGoogle?: boolean;
  darkMode?: boolean;
  termsAcceptedAt?: Date | null;
  termsVersion?: string | null;
  privacyAcceptedAt?: Date | null;
  privacyVersion?: string | null;
  healthDataConsentAt?: Date | null;
}

export interface IUserRepository {
  create(data: IUserCreate): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findByPhoneWhats(phoneWhats: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  findByPatientId(patientId: string): Promise<User[]>;
  update(id: string, data: IUserUpdate): Promise<User>;
  delete(id: string): Promise<void>;
  createAdminWithTenant(userData: any, tenantName: string): Promise<{ user: User, tenant: any }>;
}
