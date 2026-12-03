import { render, screen, waitFor, cleanup, act } from '@testing-library/react';
import { test, expect, vi, afterEach } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';
import { api, ApiError } from '../services/api';
vi.mock('../services/push', () => ({ subscribeToPushNotifications: vi.fn() }));
function Probe() {
  const { billingRestricted, isAuthenticated } = useAuth();
  return <div>{isAuthenticated ? 'Autenticado' : 'Sem sessão'} / {billingRestricted ? 'Acesso suspenso' : 'Acesso normal'}</div>;
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });
test('plano expirado mantém sessão para consultar assinatura, sem acesso a pacientes', async () => {
  localStorage.setItem('@agendaMed:token', 'fake');
  localStorage.setItem('@agendaMed:user', JSON.stringify({ id: 'caregiver', role: 'CARE_GIVER' }));
  vi.spyOn(api, 'get').mockImplementation(async url => {
    if (url.includes('/users/')) throw new ApiError('Acesso compartilhado suspenso', 'BILLING_ACCESS_SUSPENDED');
    throw new ApiError('Acesso compartilhado suspenso', 'BILLING_ACCESS_SUSPENDED');
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<AuthProvider><Probe /></AuthProvider>);
  await waitFor(() => expect(screen.getByText('Autenticado / Acesso suspenso')).toBeInTheDocument());
  expect(localStorage.getItem('@agendaMed:token')).toBe('fake');
});
test('notificação de suspensão durante a sessão atualiza o fluxo', async () => {
  render(<AuthProvider><Probe /></AuthProvider>);
  act(() => window.dispatchEvent(new Event('billing:suspended')));
  expect(screen.getByText('Sem sessão / Acesso suspenso')).toBeInTheDocument();
});
