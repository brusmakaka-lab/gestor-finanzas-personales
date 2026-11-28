import { useRef, useState } from "react";
import { Check, LoaderCircle, Plus, X } from "lucide-react";
import { CATEGORIES, today } from "../lib/format";
import { errorMessage } from "../services/api";

const initialValues = (transaction) =>
  transaction
    ? {
        title: transaction.title,
        amount: String(transaction.amount),
        type: transaction.type,
        category: transaction.category,
        date: transaction.date.slice(0, 10),
      }
    : {
        title: "",
        amount: "",
        type: "EXPENSE",
        category: "Comida",
        date: today(),
      };

export default function TransactionForm({ transaction, onSave, onCancel }) {
  const [values, setValues] = useState(() => initialValues(transaction));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef(null);
  const submitting = useRef(false);
  const editing = Boolean(transaction);
  const update = (event) =>
    setValues((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(
        {
          ...values,
          title: values.title.trim(),
          amount: Number(values.amount),
        },
        transaction?.id,
      );
      if (!editing) {
        setValues(initialValues());
        titleRef.current?.focus();
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <section
      className="panel scroll-mt-6"
      id="transaction-form"
      aria-labelledby="form-title"
    >
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title" id="form-title">
            {editing ? "Editar movimiento" : "Nuevo movimiento"}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {editing
              ? "Ajusta los datos de tu registro."
              : "Un pequeño registro, más claridad."}
          </p>
        </div>
        {editing && (
          <button
            type="button"
            className="icon-button"
            onClick={onCancel}
            aria-label="Cancelar edición"
          >
            <X size={20} />
          </button>
        )}
      </div>
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={saving} className="space-y-4 disabled:opacity-70">
          <legend className="sr-only">Datos del movimiento</legend>
          <div
            className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1.5"
            role="group"
            aria-label="Tipo de movimiento"
          >
            {[
              {
                value: "EXPENSE",
                label: "Gasto",
                color: "text-rose-700 dark:text-rose-300",
              },
              {
                value: "INCOME",
                label: "Ingreso",
                color: "text-emerald-700 dark:text-emerald-400",
              },
            ].map((type) => (
              <button
                key={type.value}
                type="button"
                aria-pressed={values.type === type.value}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${values.type === type.value ? `bg-white dark:bg-slate-900 shadow-sm ${type.color}` : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}
                onClick={() =>
                  setValues((previous) => ({
                    ...previous,
                    type: type.value,
                    category: type.value === "INCOME" ? "Salario" : "Comida",
                  }))
                }
              >
                {type.label}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="title" className="field-label">
              Título
            </label>
            <input
              ref={titleRef}
              id="title"
              name="title"
              className="input"
              required
              maxLength={100}
              value={values.title}
              onChange={update}
              placeholder="Ej. Compra del supermercado"
            />
          </div>
          <div>
            <label htmlFor="amount" className="field-label">
              Monto <span className="font-normal text-slate-400">(ARS)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-slate-400">$</span>
              <input
                id="amount"
                name="amount"
                className="input pl-8"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="999999999"
                step="0.01"
                required
                value={values.amount}
                onChange={update}
                placeholder="0,00"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2">
            <div>
              <label htmlFor="category" className="field-label">
                Categoría
              </label>
              <select
                id="category"
                name="category"
                className="input"
                value={values.category}
                onChange={update}
              >
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="date" className="field-label">
                Fecha
              </label>
              <input
                id="date"
                name="date"
                className="input min-w-0"
                type="date"
                required
                value={values.date}
                onChange={update}
              />
            </div>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
        <button
          className="primary-button w-full"
          disabled={saving}
          type="submit"
        >
          {saving ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : editing ? (
            <Check size={18} />
          ) : (
            <Plus size={18} />
          )}
          {saving
            ? "Guardando…"
            : editing
              ? "Guardar cambios"
              : "Agregar movimiento"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="secondary-button w-full"
          >
            Cancelar edición
          </button>
        )}
      </form>
    </section>
  );
}
