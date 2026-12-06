import * as SecureStore from 'expo-secure-store';

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://agendamed-staging-836598383155.us-central1.run.app';

export const TOKEN_KEY = 'agendamed_token';

export class ApiError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

type BillingListener = (detail: string, code?: string) => void;
const billingListeners = new Set<BillingListener>();

export function subscribeBillingEvents(listener: BillingListener) {
  billingListeners.add(listener);
  return () => {
    billingListeners.delete(listener);
  };
}

function notifyBilling(detail: string, code?: string) {
  billingListeners.forEach((fn) => fn(detail, code));
}

let inMemoryToken: string | null = null;

export async function getStoredToken(): Promise<string | null> {
  if (inMemoryToken) return inMemoryToken;
  try {
    const stored = await SecureStore.getItemAsync(TOKEN_KEY);
    inMemoryToken = stored;
    return stored;
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string | null): Promise<void> {
  inMemoryToken = token;
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // Fallback silencioso em ambientes sem SecureStore
  }
}

async function request(endpoint: string, options: RequestInit = {}) {
  const token = await getStoredToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const hasBody = options.body !== undefined && options.body !== null;

  const headers: Record<string, string> = {
    ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique sua internet.');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const rawError = typeof errorData.error === 'string' ? errorData.error : '';
    const isGenericHttpError = [
      'Bad Request',
      'Unauthorized',
      'Forbidden',
      'Not Found',
      'Internal Server Error',
    ].includes(rawError);
    const rawCandidate =
      (!isGenericHttpError && rawError) ||
      errorData.message ||
      'Ocorreu um problema na comunicação com o servidor. Tente novamente.';

    let friendlyMessage = rawCandidate;
    if (typeof rawCandidate === 'string' && rawCandidate.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(rawCandidate);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.message) {
          friendlyMessage = `Verifique os dados informados: ${parsed[0].message}`;
        }
      } catch {
        // Mantém a mensagem original se não for JSON válido
      }
    }

    if (errorData.code === 'PLAN_REQUIRED' || errorData.code === 'BILLING_ACCESS_SUSPENDED') {
      notifyBilling(friendlyMessage, errorData.code);
    }

    throw new ApiError(friendlyMessage, errorData.code, response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  get: (endpoint: string) => request(endpoint, { method: 'GET' }),
  post: (endpoint: string, data: unknown) =>
    request(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  put: (endpoint: string, data: unknown) =>
    request(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (endpoint: string, data: unknown) =>
    request(endpoint, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (endpoint: string) => request(endpoint, { method: 'DELETE' }),
  upload: (endpoint: string, formData: FormData) =>
    request(endpoint, { method: 'POST', body: formData }),
};
