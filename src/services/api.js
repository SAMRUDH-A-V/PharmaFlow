const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
const TOKEN_KEY = 'pharmaflow_token';
const ROLE_KEY = 'pharmaflow_role';
const USER_KEY = 'pharmaflow_user';

function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiRequest(path, {
  body,
  token: explicitToken,
  auth = true,
  redirectOnUnauthorized = true,
  headers = {},
  ...options
} = {}) {
  const requestHeaders = { ...headers };
  const token = auth ? (explicitToken || localStorage.getItem(TOKEN_KEY)) : null;
  if (body !== undefined) requestHeaders['Content-Type'] = 'application/json';
  if (token) requestHeaders.Authorization = `Bearer ${token}`;
  if (!auth) delete requestHeaders.Authorization;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, {
      ...options,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (_error) {
    const frontendOrigin = typeof window !== 'undefined' ? window.location.origin : 'this frontend';
    throw new Error(
      `Could not connect to the PharmaFlow API at ${API_BASE_URL} from ${frontendOrigin}. ` +
      'Check that the backend is running and that its CORS allow-list includes this frontend origin.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (response.status === 401 && auth) {
    clearStoredSession();
    if (redirectOnUnauthorized && window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  }

  if (!response.ok) {
    const message = data && typeof data === 'object' && data.message
      ? data.message
      : `Request failed with status ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
