import axios from "axios";

const envApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

export const serverUrl = import.meta.env.DEV
  ? "http://localhost:5000"
  : envApiUrl || "https://protalsuholat-production.up.railway.app";

export const api = axios.create({
  baseURL: import.meta.env.DEV
    ? "http://localhost:5000/api"
    : `${serverUrl}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sahulat_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const imageUrl = (url) =>
  url ? (url.startsWith("http") ? url : `${serverUrl}${url || ""}`) : "";