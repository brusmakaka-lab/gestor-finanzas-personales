import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartPie } from "lucide-react";
import { money } from "../lib/format";

const COLORS = [
  "#059669",
  "#38bdf8",
  "#818cf8",
  "#f59e0b",
  "#fb7185",
  "#64748b",
];

export default function ExpenseChart({ transactions, loading }) {
  const totals = new Map();
  for (const item of transactions) {
    if (item.type === "EXPENSE")
      totals.set(
        item.category,
        (totals.get(item.category) || 0) + Math.round(item.amount * 100),
      );
  }
  const data = [...totals]
    .map(([name, cents]) => ({ name, value: cents / 100 }))
    .sort((a, b) => b.value - a.value);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <section
      className="panel flex h-full flex-col"
      aria-labelledby="chart-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="chart-title" className="section-title">
            ¿A dónde va tu dinero?
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tus gastos, por categoría
          </p>
        </div>
        <span className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2 text-slate-500 dark:text-slate-400">
          <ChartPie size={20} />
        </span>
      </div>
      {loading ? (
        <div
          className="flex min-h-64 flex-1 items-center justify-center text-slate-500 dark:text-slate-400"
          role="status"
        >
          Cargando distribución…
        </div>
      ) : data.length === 0 ? (
        <div className="flex min-h-64 flex-1 flex-col items-center justify-center text-center">
          <div className="mb-4 rounded-full border-[14px] border-slate-100 dark:border-slate-800 p-5 text-slate-400">
            <ChartPie size={30} />
          </div>
          <p className="font-medium text-slate-700 dark:text-slate-300">
            Tu mapa de gastos empieza aquí
          </p>
          <p className="mt-2 max-w-64 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Agrega tu primer gasto para descubrir cómo se distribuye.
          </p>
        </div>
      ) : (
        <div className="my-auto grid items-center gap-x-6 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div
            className="relative mx-auto mt-3 h-64 w-full max-w-sm"
            aria-label={`Gastos totales: ${money(total)}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="65%"
                  outerRadius="87%"
                  paddingAngle={4}
                  stroke="none"
                  cornerRadius={5}
                  isAnimationActive={false}
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => money(value)}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "var(--chart-tooltip-border)",
                    backgroundColor: "var(--chart-tooltip-bg)",
                    color: "var(--chart-tooltip-text)",
                  }}
                  itemStyle={{ color: "var(--chart-tooltip-text)" }}
                  labelStyle={{ color: "var(--chart-tooltip-text)" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Total gastado
              </span>
              <span className="mt-1 max-w-[55%] break-words text-center text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {money(total)}
              </span>
            </div>
          </div>
          <ul
            className="mt-2 space-y-3"
            aria-label="Detalle de gastos por categoría"
          >
            {data.map((item, index) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                  {money(item.value)}
                  <span className="ml-3 inline-block w-10 text-right font-normal text-slate-500 dark:text-slate-400">
                    {Math.round((item.value / total) * 100)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Incluye todos tus gastos registrados. Los filtros solo cambian la lista
        de movimientos.
      </p>
    </section>
  );
}
