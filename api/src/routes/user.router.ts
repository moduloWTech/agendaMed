import { FastifyInstance } from 'fastify';
import { UserUseCase } from '../usecases/user.usecase';
import { authMiddleware } from '../middlewares/auth.middleware';

export class UserRouter {
  constructor(private userUseCase: UserUseCase) {}

  register(app: FastifyInstance) {
    
    // ROTA: Criar Usuário (pública, usada pelo webhooks/admin setup)
    app.post('/api/users', async (request, reply) => {
      try {
        const user = await this.userUseCase.createUser(request.body);
        return reply.status(201).send(user);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 409;
        return reply.status(statusCode).send({ error: error.message || 'Erro interno ao criar usuário' });
      }
    });

    // ROTA: Convidar Cuidador (Protegida)
    app.post('/api/users/invite', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const adminId = request.user.id || request.user.userId;
        const user = await this.userUseCase.inviteCaregiver(adminId, request.body);
        return reply.status(201).send(user);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 400;
        return reply.status(statusCode).send({ error: error.message });
      }
    });

    // ROTA: Listar Cuidadores de um Paciente (Protegida)
    app.get('/api/users/family/:patientId', { preHandler: [authMiddleware] }, async (request, reply) => {
      try {
        const { patientId } = request.params as { patientId: string };
        const tenantId = (request as any).user.tenantId;
        const users = await this.userUseCase.getCaregivers(patientId, tenantId);
        return reply.status(200).send(users);
      } catch (error: any) {
        app.log.error(error);
        return reply.status(404).send({ error: error.message });
      }
    });

    // ROTA: Obter Usuário (Protegida)
    app.get('/api/users/:id', { preHandler: [authMiddleware] }, async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const tenantId = (request as any).user.tenantId;
        const user = await this.userUseCase.getUserById(id, tenantId);
        return reply.status(200).send(user);
      } catch (error: any) {
        app.log.error(error);
        return reply.status(404).send({ error: error.message });
      }
    });

    // ROTA: Atualizar Usuário (Protegida)
    app.put('/api/users/:id', { preHandler: [authMiddleware] }, async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const tenantId = (request as any).user.tenantId;
        const user = await this.userUseCase.updateUser(id, request.body, tenantId);
        return reply.status(200).send(user);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 404;
        return reply.status(statusCode).send({ error: error.message });
      }
    });

    // ROTA: Atualizar Preferências (Protegida)
    app.patch('/api/users/:id/preferences', { preHandler: [authMiddleware] }, async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const userIdFromToken = (request as any).user.id || (request as any).user.userId;
        
        if (id !== userIdFromToken) {
          return reply.status(403).send({ error: 'Você só pode alterar suas próprias preferências.' });
        }

        const user = await this.userUseCase.updatePreferences(id, request.body);
        return reply.status(200).send(user);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : 400;
        return reply.status(statusCode).send({ error: error.message });
      }
    });

    // ROTA: Exportar dados pessoais do titular (LGPD Art. 18, V - Portabilidade - Protegida)
    app.get('/api/users/me/export', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const userId = request.user?.id || request.user?.userId;
        if (!userId) {
          return reply.status(401).send({ error: 'Sessão inválida.' });
        }
        const exportPayload = await this.userUseCase.exportOwnData(userId);
        reply.header('Content-Disposition', 'attachment; filename="agendamed-meus-dados-lgpd.json"');
        return reply.status(200).send(exportPayload);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.message?.includes('não encontrado') ? 404 : 400;
        return reply.status(statusCode).send({ error: error.message || 'Não foi possível exportar os dados.' });
      }
    });

    // ROTA: Registrar Consentimento LGPD do usuário autenticado (Protegida)
    app.post('/api/users/me/consent', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const userId = request.user?.id || request.user?.userId;
        if (!userId) {
          return reply.status(401).send({ error: 'Sessão inválida.' });
        }
        const updated = await this.userUseCase.recordConsent(userId, request.body);
        return reply.status(200).send({
          termsAcceptedAt: updated.termsAcceptedAt,
          termsVersion: updated.termsVersion,
          privacyAcceptedAt: updated.privacyAcceptedAt,
          privacyVersion: updated.privacyVersion,
          healthDataConsentAt: updated.healthDataConsentAt,
        });
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : error.message?.includes('não encontrado') ? 404 : 400;
        const message =
          error.name === 'ZodError' && Array.isArray(error.issues) && error.issues[0]?.message
            ? error.issues[0].message
            : error.message || 'Não foi possível registrar o consentimento.';
        return reply.status(statusCode).send({ error: message });
      }
    });

    // ROTA: Excluir a própria conta (LGPD - Protegida)
    app.delete('/api/users/me', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const userId = request.user?.id || request.user?.userId;
        if (!userId) {
          return reply.status(401).send({ error: 'Sessão inválida.' });
        }
        await this.userUseCase.deleteOwnAccount(userId);
        return reply.status(204).send();
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.message?.includes('não encontrado') ? 404 : 400;
        return reply.status(statusCode).send({ error: error.message || 'Não foi possível excluir a conta.' });
      }
    });

    // ROTA: Deletar Usuário (Protegida)
    app.delete('/api/users/:id', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const targetUserId = request.params.id;
        const requesterId = request.user?.id || request.user?.userId;
        const tenantId = request.user?.tenantId;
        await this.userUseCase.deleteUser(requesterId, targetUserId, tenantId);
        return reply.status(204).send(); // 204 No Content
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.message?.includes('Apenas') || error.message?.includes('negado') ? 403 : 400;
        return reply.status(statusCode).send({ error: error.message || 'Erro ao remover cuidador' });
      }
    });

    // ROTA: Alterar cargo do usuário (Protegida, apenas ADMIN)
    app.patch('/api/users/:id/role', { preHandler: [authMiddleware] }, async (request: any, reply) => {
      try {
        const adminId = request.user?.id || request.user?.userId;
        const targetUserId = request.params.id;
        const { role } = request.body;
        
        const updatedUser = await this.userUseCase.changeUserRole(adminId, targetUserId, role);
        return reply.status(200).send(updatedUser);
      } catch (error: any) {
        app.log.error(error);
        const statusCode = error.name === 'ZodError' ? 400 : (error.message?.includes('Apenas') ? 403 : 400);
        return reply.status(statusCode).send({ error: error.message });
      }
    });

  }
}
