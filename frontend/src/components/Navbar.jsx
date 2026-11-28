import { ChartNoAxesCombined, LogOut, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">
        <a
          href="/dashboard"
          className="flex items-center gap-3 text-slate-900"
          aria-label="Finanzas, ir al inicio"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Wallet size={23} />
          </span>
          <span className="text-xl font-bold tracking-tight">
            finanzas<span className="text-emerald-600">.</span>
            <span className="block text-xs font-medium tracking-normal text-slate-500">
              Gestor de Finanzas Personales
            </span>
          </span>
        </a>
        <div className="flex items-center gap-5 sm:gap-8">
          <span className="hidden items-center gap-2 border-b-2 border-emerald-600 py-2 text-sm font-semibold text-emerald-800 md:flex">
            <ChartNoAxesCombined size={18} /> Mi resumen
          </span>
          <div className="flex items-center gap-3 border-l border-slate-200 pl-5">
            <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-emerald-50 font-bold text-emerald-800 sm:flex">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-36 truncate text-sm font-semibold text-slate-700">
              {user.name}
            </span>
            <button
              type="button"
              onClick={logout}
              className="icon-button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
