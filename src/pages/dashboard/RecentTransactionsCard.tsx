import { Link } from "react-router-dom";
import type { DashboardData } from "../../api/dashboardApi";
import { cx } from "../../lib/cx";
import { formatDate, formatPeso, formatTime, spaceCamel } from "../../lib/format";
import { DashboardCard, EmptyState, Skeleton } from "./DashboardCard";

const STATUS_STYLE: Record<string, string> = {
  Paid: "bg-emerald-50 text-emerald-700",
  PartiallyRefunded: "bg-amber-50 text-amber-700",
  Refunded: "bg-red-50 text-red-700",
};

type Props = { data?: DashboardData["recentSales"] };

export function RecentTransactionsCard({ data }: Props) {
  return (
    <DashboardCard
      title="Recent transactions"
      subtitle="Latest 5 sales"
      action={
        <Link to="/sales" className="text-sm font-medium text-[#5b44d6] hover:underline">
          View all
        </Link>
      }
    >
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : data.length === 0 ? (
        <EmptyState message="No transactions yet." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Sale</th>
                <th className="pb-2 font-medium">Cashier</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((s) => (
                <tr key={s.id}>
                  <td className="py-3">
                    <p className="font-medium text-slate-800">{s.saleNumber}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(s.createdAt)} · {formatTime(s.createdAt)} · {s.paymentMethod}
                    </p>
                  </td>
                  <td className="py-3 text-slate-600">{s.cashierName}</td>
                  <td className="py-3">
                    <span className={cx("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[s.paymentStatus])}>
                      {spaceCamel(s.paymentStatus)}
                    </span>
                  </td>
                  <td className="py-3 text-right font-medium text-slate-800">{formatPeso(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  );
}