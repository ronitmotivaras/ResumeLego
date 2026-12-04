import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCheck =
      url.includes('/auth/me') ||
      url.includes('/auth/login') ||
      url.includes('/auth/signup');
    const isAuthPage =
      window.location.pathname === '/login' ||
      window.location.pathname === '/signup';

    if (status === 401 && !isAuthCheck && !isAuthPage) {
      toast.error('Session expired, please log in again');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
