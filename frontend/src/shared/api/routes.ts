import { apiRequest } from './client';

export type RoutePoint = { lat: number; lng: number };
export type TravelRoute = {
  id: number; title: string; description: string; city: string; country: string;
  start_date: string | null; min_people: number; points: RoutePoint[]; image: string | null;
  author: string; author_id: number; rating: number | null; ratings_count: number;
  my_rating: number | null; created_at: string;
};

async function readResponse(response: Response): Promise<TravelRoute> {
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
    const issue = Object.values(payload).find((value) => Array.isArray(value) && typeof value[0] === 'string') as string[] | undefined;
    throw new Error(issue?.[0] || (typeof payload.detail === 'string' ? payload.detail : 'Не вдалося зберегти маршрут.'));
  }
  return response.json() as Promise<TravelRoute>;
}

export async function getRoutes(signal?: AbortSignal): Promise<TravelRoute[]> {
  const response = await apiRequest('/routes/', { signal });
  if (!response.ok) throw new Error('Не вдалося завантажити маршрути.');
  const payload = await response.json() as TravelRoute[] | { results: TravelRoute[] };
  return Array.isArray(payload) ? payload : payload.results;
}

export async function getRoute(id: number, signal?: AbortSignal) {
  return readResponse(await apiRequest(`/routes/${id}/`, { signal }));
}

export async function saveRoute(form: FormData) {
  return readResponse(await apiRequest('/routes/', { method: 'POST', body: form }));
}

export async function rateRoute(id: number, score: number) {
  return readResponse(await apiRequest(`/routes/${id}/rating/`, { method: 'PUT', body: JSON.stringify({ score }) }));
}
