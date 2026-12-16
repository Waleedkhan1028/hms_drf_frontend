export const API_ORIGIN = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const API_BASE_URL = `${API_ORIGIN}/api`;

export function buildChatWsUrl(roomId: number, token: string | null): string {
  const wsOrigin = API_ORIGIN.replace(/^http/i, 'ws');
  return `${wsOrigin}/ws/chat/${roomId}/?token=${encodeURIComponent(token || '')}`;
}
