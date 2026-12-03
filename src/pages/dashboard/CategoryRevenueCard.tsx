import type { DashboardData } from "../../api/dashboardApi";
import { formatPeso } from "../../lib/format";
import { DashboardCard, EmptyState, Skeleton } from "./DashboardCard";

type Props = { data?: DashboardData["categories"] };

export function CategoryRevenueCard({ data }: Props) {
  const total = data?.reduce((sum, c) => sum + c.revenue, 0) ?? 0;

  return (
    <DashboardCard title="Revenue by category" subtitle="Share of sales in this period">
      {!data ? (
        <Skeleton className="h-72 w-full" />
      ) : data.length === 0 ? (
        <EmptyState message="No category data yet." />
      ) : (
        <ul className="space-y-4">
          {data.map((c) => {
            const share = total === 0 ? 0 : (c.revenue / total) * 100;
            return (
              <li key={c.category}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{c.category}</span>
                  <span className="text-slate-500">
                    {formatPeso(c.revenue)} · {share.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-[#5b44d6]" style={{ width: `${share}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}