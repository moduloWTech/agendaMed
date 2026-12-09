export const INVALID_TIME_MESSAGE = 'Informe uma hora de 00 a 23 e minutos de 00 a 59.';

export function normalizeTime(value: string): string | null {
  const match = /^(\d{1,2})(?::(\d{0,2}))?$/.exec(value.trim());
  if (!match || Number(match[1]) > 23 || Number(match[2] ?? '') > 59) return null;
  return `${match[1].padStart(2, '0')}:${(match[2] ?? '').padStart(2, '0')}`;
}
