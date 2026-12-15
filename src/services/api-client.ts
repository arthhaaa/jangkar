import axios from 'axios';

// NEXT_PUBLIC_API_URL should point to the backend API root, for example
// http://127.0.0.1:8000/api locally or https://api.example.com/api in production.
const apiRoot = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
const apiBaseUrl = apiRoot
  ? apiRoot.endsWith('/v1') ? apiRoot : `${apiRoot}/v1`
  : undefined;

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Accept': 'application/json',
  },
  withCredentials: true, 
});

export default apiClient;
