import type { DashboardData } from "../../api/dashboardApi";
import { cx } from "../../lib/cx";
import { formatPeso } from "../../lib/format";
import { Skeleton } from "./DashboardCard";

const CARDS = [
  { key: "revenue", label: "Revenue", icon: "ri-money-dollar-circle-line", money: true },
  { key: "orders", label: "Orders", icon: "ri-shopping-bag-3-line", money: false },
  { key: "averageOrder", label: "Avg. order value", icon: "ri-receipt-line", money: true },
  { key: "grossProfit", label: "Gross profit", icon: "ri-line-chart-line", money: true },
] as const;

function Change({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs text-slate-400">No prior data</span>;
  const up = pct >= 0;
  return (
    <span className={cx("inline-flex items-center gap-0.5 text-xs font-medium", up ? "text-emerald-600" : "text-red-600")}>
      <i className={up ? "ri-arrow-up-line" : "ri-arrow-down-line"} />
      {Math.abs(pct)}%
    </span>
  );
}

type Props = { data?: DashboardData["summary"]; periodLabel: string };

export function SummaryCards({ data, periodLabel }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {CARDS.map((card) => {
        const metric = data?.[card.key];
        return (
          <div key={card.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{card.label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5b44d6]/10 text-[#5b44d6]">
                <i className={cx(card.icon, "text-lg")} />
              </span>
            </div>
            {metric ? (
              <>
                <p className="mt-3 text-2xl font-semibold text-slate-900">
                  {card.money ? formatPeso(metric.value) : metric.value.toLocaleString()}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <Change pct={metric.changePct} /> vs previous {periodLabel}
                </p>
              </>
            ) : (
              <>
                <Skeleton className="mt-3 h-8 w-32" />
                <Skeleton className="mt-2 h-4 w-40" />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}