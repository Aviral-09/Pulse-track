/**
 * Frontend Auth Utility:
 * Manages JWT bearer tokens for authenticated API calls.
 */

const DEFAULT_TEST_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3OGFlZGQ2YS05OWM4LTQ2Y2QtYTRhZS01NTJkZGUyNDU5MTEiLCJlbWFpbCI6InVzZXJAZXhhbXBsZS5jb20iLCJyb2xlIjoiYXV0aGVudGljYXRlZCJ9.signature';

export const getAuthToken = () => {
  let token = localStorage.getItem('pulse_auth_token');
  if (!token) {
    token = DEFAULT_TEST_TOKEN;
    localStorage.setItem('pulse_auth_token', token);
  }
  return token;
};

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('pulse_auth_token', token);
  } else {
    localStorage.removeItem('pulse_auth_token');
  }
};

export const getAuthHeader = () => {
  const token = getAuthToken();
  return { Authorization: `Bearer ${token}` };
};
