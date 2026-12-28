import { formError } from '../fields';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // Axios sends objects as JSON and lets the browser set multipart boundaries for files.
});

apiClient.interceptors.request.use((config) => {
  // Stop invalid form data before sending it.
  if (config.data && !(config.data instanceof FormData)) {
    const message = formError(config.data, config.url === '/auth/register');
    if (message) {
      if (!config.url?.startsWith('/auth/')) window.alert(message);
      throw Object.assign(new Error(message), { response: { status: 400, data: { message } } });
    }
  }
  const token = localStorage.getItem('sa_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem('sa_token');
    }
    if (error.response?.status === 400 && error.config?.url !== '/study/resume' && !error.config?.url?.startsWith('/auth/')) {
      const reason = error.response.data?.message;
      if (reason) window.alert([reason].flat().join(' '));
    }
    return Promise.reject(error);
  },
);
