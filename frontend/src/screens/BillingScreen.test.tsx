import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, test, expect, afterEach } from 'vitest';
import { BillingScreen } from './BillingScreen';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
const free = { enabled: true, plan: 'FREE', price: 19.9, status: 'FREE', paidUntil: null, hasSubscription: false, storageUsedBytes: 0, storageLimitBytes: 104857600 };
afterEach(() => { cleanup(); vi.resetAllMocks(); });
test('administrador vê assinatura e cuidador não vê ações administrativas', async () => {
  vi.mocked(api.get).mockResolvedValue(free);
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'CARE_GIVER' } } as any);
  render(<BillingScreen />);
  await screen.findByText('Plano atual: Gratuito');
  expect(screen.queryByRole('button', { name: 'Assinar Família' })).not.toBeInTheDocument();
  cleanup();
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'ADMIN' } } as any);
  render(<BillingScreen />);
  expect(await screen.findByRole('button', { name: 'Assinar Família' })).toBeInTheDocument();
});
test('cancelar exige confirmação em modal e não elimina o período pago', async () => {
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'ADMIN' } } as any);
  const paid = { ...free, plan: 'FAMILY', hasSubscription: true, status: 'authorized', paidUntil: '2027-01-01T12:00:00Z' };
  vi.mocked(api.get).mockResolvedValue(paid);
  vi.mocked(api.post).mockResolvedValue({ ...paid, status: 'cancelled' });
  render(<BillingScreen />);
  await userEvent.click(await screen.findByRole('button', { name: 'Cancelar renovação' }));
  expect(api.post).not.toHaveBeenCalled();
  const buttons = screen.getAllByRole('button', { name: 'Cancelar renovação' });
  await userEvent.click(buttons[buttons.length - 1]);
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/billing/cancel', {}));
  expect(await screen.findByText('Plano atual: Família')).toBeInTheDocument();
});
test('contas anteriores não recebem oferta de assinatura', async () => {
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'ADMIN' } } as any);
  vi.mocked(api.get).mockResolvedValue({ ...free, enabled: false, plan: 'LEGACY' });
  render(<BillingScreen />);
  await screen.findByText(/Seu acesso atual está preservado/);
  expect(screen.queryByRole('button', { name: 'Assinar Família' })).not.toBeInTheDocument();
});

test.each([
  ['ADMIN', false, 'Assinar Família'],
  ['ADMIN', true, 'Continuar pagamento'],
  ['CARE_GIVER', false, null],
])('adesão durante o bônus respeita papel e estado da assinatura', async (role, pending, action) => {
  vi.mocked(useAuth).mockReturnValue({ user: { role } } as any);
  vi.mocked(api.get).mockResolvedValue({
    ...free, plan: 'FAMILY', trialUntil: new Date(Date.now() + 86_400_000).toISOString(),
    status: pending ? 'pending' : 'FREE', hasSubscription: pending,
  });
  render(<BillingScreen />);
  expect(await screen.findByText('Plano atual: Família em teste')).toBeInTheDocument();
  expect(screen.getByText('Falta 1 dia')).toBeInTheDocument();
  if (action) {
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
  } else {
    expect(screen.queryByRole('button', { name: /Assinar Família|Continuar pagamento/ })).not.toBeInTheDocument();
  }
});

test('acesso pago vigente prevalece sobre o bônus e oculta o botão de adesão', async () => {
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'ADMIN' } } as any);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
  vi.mocked(api.get).mockResolvedValue({
    ...free, plan: 'FAMILY', trialUntil: tomorrow, paidUntil: tomorrow, status: 'authorized', hasSubscription: true,
  });
  render(<BillingScreen />);
  expect(await screen.findByText('Plano atual: Família')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Assinar Família' })).not.toBeInTheDocument();
});

test('atualizar pagamento durante o bônus não anuncia pagamento sem validade paga', async () => {
  const pendingTrial = {
    ...free, plan: 'FAMILY', trialUntil: new Date(Date.now() + 86_400_000).toISOString(),
    status: 'pending', hasSubscription: true,
  };
  vi.mocked(useAuth).mockReturnValue({ user: { role: 'ADMIN' } } as any);
  vi.mocked(api.get).mockResolvedValue(pendingTrial);
  vi.mocked(api.post).mockResolvedValue(pendingTrial);
  render(<BillingScreen />);
  await userEvent.click(await screen.findByRole('button', { name: 'Atualizar situação do pagamento' }));
  expect(await screen.findByText(/Ainda não há pagamento aprovado/)).toBeInTheDocument();
});
