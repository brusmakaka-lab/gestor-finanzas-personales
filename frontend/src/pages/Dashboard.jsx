import { lazy, Suspense, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, RefreshCw, X } from "lucide-react";
import Navbar from "../components/Navbar";
import SummaryCards from "../components/SummaryCards";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import DeleteDialog from "../components/DeleteDialog";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../services/api";

const ExpenseChart = lazy(() => import("../components/ExpenseChart"));
const sortTransactions = (items) =>
  [...items].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

export default function Dashboard() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    search: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api
      .get("/transactions", { signal: controller.signal })
      .then(({ data }) => setTransactions(data))
      .catch((requestError) => {
        if (requestError.code !== "ERR_CANCELED")
          setError(errorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  async function save(values, id) {
    const { data } = id
      ? await api.put(`/transactions/${id}`, values)
      : await api.post("/transactions", values);
    setTransactions((previous) =>
      sortTransactions(
        id
          ? previous.map((item) => (item.id === id ? data : item))
          : [data, ...previous],
      ),
    );
    if (id) setEditing(null);
    setNotice(
      id ? "Movimiento actualizado." : "Movimiento agregado. ¡Todo al día!",
    );
  }
  async function remove(id) {
    await api.delete(`/transactions/${id}`);
    setTransactions((previous) => previous.filter((item) => item.id !== id));
    if (editing?.id === id) setEditing(null);
    setNotice("Movimiento eliminado. Tu resumen ya está actualizado.");
  }
  function edit(item) {
    setEditing(item);
    requestAnimationFrame(() =>
      document
        .getElementById("transaction-form")
        ?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
          block: "start",
        }),
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-emerald-700">
              TU PANORAMA FINANCIERO
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Hola, {user.name.split(" ")[0]}
              <span className="text-emerald-600">.</span>
            </h1>
            <p className="mt-2 text-slate-500">
              Tus cuentas claras. Tus decisiones, más simples.
            </p>
          </div>
          <span className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
            <CalendarDays size={16} /> Todo tu historial
          </span>
        </div>
        {notice && (
          <div
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              {notice}
            </span>
            <button
              className="rounded p-1 hover:bg-emerald-100"
              type="button"
              onClick={() => setNotice("")}
              aria-label="Cerrar aviso"
            >
              <X size={17} />
            </button>
          </div>
        )}
        {error ? (
          <section role="alert" className="panel">
            <h2 className="section-title">No pudimos cargar tus movimientos</h2>
            <p className="my-3 text-slate-500">{error}</p>
            <button
              type="button"
              className="primary-button"
              onClick={() => setRefresh((previous) => previous + 1)}
            >
              <RefreshCw size={17} />
              Reintentar
            </button>
          </section>
        ) : (
          <>
            <SummaryCards transactions={transactions} loading={loading} />
            <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
              <div className="order-2 min-w-0 lg:order-1">
                <Suspense
                  fallback={
                    <div
                      className="panel h-full text-sm text-slate-500"
                      role="status"
                    >
                      Cargando gráfico…
                    </div>
                  }
                >
                  <ExpenseChart transactions={transactions} loading={loading} />
                </Suspense>
              </div>
              <div className="order-1 lg:order-2">
                {!loading && (
                  <TransactionForm
                    key={editing?.id || "new"}
                    transaction={editing}
                    onSave={save}
                    onCancel={() => setEditing(null)}
                  />
                )}
              </div>
            </div>
            <TransactionList
              transactions={transactions}
              filters={filters}
              setFilters={setFilters}
              loading={loading}
              onEdit={edit}
              onDelete={setDeleting}
            />
          </>
        )}
        <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>finanzas. · Gestor de Finanzas Personales</span>
          <span>Un movimiento a la vez.</span>
        </footer>
      </main>
      {deleting && (
        <DeleteDialog
          transaction={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
