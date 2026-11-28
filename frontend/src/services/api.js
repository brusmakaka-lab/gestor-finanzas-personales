import axios from "axios";

export const TOKEN_KEY = "finanzas.token.v1";
export function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  timeout: import.meta.env.PROD ? 90000 : 15000,
});

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !/\/auth\/(login|register)$/.test(error.config?.url || "")
    ) {
      window.dispatchEvent(new Event("finanzas:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED")
    return "La conexión tardó demasiado. Intenta nuevamente.";
  return "No pudimos conectar con el servidor. Comprueba que el backend esté ejecutándose.";
}
export default api;
