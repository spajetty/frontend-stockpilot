import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { dashboardKeys, fetchDashboard, type DashboardRange } from "../api/dashboardApi";
import { useStores } from "../stores/StoreContext";

export function useDashboard(range: DashboardRange) {
  const { activeStore } = useStores();
  return useQuery({
    queryKey: dashboardKeys.detail(activeStore?.id ?? "all", range),
    queryFn: () => fetchDashboard(range),
    placeholderData: keepPreviousData,
  });
}