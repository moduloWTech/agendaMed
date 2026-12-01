import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { PatientUseCase } from './patient.usecase';
import type { IPatientRepository } from '../interfaces/patient.interface';
import type { IUserRepository } from '../interfaces/user.interface';

const userId = '11111111-1111-4111-8111-111111111111';
const tenantId = '22222222-2222-4222-8222-222222222222';

function setup() {
  const writes: any[] = [];
  const repository = {
    create: async (data: any) => { writes.push(data); return data; },
    update: async (_id: string, _tenant: string, data: any) => { writes.push(data); return data; },
    findById: async () => ({ id: 'patient', tenantId }),
  } as unknown as IPatientRepository;
  const users = { findById: async () => ({ id: userId }) } as unknown as IUserRepository;
  return { useCase: new PatientUseCase(repository, users), writes };
}

for (const operation of ['create', 'update'] as const) {
  describe(`Patient birthDate: ${operation}`, () => {
    async function execute(birthDate?: unknown) {
      const context = setup();
      const data = { name: 'Maria João', userId, tenantId, birthDate };
      if (operation === 'create') await context.useCase.createPatient(data);
      else await context.useCase.updatePatient('patient', tenantId, data);
      return context.writes[0];
    }

    for (const date of ['1955-03-11', '2000-02-29']) {
      it(`accepts calendar date ${date} without changing the day`, async () => {
        const saved = await execute(date);
        assert.equal(new Date(saved.birthDate).toISOString(), `${date}T00:00:00.000Z`);
      });
    }

    it('accepts an omitted optional date', async () => {
      assert.equal((await execute()).birthDate, undefined);
    });

    for (const value of ['1955-03-11T00:00:00.000Z', new Date('1955-03-11T00:00:00.000Z')]) {
      it('preserves compatibility with existing ISO datetime and Date inputs', async () => {
        assert.equal(new Date((await execute(value)).birthDate).toISOString(), '1955-03-11T00:00:00.000Z');
      });
    }

    for (const invalid of ['1955-02-29', '2024-02-30', '1955-13-11', '11/03/1955', '', 'invalid']) {
      it(`rejects invalid date ${JSON.stringify(invalid)} with a Portuguese message`, async () => {
        await assert.rejects(execute(invalid), (error: unknown) => {
          assert.ok(error instanceof z.ZodError);
          assert.equal(error.issues[0].message, 'Informe uma data de nascimento válida.');
          assert.deepEqual(error.issues[0].path, ['birthDate']);
          return true;
        });
      });
    }
  });
}
