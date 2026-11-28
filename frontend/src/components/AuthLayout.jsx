import { ChartNoAxesCombined, Check, Wallet } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-emerald-950 px-14 py-12 text-white lg:flex lg:flex-col xl:px-20">
        <div className="flex items-center gap-3 text-2xl font-bold tracking-tight">
          <span className="rounded-xl bg-white/10 p-2.5">
            <Wallet size={26} />
          </span>
          finanzas<span className="-ml-3 text-emerald-400">.</span>
        </div>
        <div className="relative z-10 my-auto py-16">
          <span className="text-sm font-medium text-emerald-300">
            TU DINERO, CON MÁS CLARIDAD
          </span>
          <h1 className="mt-5 max-w-lg text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">
            Pequeños hábitos.
            <br />
            <span className="text-emerald-300">Grandes cambios.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-emerald-100/75">
            Dale un lugar a tus ingresos y gastos. Entiende tu presente y
            empieza a construir tus próximos objetivos.
          </p>
          <div className="mt-10 max-w-md rounded-2xl border border-white/15 bg-white/5 p-6">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-emerald-400/15 p-2 text-emerald-300">
                <ChartNoAxesCombined size={23} />
              </span>
              <span className="font-medium">Tu panorama, en un solo lugar</span>
            </div>
            <ul className="mt-5 space-y-4 text-sm text-emerald-100/85">
              {[
                "Registra ingresos y gastos en segundos",
                "Descubre tus gastos por categoría",
                "Consulta tu balance cuando lo necesites",
              ].map((label) => (
                <li key={label} className="flex items-center gap-3">
                  <Check size={17} className="text-emerald-300" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-sm text-emerald-200/60">
          Gestor de Finanzas Personales
        </p>
        <div className="pointer-events-none absolute -bottom-40 -right-44 h-[500px] w-[500px] rounded-full border-[70px] border-emerald-900/60" />
      </aside>
      <main className="flex min-h-screen flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <a
            href="/login"
            className="mb-12 flex items-center gap-2 text-xl font-bold text-emerald-800 dark:text-emerald-300 lg:hidden"
          >
            <Wallet size={27} /> finanzas.
          </a>
          {children}
          <p className="mt-10 text-center text-xs leading-relaxed text-slate-400">
            Un espacio para entender y organizar tu dinero.
          </p>
        </div>
      </main>
    </div>
  );
}
