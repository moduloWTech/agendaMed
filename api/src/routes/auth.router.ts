import { BillingError } from '../billing/policy';
import { FastifyInstance } from 'fastify';
import { AuthUseCase } from '../usecases/auth.usecase';
import { IRegisterData, ILoginData } from '../types/auth.types';
import { authMiddleware } from '../middlewares/auth.middleware';

export class AuthRouter {
  constructor(private authUseCase: AuthUseCase) { }

  register(app: FastifyInstance) {
    app.get('/api/auth/me', { preHandler: [authMiddleware] }, async (request, reply) => {
      const { id, tenantId } = (request as typeof request & {
        user: { id: string; tenantId: string };
      }).user;
      const user = await this.authUseCase.getSessionUser(id, tenantId);
      if (!user) return reply.status(401).send({ error: 'Sua sessão expirou. Faça login novamente.' });
      return user;
    });

    // 0. Checagem de Setup do Sistema (Sempre true no modo B2C)
    app.get('/api/system/setup-status', async (request, reply) => {
      return reply.status(200).send({ isSetup: true });
    });

    // 1. Registro B2C
    app.post('/api/auth/register', async (request, reply) => {
      try {
        const result = await this.authUseCase.register(request.body as IRegisterData);
        return reply.status(201).send(result);
      } catch (error: any) {
        if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 409;
        const message =
          error.name === 'ZodError' && Array.isArray(error.issues) && error.issues[0]?.message
            ? error.issues[0].message
            : error.message;
        return reply.status(statusCode).send({ error: message });
      }
    });

    // 2. Login B2C com Email e Senha
    app.post('/api/auth/login', async (request, reply) => {
      try {
        const result = await this.authUseCase.login(request.body as ILoginData);
        return reply.status(200).send(result);
      } catch (error: any) {
        if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
        app.log.error(error);
        return reply.status(401).send({ error: error.message });
      }
    });

    // 2.5 Login B2C com Google
    app.post('/api/auth/google', async (request, reply) => {
      try {
        const body = request.body as { credential?: string };
        if (!body.credential) {
          throw new Error('Credential ausente.');
        }
        const result = await this.authUseCase.loginWithGoogle(body.credential);
        return reply.status(200).send(result);
      } catch (error: any) {
        if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
        app.log.error(error);
        return reply.status(401).send({ error: error.message });
      }
    });

    // 3. Aceitar Convite (Cuidador)
    app.post('/api/auth/accept-invite', async (request, reply) => {
      try {
        const result = await this.authUseCase.acceptInvite(request.body as any);
        return reply.status(201).send(result);
      } catch (error: any) {
        if (error instanceof BillingError) return reply.status(error.statusCode).send({ error: error.message, code: error.code });
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 409;
        const message =
          error.name === 'ZodError' && Array.isArray(error.issues) && error.issues[0]?.message
            ? error.issues[0].message
            : error.message;
        return reply.status(statusCode).send({ error: message });
      }
    });

  }
}
