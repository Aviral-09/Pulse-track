/**
 * Frontend Auth Utility:
 * Manages JWT bearer tokens for authenticated API calls.
 */

export const getAuthToken = () => {
  return typeof localStorage !== 'undefined' ? localStorage.getItem('pulse_auth_token') : null;
};

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('pulse_auth_token', token);
  } else {
    localStorage.removeItem('pulse_auth_token');
    localStorage.removeItem('pulse_refresh_token');
  }
};

export const getAuthHeader = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

let refreshRequest;
export const refreshAuthToken = () => {
  if (refreshRequest) return refreshRequest;
  const refreshToken = typeof localStorage !== 'undefined' ? localStorage.getItem('pulse_refresh_token') : null;
  const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!refreshToken || !url || !key) return Promise.resolve(null);

  refreshRequest = fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key },
    body: JSON.stringify({ refresh_token: refreshToken })
  }).then(async response => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
      setAuthToken(null);
      return null;
    }
    setAuthToken(data.access_token);
    if (data.refresh_token) localStorage.setItem('pulse_refresh_token', data.refresh_token);
    return data.access_token;
  }).catch(() => null).finally(() => { refreshRequest = null; });
  return refreshRequest;
};
