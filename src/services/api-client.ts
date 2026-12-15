import axios from 'axios';

// Browser calls always stay same-origin. Only server-side code reads the
// backend URL and shared frontend key.
const configuredApiRoot = (typeof window === 'undefined'
  ? process.env.BACKEND_API_URL
  : undefined)?.replace(/\/+$/, '');
const serverApiBaseUrl = configuredApiRoot
  ? configuredApiRoot.endsWith('/v1') ? configuredApiRoot : `${configuredApiRoot.replace(/\/api$/, '')}/api/v1`
  : undefined;

const apiClient = axios.create({
  baseURL: typeof window === 'undefined' ? serverApiBaseUrl : '/api/proxy',
  headers: {
    'Accept': 'application/json',
    ...(typeof window === 'undefined' && process.env.FRONTEND_PROXY_SECRET
      ? { 'X-Frontend-Key': process.env.FRONTEND_PROXY_SECRET }
      : {}),
  },
  withCredentials: true, 
});

export default apiClient;
