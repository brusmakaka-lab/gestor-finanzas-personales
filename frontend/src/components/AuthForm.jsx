import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import AuthLayout from "./AuthLayout";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

export default function AuthForm({ register = false }) {
  const { authenticate, sessionError } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const update = (event) =>
    setValues((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    setError("");
    try {
      await authenticate(
        register ? "register" : "login",
        register ? values : { email: values.email, password: values.password },
      );
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response || requestError.code
          ? errorMessage(requestError)
          : requestError.message,
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        EMPIEZA POR TI
      </span>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        {register ? "Crea tu cuenta" : "Qué bueno verte"}
      </h2>
      <p className="mb-8 mt-3 leading-relaxed text-slate-500 dark:text-slate-400">
        {register
          ? "Tu primer paso hacia unas finanzas más organizadas."
          : "Ingresa a tu espacio y toma el control de tus finanzas."}
      </p>
      <form className="space-y-5" onSubmit={submit}>
        <fieldset disabled={loading} className="space-y-5 disabled:opacity-70">
          <legend className="sr-only">
            {register ? "Datos de registro" : "Credenciales"}
          </legend>
          {register && (
            <div>
              <label className="field-label" htmlFor="name">
                Tu nombre
              </label>
              <input
                className="input"
                id="name"
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                required
                value={values.name}
                onChange={update}
                placeholder="¿Cómo te llamas?"
              />
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="email">
              Correo electrónico
            </label>
            <input
              className="input"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={values.email}
              onChange={update}
              placeholder="nombre@ejemplo.com"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="password">
              Contraseña
            </label>
            <div className="relative">
              <input
                className="input pr-12"
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={8}
                required
                value={values.password}
                onChange={update}
                placeholder="Al menos 8 caracteres"
              />
              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                className="absolute right-2 top-1.5 rounded-lg p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {register && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Usa al menos 8 caracteres. Máximo 72 bytes.
              </p>
            )}
          </div>
        </fieldset>
        {(error || sessionError) && (
          <p role="alert" className="error-message">
            {error || sessionError}
          </p>
        )}
        <button
          type="submit"
          className="primary-button w-full"
          disabled={loading}
        >
          {loading && <LoaderCircle className="animate-spin" size={18} />}
          {loading
            ? "Un momento…"
            : register
              ? "Crear mi cuenta"
              : "Iniciar sesión"}
        </button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">
        {register ? "¿Ya tienes una cuenta?" : "¿Es tu primera vez?"}{" "}
        <Link
          to={register ? "/login" : "/register"}
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {register ? "Inicia sesión" : "Crea una cuenta"}
        </Link>
      </p>
    </AuthLayout>
  );
}
