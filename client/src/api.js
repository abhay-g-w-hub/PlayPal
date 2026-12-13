import axios from 'axios';

// All requests go to /api/... on the same address the page was loaded from.
// (Vite's proxy in development, Nginx inside Docker.)
const api = axios.create({ baseURL: '/api' });

// Attach the login token to every request automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('playpal_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any axios error into a readable message for the UI.
export function errorMessage(err) {
  return err?.response?.data?.message || (err?.response ? 'Something went wrong' : 'Cannot reach the server');
}

export default api;
