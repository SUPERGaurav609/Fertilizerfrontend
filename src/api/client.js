import axios from 'axios';

const envUrl = import.meta.env.VITE_API_URL;
const baseURL = !envUrl || envUrl.includes('onrender.com') ? '/api' : envUrl;

const api = axios.create({
  baseURL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fertilizer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
