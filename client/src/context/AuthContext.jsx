import { createContext, useContext, useState } from 'react';
import axios from 'axios';
import { isLoopbackUrl } from './networkConfig';

const AuthContext = createContext();
const productionApiUrl = 'https://protalsuholat-l7nc.vercel.app/api';
const configuredApiUrl = import.meta.env.VITE_API_URL;

export const api = axios.create({
  baseURL: import.meta.env.PROD && isLoopbackUrl(configuredApiUrl)
    ? productionApiUrl
    : configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : productionApiUrl),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sahulatToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sahulatUser'));
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  const persistUser = (nextUser) => {
    localStorage.setItem('sahulatUser', JSON.stringify(nextUser));
    setUser(nextUser);
    return nextUser;
  };

  const login = async (data) => {
    const response = await api.post('/auth/login', data);
    localStorage.setItem('sahulatToken', response.data.token);
    return persistUser(response.data.user);
  };

  const register = async (data) => {
    const response = await api.post('/auth/register', data);
    localStorage.setItem('sahulatToken', response.data.token);
    return persistUser(response.data.user);
  };

  const registerAdmin = async (data) => {
    const response = await api.post('/auth/admin-register', data);
    localStorage.setItem('sahulatToken', response.data.token);
    return persistUser(response.data.user);
  };

  const claimAdmin = async (data) => {
    const response = await api.post('/auth/admin-claim', data);
    localStorage.setItem('sahulatToken', response.data.token);
    return persistUser(response.data.user);
  };

  const updateProfile = async (data) => {
    const response = await api.patch('/profile', data);
    return persistUser(response.data.user);
  };

  const changePassword = async (data) => {
    const response = await api.patch('/profile/password', data);
    localStorage.setItem('sahulatToken', response.data.token);
    return persistUser(response.data.user);
  };

  const logout = () => {
    localStorage.removeItem('sahulatToken');
    localStorage.removeItem('sahulatUser');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, login, register, registerAdmin, claimAdmin, updateProfile, changePassword, logout, loading, setLoading,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
