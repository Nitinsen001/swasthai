import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
});

// Inject JWT token on every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('swasthai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('swasthai_token');
      localStorage.removeItem('swasthai_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;
