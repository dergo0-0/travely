import { apiRequest } from './client';
import { canonicalCity } from '../city';

export type Location = {
  id: number;
  name: string;
  country: string;
  city: string;
  category: string;
  address: string;
  description: string;
  image: string | null;
  photos: string[];
  latitude: number | null;
  longitude: number | null;
};

export async function searchLocations(query: string, signal?: AbortSignal) {
  // Include old Cyrillic rows until every deployed API uses the canonical city key.
  const response = await apiRequest('/locations/?search=', { signal });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  const locations = await parseLocations(response);
  const raw = query.trim().toLocaleLowerCase('uk');
  if (!raw) return locations;
  const english = canonicalCity(query).toLocaleLowerCase('en');
  return locations.filter((location) =>
    [location.name, location.city, location.country, location.category].some((value) => value.toLocaleLowerCase('uk').includes(raw))
    || location.city.toLocaleLowerCase('en').includes(english)
  );
}

async function parseLocations(response: Response): Promise<Location[]> {
  const results: unknown = await response.json();
  if (!Array.isArray(results)) {
    throw new Error('Unexpected locations response');
  }

  return (results as Location[]).map((location) => ({ ...location, city: canonicalCity(location.city) }));
}
