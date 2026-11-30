import { apiRequest } from './client';
import { canonicalCity } from '../city';

export type CityCover = { id: number; city: string; image: string; uploaded_by: string; uploaded_by_id: number; updated_at: string };
export type CityPost = { id: number; city: string; title: string; body: string; image: string | null; author: string; author_id: number; author_avatar: string | null; created_at: string; updated_at: string };

async function readList<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const response = await apiRequest(path, { signal });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  const payload: unknown = await response.json();
  if (Array.isArray(payload)) return payload as T[];
  if (typeof payload === 'object' && payload !== null && 'results' in payload && Array.isArray(payload.results)) return payload.results as T[];
  throw new Error('Unexpected response');
}

export function getCityCovers(city: string, signal?: AbortSignal) {
  return readList<CityCover>('/city-covers/', signal).then((covers) => covers
    .filter((cover) => !city || canonicalCity(cover.city) === canonicalCity(city))
    .map((cover) => ({ ...cover, city: canonicalCity(cover.city) }))
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at)));
}

export function getCityPosts(city: string, signal?: AbortSignal) {
  return readList<CityPost>('/city-posts/', signal).then((posts) => posts
    .filter((post) => !city || canonicalCity(post.city) === canonicalCity(city))
    .map((post) => ({ ...post, city: canonicalCity(post.city) })));
}

export async function getCityPost(id: number, signal?: AbortSignal): Promise<CityPost> {
  const response = await apiRequest(`/city-posts/${id}/`, { signal });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  const post = await response.json() as CityPost;
  return { ...post, city: canonicalCity(post.city) };
}

async function submit<T>(path: string, method: 'POST' | 'PATCH', form: FormData): Promise<T> {
  const response = await apiRequest(path, { method, body: form });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error('Увійдіть у профіль, щоб зберегти зміни.');
    const payload: unknown = await response.json().catch(() => null);
    if (payload && typeof payload === 'object') {
      const fields = payload as Record<string, unknown>;
      for (const key of ['image', 'city', 'title', 'body', 'non_field_errors', 'detail']) {
        const value = fields[key];
        const message = Array.isArray(value) ? value[0] : value;
        if (typeof message === 'string') throw new Error(message);
      }
    }
    throw new Error(response.status >= 500
      ? 'Сервер не зміг зберегти файл. Спробуйте пізніше.'
      : 'Не вдалося зберегти. Перевірте файл та спробуйте ще раз.');
  }
  return response.json() as Promise<T>;
}

export function saveCityCover(city: string, image: File, existingId?: number) {
  const form = new FormData();
  form.set('city', canonicalCity(city));
  form.set('image', image);
  return submit<CityCover>(existingId ? `/city-covers/${existingId}/` : '/city-covers/', existingId ? 'PATCH' : 'POST', form)
    .then((cover) => ({ ...cover, city: canonicalCity(cover.city) }));
}

export function saveCityPost(city: string, title: string, body: string, image?: File | null, existingId?: number) {
  const form = new FormData();
  form.set('city', canonicalCity(city));
  form.set('title', title);
  form.set('body', body);
  if (image) form.set('image', image);
  return submit<CityPost>(existingId ? `/city-posts/${existingId}/` : '/city-posts/', existingId ? 'PATCH' : 'POST', form)
    .then((post) => ({ ...post, city: canonicalCity(post.city) }));
}
