import axios from 'axios';

const apiClient = axios.create({
  // Tambahkan /v1 di sini
  baseURL: 'http://127.0.0.1:8000/api/v1',
  headers: {
    'Accept': 'application/json',
  },
  withCredentials: true, 
});

export default apiClient;