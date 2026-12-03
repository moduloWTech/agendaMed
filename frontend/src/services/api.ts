export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) { super(message); this.code = code; }
}

export const api = {
  get: async (endpoint: string) => {
    return request(endpoint, 'GET');
  },
  post: async (endpoint: string, body: any, options?: { isMultipart?: boolean }) => {
    return request(endpoint, 'POST', body, options);
  },
  put: async (endpoint: string, body: any, options?: { isMultipart?: boolean }) => {
    return request(endpoint, 'PUT', body, options);
  },
  patch: async (endpoint: string, body: any, options?: { isMultipart?: boolean }) => {
    return request(endpoint, 'PATCH', body, options);
  },
  delete: async (endpoint: string) => {
    return request(endpoint, 'DELETE');
  },
};

async function request(endpoint: string, method: string, body?: any, options?: { isMultipart?: boolean }) {
  const token = localStorage.getItem('@agendaMed:token');
  
  const headers: Record<string, string> = {};
  
  // Apenas define Content-Type como application/json se houver um corpo (body) a ser enviado
  if (!options?.isMultipart && body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333';
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: options?.isMultipart ? body : (body ? JSON.stringify(body) : undefined),
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('@agendaMed:token');
      localStorage.removeItem('@agendaMed:user');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    const errorData = await response.json().catch(() => ({}));
    if (errorData.code === 'BILLING_ACCESS_SUSPENDED') window.dispatchEvent(new Event('billing:suspended'));
    if (errorData.code === 'PLAN_REQUIRED') window.dispatchEvent(new CustomEvent('billing:required', { detail: errorData.message || errorData.error }));
    throw new ApiError(errorData.message || errorData.error || `HTTP Error ${response.status}`, errorData.code);
  }

  // Se for 204 No Content, retorna nulo para não quebrar no JSON
  if (response.status === 204) {
    return null;
  }

  return response.json();
}
