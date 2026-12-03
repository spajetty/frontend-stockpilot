import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardData } from "../../api/dashboardApi";
import { formatPeso } from "../../lib/format";
import { DashboardCard, EmptyState, Skeleton } from "./DashboardCard";

type Bucket = DashboardData["trendBucket"];

const parse = (d: string) => new Date(`${d}T00:00:00`);

const tickLabel = (d: string, bucket: Bucket) =>
  parse(d).toLocaleDateString("en-PH", bucket === "month" ? { month: "short" } : { month: "short", day: "numeric" });

const tooltipLabel = (d: string, bucket: Bucket) => {
  if (bucket === "month") return parse(d).toLocaleDateString("en-PH", { month: "long", year: "numeric" });
  const date = parse(d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  return bucket === "week" ? `Week of ${date}` : date;
};

const SUBTITLE: Record<Bucket, string> = {
  day: "Daily revenue",
  week: "Weekly revenue",
  month: "Monthly revenue",
};

type Props = { data?: DashboardData["trend"]; bucket?: Bucket };

export function SalesTrendCard({ data, bucket = "day" }: Props) {
  const empty = data && data.every((p) => p.revenue === 0);

  return (
    <DashboardCard title="Sales trend" subtitle={SUBTITLE[bucket]} className="lg:col-span-2">
      {!data ? (
        <Skeleton className="h-72 w-full" />
      ) : empty ? (
        <EmptyState message="No sales in this period yet." />
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5b44d6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#5b44d6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => tickLabel(d, bucket)}
                tick={{ fontSize: 12, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))}
                tick={{ fontSize: 12, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip
                labelFormatter={(label) => tooltipLabel(String(label), bucket)}
                formatter={(value) => [formatPeso(Number(value)), "Revenue"]}
              />
              <Area type="monotone" dataKey="revenue" stroke="#5b44d6" strokeWidth={2} fill="url(#trendFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardCard>
  );
}