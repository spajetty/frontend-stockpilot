import { useState } from "react";
import { Button, Select } from "../../components";
import type { DashboardRange } from "../../api/dashboardApi";
import { useDashboard } from "../../hooks/useDashboard";
import { CategoryRevenueCard } from "./CategoryRevenueCard";
import { RecentTransactionsCard } from "./RecentTransactionsCard";
import { SalesTrendCard } from "./SalesTrendCard";
import { SummaryCards } from "./SummaryCards";
import { TopProductsCard } from "./TopProductsCard";

const PERIODS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

const PERIOD_LABEL: Record<DashboardRange, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
  "12m": "12 months",
};

export default function DashboardPage() {
  const [range, setRange] = useState<DashboardRange>("30d");
  const { data, isError, refetch, isFetching } = useDashboard(range);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">How the business is doing at a glance.</p>
        </div>
        <div className="w-44">
          <Select value={range} onChange={(v: string) => setRange(v as DashboardRange)} options={PERIODS} />
        </div>
      </div>

      {isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <p className="text-sm text-red-700">Could not load the dashboard.</p>
          <Button variant="outline" fullWidth={false} loading={isFetching} onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <SummaryCards data={data?.summary} periodLabel={PERIOD_LABEL[range]} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SalesTrendCard data={data?.trend} bucket={data?.trendBucket} />
            <CategoryRevenueCard data={data?.categories} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <RecentTransactionsCard data={data?.recentSales} />
            <TopProductsCard data={data?.topProducts} />
          </div>
        </>
      )}
    </div>
  );
}