import { api } from "./client";

export type Metric = { value: number; changePct: number | null };

export type DashboardData = {
  summary: { revenue: Metric; orders: Metric; averageOrder: Metric; grossProfit: Metric };
  trend: { date: string; revenue: number; orders: number }[];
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
  detail: (storeKey: string | number, days: number) => [...dashboardKeys.all, storeKey, days] as const,
};

export const fetchDashboard = async (days: number) =>
  (await api.get<DashboardData>("/dashboard", { params: { days } })).data;