import {
  Banknote,
  Bus,
  Clapperboard,
  Download,
  House,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  Utensils,
  Wallet,
} from "lucide-react";
import { CATEGORIES, formatDate, money } from "../lib/format";
import { downloadTransactionsCsv } from "../lib/csv";

const icons = {
  Comida: Utensils,
  Transporte: Bus,
  Vivienda: House,
  Ocio: Clapperboard,
  Salario: Banknote,
  Otros: Wallet,
};

export default function TransactionList({
  transactions,
  filters,
  setFilters,
  loading,
  onEdit,
  onDelete,
}) {
  const visible = transactions.filter(
    (item) =>
      (!filters.type || item.type === filters.type) &&
      (!filters.category || item.category === filters.category) &&
      item.title
        .toLocaleLowerCase("es")
        .includes(filters.search.toLocaleLowerCase("es")),
  );
  const filtered = Boolean(filters.type || filters.category || filters.search);
  return (
    <section className="panel mt-6 !p-0" aria-labelledby="transactions-title">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6">
        <div>
          <h2 id="transactions-title" className="section-title">
            Tus movimientos{" "}
            <span className="ml-2 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              {visible.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cada registro cuenta una parte de tu historia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <SlidersHorizontal size={16} /> Filtrar movimientos
          </span>
          <button
            type="button"
            className="secondary-button"
            onClick={() => downloadTransactionsCsv(visible)}
            disabled={loading || visible.length === 0}
          >
            <Download size={17} /> Exportar CSV
          </button>
        </div>
      </div>
      <div className="grid gap-3 px-6 py-5 sm:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <label className="sr-only" htmlFor="search">
            Buscar movimientos
          </label>
          <Search
            size={18}
            className="absolute left-3.5 top-3.5 text-slate-400"
          />
          <input
            id="search"
            className="input pl-10"
            placeholder="Buscar un movimiento…"
            value={filters.search}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                search: event.target.value,
              }))
            }
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="filter-type">
            Filtrar por tipo
          </label>
          <select
            className="input"
            id="filter-type"
            value={filters.type}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                type: event.target.value,
              }))
            }
          >
            <option value="">Todos los tipos</option>
            <option value="INCOME">Ingresos</option>
            <option value="EXPENSE">Gastos</option>
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor="filter-category">
            Filtrar por categoría
          </label>
          <select
            className="input"
            id="filter-category"
            value={filters.category}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                category: event.target.value,
              }))
            }
          >
            <option value="">Todas las categorías</option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>
      {loading ? (
        <p
          className="px-6 py-14 text-center text-slate-500 dark:text-slate-400"
          role="status"
        >
          Cargando movimientos…
        </p>
      ) : visible.length === 0 ? (
        <div className="border-t border-slate-100 dark:border-slate-800 px-6 py-14 text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
            <Wallet size={25} />
          </span>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">
            {filtered
              ? "No encontramos movimientos"
              : "Tu próximo paso: el primer movimiento"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {filtered
              ? "Prueba con otra búsqueda o cambia los filtros."
              : "Registra un ingreso o gasto en el formulario y empieza a ver tus finanzas con claridad."}
          </p>
          {filtered && (
            <button
              type="button"
              className="mt-4 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              onClick={() => setFilters({ type: "", category: "", search: "" })}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <ul
            className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 md:hidden"
            aria-label="Movimientos recientes"
          >
            {visible.map((item) => {
              const Icon = icons[item.category] || Wallet;
              const income = item.type === "INCOME";
              return (
                <li key={item.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`rounded-xl p-2.5 ${income ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                    >
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.category} · {income ? "Ingreso" : "Gasto"}
                      </p>
                      <p
                        className={`mt-2 text-base font-bold tabular-nums ${income ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}
                      >
                        {income ? "+" : "−"} {money(item.amount)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(item.date)}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => onEdit(item)}
                        aria-label={`Editar ${item.title}`}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-button hover:!text-rose-600 dark:hover:!text-rose-400"
                        onClick={() => onDelete(item)}
                        aria-label={`Eliminar ${item.title}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[650px] text-left text-sm">
              <caption className="sr-only">
                Movimientos ordenados por fecha, del más reciente al más antiguo
              </caption>
              <thead className="border-y border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-6 py-3.5 font-medium">
                    MOVIMIENTO
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-medium">
                    CATEGORÍA
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-medium">
                    FECHA
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3.5 text-right font-medium"
                  >
                    MONTO
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3.5 text-right font-medium"
                  >
                    ACCIONES
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visible.map((item) => {
                  const Icon = icons[item.category] || Wallet;
                  const income = item.type === "INCOME";
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-xl p-2.5 ${income ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                          >
                            <Icon size={20} />
                          </span>
                          <div className="min-w-0">
                            <span
                              className="block max-w-64 truncate font-semibold text-slate-800 dark:text-slate-200"
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                              {income ? "Ingreso" : "Gasto"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                          {item.category}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500 dark:text-slate-400">
                        {formatDate(item.date)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums ${income ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}
                      >
                        {income ? "+" : "−"} {money(item.amount)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            className="icon-button"
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Editar ${item.title}`}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            className="icon-button hover:!bg-rose-50 dark:hover:!bg-rose-950 hover:!text-rose-600 dark:hover:!text-rose-400"
                            type="button"
                            onClick={() => onDelete(item)}
                            aria-label={`Eliminar ${item.title}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800 px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
            Mostrando {visible.length} de {transactions.length} movimientos ·
            Montos en ARS
          </div>
        </>
      )}
    </section>
  );
}
