import { apiRequest } from './client';

export function withoutCityDigits(value: string): string {
  return value.replace(/\p{N}/gu, '');
}

export async function resolveCity(value: string): Promise<string> {
  const city = value.trim().replace(/\s+/g, ' ');
  if (!city) throw new Error('Вкажіть місто для пошуку.');
  if (/\p{N}/u.test(city)) throw new Error('У назві міста не може бути цифр.');
  const response = await apiRequest(`/cities/resolve/?q=${encodeURIComponent(city)}`);
  const payload = await response.json().catch(() => ({})) as { city?: string; detail?: string };
  if (!response.ok || !payload.city) {
    throw new Error(payload.detail || 'Не вдалося перевірити місто. Спробуйте ще раз.');
  }
  return payload.city;
}
