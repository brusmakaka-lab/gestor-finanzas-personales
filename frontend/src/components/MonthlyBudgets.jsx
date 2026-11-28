import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  LoaderCircle,
  Plus,
  RefreshCw,
  Target,
  Trash2,
} from "lucide-react";
import api, { errorMessage } from "../services/api";
import { CATEGORIES, money, today } from "../lib/format";
import { budgetProgress } from "../lib/budgets";

function BudgetCard({ budget, transactions, onDelete, busy }) {
  const [confirming, setConfirming] = useState(false);
  const progress = budgetProgress(budget, transactions);
  const exceeded = progress.status === "exceeded";
  const warning = progress.status === "warning";
  const color = exceeded
    ? "bg-rose-500"
    : warning
      ? "bg-amber-400"
      : "bg-emerald-500";
  const percentLabel = progress.percentage.toLocaleString("es-AR", {
    maximumFractionDigits: 2,
  });
  return (
    <article
      data-budget-status={progress.status}
      aria-label={`Presupuesto de ${budget.category}`}
      className={`rounded-xl border p-4 ${exceeded ? "border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40" : warning ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30" : "border-slate-200 dark:border-slate-700"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">
          {budget.category}
        </h3>
        <button
          type="button"
          className="icon-button hover:!text-rose-600 dark:hover:!text-rose-400"
          disabled={busy}
          onClick={() => setConfirming(true)}
          aria-label={`Eliminar presupuesto de ${budget.category}`}
        >
          <Trash2 size={17} />
        </button>
      </div>
      <p className="mt-2 text-sm tabular-nums text-slate-600 dark:text-slate-300">
        <strong className="text-slate-900 dark:text-slate-100">
          {money(progress.spent)}
        </strong>{" "}
        de {money(budget.limitAmount)}
      </p>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        role="progressbar"
        aria-label={`Gasto de ${budget.category}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, progress.percentage)}
        aria-valuetext={`${percentLabel}% del límite utilizado`}
      >
        <div
          className={`h-full rounded-full transition-[width] ${color}`}
          style={{ width: `${Math.min(100, progress.percentage)}%` }}
        />
      </div>
      <div
        className={`mt-3 flex items-start gap-2 text-sm ${exceeded ? "font-medium text-rose-700 dark:text-rose-300" : warning ? "text-amber-800 dark:text-amber-300" : "text-slate-500 dark:text-slate-400"}`}
        role={exceeded ? "alert" : undefined}
      >
        {(exceeded || warning) && (
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
        )}
        <span>
          {exceeded
            ? `Límite superado por ${money(-progress.remaining)}.`
            : warning
              ? `${percentLabel}% utilizado. Te acercas al límite.`
              : `${money(progress.remaining)} disponibles · ${percentLabel}% utilizado`}
        </span>
      </div>
      {confirming && (
        <div className="mt-4 border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
          <p className="text-slate-700 dark:text-slate-200">
            ¿Eliminar este límite? Tus movimientos se conservan.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              Conservar presupuesto
            </button>
            <button
              type="button"
              className="primary-button !bg-rose-600 hover:!bg-rose-700"
              disabled={busy}
              onClick={() => onDelete(budget.id)}
            >
              {busy ? "Eliminando…" : "Confirmar eliminación"}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function MonthlyBudgets({ transactions }) {
  const [period, setPeriod] = useState(() => today().slice(0, 7));
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState("Comida");
  const [limit, setLimit] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const submitting = useRef(false);
  const [year, month] = period.split("-").map(Number);
  const available = CATEGORIES.filter(
    (item) => !budgets.some((budget) => budget.category === item),
  );
  const selectedCategory = available.includes(category)
    ? category
    : available[0] || "";

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    setError("");
    setNotice("");
    api
      .get("/budgets", { params: { month, year }, signal: controller.signal })
      .then(({ data }) => setBudgets(data))
      .catch((requestError) => {
        if (requestError.code !== "ERR_CANCELED")
          setLoadError(errorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [month, year, refresh]);

  async function add(event) {
    event.preventDefault();
    if (submitting.current || !selectedCategory || loading) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/budgets", {
        category: selectedCategory,
        limitAmount: Number(limit),
        month,
        year,
      });
      setBudgets((previous) =>
        [...previous, data].sort((a, b) =>
          a.category.localeCompare(b.category),
        ),
      );
      setLimit("");
      setNotice(`Presupuesto de ${data.category} creado.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  async function remove(id) {
    if (submitting.current) return;
    submitting.current = true;
    setDeleting(id);
    setError("");
    try {
      await api.delete(`/budgets/${id}`);
      setBudgets((previous) => previous.filter((budget) => budget.id !== id));
      setNotice("Presupuesto eliminado.");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      submitting.current = false;
      setDeleting(null);
    }
  }

  return (
    <section className="panel mt-6" aria-labelledby="budgets-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="budgets-title"
            className="section-title flex items-center gap-2"
          >
            <Target
              size={21}
              className="text-emerald-600 dark:text-emerald-400"
            />
            Presupuestos del Mes
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Define tus límites y sigue los gastos del período elegido.
          </p>
        </div>
        <div>
          <label htmlFor="budget-period" className="sr-only">
            Mes de los presupuestos
          </label>
          <input
            id="budget-period"
            className="input"
            type="month"
            min="1970-01"
            max="9999-12"
            value={period}
            disabled={saving || deleting !== null}
            onChange={(event) => {
              if (/^\d{4}-\d{2}$/.test(event.target.value))
                setPeriod(event.target.value);
            }}
          />
        </div>
      </div>
      {loading ? (
        <p
          role="status"
          className="py-6 text-sm text-slate-500 dark:text-slate-400"
        >
          Cargando presupuestos…
        </p>
      ) : loadError ? (
        <div role="alert" className="mt-5">
          <p className="error-message">{loadError}</p>
          <button
            type="button"
            className="secondary-button mt-3"
            onClick={() => setRefresh((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Reintentar presupuestos
          </button>
        </div>
      ) : (
        <>
          {budgets.length ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {budgets.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  transactions={transactions}
                  onDelete={remove}
                  busy={saving || deleting !== null}
                />
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              Aún no tienes presupuestos para este mes. Agrega el primero para
              comenzar.
            </p>
          )}
          <form
            onSubmit={add}
            className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800"
          >
            <fieldset
              disabled={saving || deleting !== null || !available.length}
              className="flex flex-wrap items-end gap-3 disabled:opacity-60"
            >
              <legend className="sr-only">Crear presupuesto mensual</legend>
              <div className="min-w-40 flex-1">
                <label className="field-label" htmlFor="budget-category">
                  Categoría del presupuesto
                </label>
                <select
                  id="budget-category"
                  className="input"
                  value={selectedCategory}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                >
                  {available.length ? (
                    available.map((item) => <option key={item}>{item}</option>)
                  ) : (
                    <option value="">Todas tienen presupuesto</option>
                  )}
                </select>
              </div>
              <div className="min-w-40 flex-1">
                <label className="field-label" htmlFor="budget-limit">
                  Límite mensual (ARS)
                </label>
                <input
                  id="budget-limit"
                  className="input"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="999999999"
                  step="0.01"
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  placeholder="Ej. 100000"
                  required
                />
              </div>
              <button type="submit" className="primary-button">
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}
                {saving ? "Guardando…" : "Crear presupuesto"}
              </button>
            </fieldset>
          </form>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Advertencia al superar el 80%; alerta al superar el 100%. Solo se
            consideran gastos del mes, aunque filtres la lista de movimientos.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="error-message mt-4">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {notice}
        </p>
      )}
    </section>
  );
}
