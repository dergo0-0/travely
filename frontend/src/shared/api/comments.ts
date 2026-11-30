import { apiRequest } from './client';

export type PostComment = { id: number; post: number; parent: number | null; body: string; author: string; author_id: number; created_at: string };

export async function getComments(postId: number, signal?: AbortSignal): Promise<PostComment[]> {
  const response = await apiRequest(`/city-posts/${postId}/comments/`, { signal });
  if (!response.ok) throw new Error('Не вдалося завантажити відповіді.');
  const payload = await response.json() as PostComment[] | { results: PostComment[] };
  return Array.isArray(payload) ? payload : payload.results;
}

export async function addComment(postId: number, body: string, parent?: number | null): Promise<PostComment> {
  const response = await apiRequest(`/city-posts/${postId}/comments/`, { method: 'POST', body: JSON.stringify({ body, parent: parent ?? null }) });
  if (!response.ok) throw new Error('Не вдалося опублікувати відповідь.');
  return response.json() as Promise<PostComment>;
}
