import { apiRequest } from './client';

export type AddressMatch = { label: string; lat: number; lng: number };

export async function searchAddress(address: string, city: string, country: string, signal?: AbortSignal): Promise<AddressMatch[]> {
  const params = new URLSearchParams({ address, city, country });
  const response = await apiRequest(`/geocode/?${params}`, { signal });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail = payload && typeof payload === 'object' && 'detail' in payload ? payload.detail : null;
    throw new Error(typeof detail === 'string' ? detail : 'Не вдалося знайти адресу. Спробуйте ще раз.');
  }
  return await response.json() as AddressMatch[];
}
