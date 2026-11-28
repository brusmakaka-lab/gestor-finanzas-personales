import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api, { TOKEN_KEY, readToken, errorMessage } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* Una sesión sin almacenamiento se descarta en memoria. */
    }
    setUser(null);
    setSessionError("");
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const restore = async () => {
      if (!readToken()) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get("/auth/me", {
          signal: controller.signal,
        });
        if (active) setUser(data.user);
      } catch (error) {
        if (active && error.code !== "ERR_CANCELED") {
          if (error.response?.status === 401) logout();
          else setSessionError(errorMessage(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    restore();
    const unauthorized = () => {
      logout();
      setSessionError("Tu sesión venció. Inicia sesión nuevamente.");
    };
    const storage = (event) => {
      if (event.key === TOKEN_KEY) window.location.reload();
    };
    window.addEventListener("finanzas:unauthorized", unauthorized);
    window.addEventListener("storage", storage);
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener("finanzas:unauthorized", unauthorized);
      window.removeEventListener("storage", storage);
    };
  }, [logout]);

  async function authenticate(mode, values) {
    const { data } = await api.post(`/auth/${mode}`, values);
    try {
      localStorage.setItem(TOKEN_KEY, data.token);
    } catch {
      throw new Error(
        "Activa el almacenamiento local del navegador para iniciar sesión.",
      );
    }
    setSessionError("");
    setUser(data.user);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionError, authenticate, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth requiere AuthProvider.");
  return context;
}
