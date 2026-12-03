import type { DashboardData } from "../../api/dashboardApi";
import { formatPeso } from "../../lib/format";
import { DashboardCard, EmptyState, Skeleton } from "./DashboardCard";

type Props = { data?: DashboardData["topProducts"] };

export function TopProductsCard({ data }: Props) {
  return (
    <DashboardCard title="Top products" subtitle="Best sellers by revenue">
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : data.length === 0 ? (
        <EmptyState message="No product sales yet." />
      ) : (
        <ol className="divide-y divide-slate-100">
          {data.map((p, i) => (
            <li key={`${p.productId}-${p.name}`} className="flex items-center gap-3 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#5b44d6]/10 text-xs font-semibold text-[#5b44d6]">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                <p className="text-xs text-slate-500">
                  {p.sku ? `${p.sku} · ` : ""}
                  {p.unitsSold.toLocaleString()} sold
                </p>
              </div>
              <span className="text-sm font-medium text-slate-800">{formatPeso(p.revenue)}</span>
            </li>
          ))}
        </ol>
      )}
    </DashboardCard>
  );
}