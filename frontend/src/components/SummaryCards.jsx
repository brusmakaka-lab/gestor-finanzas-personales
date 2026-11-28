import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { money } from "../lib/format";

export default function SummaryCards({ transactions, loading }) {
  let income = 0;
  let expense = 0;
  for (const item of transactions) {
    if (item.type === "INCOME") income += Math.round(item.amount * 100);
    else expense += Math.round(item.amount * 100);
  }
  const cards = [
    {
      title: "Balance total",
      value: (income - expense) / 100,
      icon: Wallet,
      dark: true,
      caption: "Lo que ingresa, menos lo que sale",
    },
    {
      title: "Total ingresos",
      value: income / 100,
      icon: TrendingUp,
      color:
        "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950",
      caption: "Cada ingreso suma a tus objetivos",
    },
    {
      title: "Total gastos",
      value: expense / 100,
      icon: TrendingDown,
      color: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950",
      caption: "Conoce en qué usas tu dinero",
    },
  ];
  return (
    <section
      aria-label="Resumen financiero"
      className="grid gap-5 md:grid-cols-3"
    >
      {cards.map(({ title, value, icon: Icon, dark, color, caption }) => (
        <article
          key={title}
          className={`relative overflow-hidden rounded-2xl border p-6 ${dark ? "border-emerald-900 bg-emerald-900 text-white" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"}`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              className={`text-sm font-medium ${dark ? "text-emerald-100" : "text-slate-600 dark:text-slate-300"}`}
            >
              {title}
            </h2>
            <span
              className={`rounded-xl p-2.5 ${dark ? "bg-white/10 text-emerald-100" : color}`}
            >
              <Icon size={21} />
            </span>
          </div>
          <p
            className="mt-4 break-words text-[clamp(1.6rem,2.4vw,2.25rem)] font-bold tracking-tight tabular-nums"
            aria-busy={loading}
          >
            {loading ? "—" : money(value)}
          </p>
          <p
            className={`mt-3 text-sm ${dark ? "text-emerald-100/80" : "text-slate-500 dark:text-slate-400"}`}
          >
            {caption}
          </p>
        </article>
      ))}
    </section>
  );
}
