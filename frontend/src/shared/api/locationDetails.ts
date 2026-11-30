import { apiRequest } from './client';
import type { Location } from './locations';
import { canonicalCity } from '../city';

export type LocationDetail = Omit<Location, 'latitude' | 'longitude'> & {
  latitude: number | null;
  longitude: number | null;
  submitted_by: string | null;
};

export type NewLocation = Pick<Location, 'name' | 'country' | 'city' | 'category' | 'address' | 'description'> & {
  latitude?: number;
  longitude?: number;
};

export async function getLocation(id: number, signal?: AbortSignal): Promise<LocationDetail> {
  const response = await apiRequest(`/locations/${id}/`, { signal });
  if (!response.ok) {
    throw new Error(response.status === 404
      ? 'Цю локацію не знайдено.'
      : 'Не вдалося завантажити локацію. Спробуйте ще раз.');
  }
  const location = await response.json() as LocationDetail;
  return { ...location, city: canonicalCity(location.city) };
}

export async function createLocation(location: NewLocation, images: File[] = []): Promise<LocationDetail> {
  const form = new FormData();
  Object.entries({ ...location, city: canonicalCity(location.city) }).forEach(([key, value]) => form.set(key, String(value)));
  if (images[0]) form.set('image', images[0]);
  images.slice(1).forEach((image) => form.append('extra_photos', image));
  const response = await apiRequest('/locations/', {
    method: 'POST',
    body: form,
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Увійдіть у профіль, щоб додати локацію.');
    }
    const payload: unknown = await response.json().catch(() => null);
    if (payload && typeof payload === 'object') {
      const fields = payload as Record<string, unknown>;
      for (const key of ['name', 'country', 'city', 'latitude', 'longitude', 'category', 'address', 'description', 'image', 'extra_photos', 'non_field_errors', 'detail']) {
        const value = fields[key];
        const message = Array.isArray(value) ? value[0] : value;
        if (typeof message === 'string') throw new Error(message);
      }
    }
    throw new Error(response.status >= 500
      ? 'Сервер зараз недоступний. Спробуйте зберегти локацію пізніше.'
      : 'Не вдалося додати локацію. Перевірте поля та спробуйте ще раз.');
  }
  const created = await response.json() as LocationDetail;
  return { ...created, city: canonicalCity(created.city) };
}
