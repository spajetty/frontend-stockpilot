import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { dashboardKeys, fetchDashboard } from "../api/dashboardApi";
import { useStores } from "../stores/StoreContext";

export function useDashboard(days: number) {
  const { activeStore } = useStores();
  return useQuery({
    queryKey: dashboardKeys.detail(activeStore?.id ?? "all", days),
    queryFn: () => fetchDashboard(days),
    placeholderData: keepPreviousData,
  });
}