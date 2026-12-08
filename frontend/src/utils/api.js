const BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Small fetch wrapper attaching Bearer token and surfacing HTTP status + message
export const apiRequest = async (path, options = {}) => {
  const { token, body, headers = {}, ...rest } = options;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.message || 'Request failed');
    error.status = response.status;
    error.errors = payload.errors;
    throw error;
  }

  return payload;
};
