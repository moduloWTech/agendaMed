import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { api } from '../services/api';
import { ProfileScreen } from './ProfileScreen';

vi.mock('../services/api', () => ({ api: { get: vi.fn() } }));
vi.mock('../services/supabase', () => ({ useRealtimeSync: vi.fn() }));
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'admin', name: 'Titular', role: 'ADMIN' }, activePatient: null }),
}));
vi.mock('../contexts/PwaUpdateContext', () => ({ usePwaUpdate: () => ({ needRefresh: false }) }));
vi.mock('../hooks/usePwaInstall', () => ({ usePwaInstall: () => ({ isInstalled: true }) }));

const day = 86_400_000;
const family = { enabled: true, plan: 'FAMILY', price: 19.9, storageUsedBytes: 0, storageLimitBytes: 104857600 };

beforeEach(() => vi.stubEnv('VITE_BILLING_ENABLED', 'true'));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

test.each([
  [15 * day, 'Faltam 15 dias'],
  [day / 2, 'Falta 1 dia'],
])('o perfil mostra o tempo restante do bônus nas duas larguras de tela', async (remaining, countdown) => {
  vi.mocked(api.get).mockResolvedValue({
    ...family,
    trialUntil: new Date(Date.now() + remaining).toISOString(),
    paidUntil: null,
  });
  render(<ProfileScreen />);
  expect(await screen.findByText(countdown)).toBeInTheDocument();
  expect(screen.getByText(`Bônus do plano Família · ${countdown}`)).toBeInTheDocument();
  expect(screen.getByText('Ao fim do bônus, sua família volta ao plano Gratuito sem cobrança.')).toBeInTheDocument();
});

test('assinatura válida mantém o mesmo perfil mesmo se o bônus ainda estiver vigente', async () => {
  vi.mocked(api.get).mockResolvedValue({
    ...family,
    trialUntil: new Date(Date.now() + day).toISOString(),
    paidUntil: new Date(Date.now() + 2 * day).toISOString(),
  });
  render(<ProfileScreen />);
  expect(await screen.findByText('Plano Família Ativo')).toBeInTheDocument();
  expect(screen.queryByText('Plano Família em teste')).not.toBeInTheDocument();
});

test('plano gratuito após o vencimento não exibe contagem do bônus', async () => {
  vi.mocked(api.get).mockResolvedValue({
    ...family,
    plan: 'FREE',
    trialUntil: new Date(Date.now() - day).toISOString(),
    paidUntil: null,
  });
  render(<ProfileScreen />);
  expect(await screen.findByText('Plano Gratuito')).toBeInTheDocument();
  expect(screen.queryByText('Plano Família em teste')).not.toBeInTheDocument();
});
