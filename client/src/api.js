const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'incidentdesk.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** One place for headers, JSON and errors, so pages only deal with data. */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = tokenStore.get();
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the server. Check your connection.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // An expired token signs the user out; a failed login must not.
    if (response.status === 401 && token && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('session-expired'));
    }
    const error = new Error(data?.error?.message || 'Request failed. Is the API running?');
    error.details = data?.error?.details;
    throw error;
  }
  return data;
}
