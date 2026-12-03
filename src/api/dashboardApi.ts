import { api } from "./client";

export type Metric = { value: number; changePct: number | null };

export type DashboardRange = "7d" | "30d" | "90d" | "12m";

export type DashboardData = {
  summary: { revenue: Metric; orders: Metric; averageOrder: Metric; grossProfit: Metric };
  trend: { date: string; revenue: number; orders: number }[];
  trendBucket: "day" | "week" | "month";
  categories: { category: string; revenue: number }[];
  recentSales: {
    id: number;
    saleNumber: string;
    cashierName: string;
    total: number;
    paymentMethod: string;
    paymentStatus: string;
    createdAt: string;
  }[];
  topProducts: { productId: number | null; name: string; sku: string | null; unitsSold: number; revenue: number }[];
};

export const dashboardKeys = {
  all: ["dashboard"] as const,
  detail: (storeKey: string | number, range: DashboardRange) => [...dashboardKeys.all, storeKey, range] as const,
};

export const fetchDashboard = async (range: DashboardRange) =>
  (await api.get<DashboardData>("/dashboard", { params: { range } })).data;