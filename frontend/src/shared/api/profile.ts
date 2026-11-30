import { apiRequest } from './client';

export type Profile = { id: number; username?: string; nickname: string; bio: string; phone: string; avatar: string | null };

export async function getProfile(userId?: number, signal?: AbortSignal): Promise<Profile> {
  const path = userId ? `/profiles/${userId}/` : '/profile/me/';
  const response = await apiRequest(path, { signal });
  if (!response.ok) throw new Error('Не вдалося завантажити профіль.');
  return response.json() as Promise<Profile>;
}

export async function saveProfile(form: FormData): Promise<Profile> {
  const response = await apiRequest('/profile/me/', { method: 'PATCH', body: form });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as Record<string, string[]>;
    throw new Error(payload.nickname?.[0] || payload.avatar?.[0] || payload.phone?.[0] || 'Не вдалося зберегти профіль.');
  }
  return response.json() as Promise<Profile>;
}
