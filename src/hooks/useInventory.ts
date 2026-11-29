import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useStores } from '../stores/StoreContext';
import {
  createAdjustment,
  fetchInventory,
  fetchInventorySummary,
  fetchStockOptions,
  inventoryKeys,
} from '../api/inventoryApi';
import type { InventoryQueryParams, StockAdjustmentRequest } from '../api/inventoryApi';

const STALE = 15_000;

function useScope(): number | null {
  const { activeStore } = useStores();
  return activeStore?.id ?? null;
}

export function useInventorySummary() {
  const scope = useScope();
  return useQuery({
    queryKey: inventoryKeys.summary(scope),
    queryFn: fetchInventorySummary,
    staleTime: STALE,
  });
}

export function useInventory(params: InventoryQueryParams) {
  const scope = useScope();
  return useQuery({
    queryKey: inventoryKeys.list(scope, params),
    queryFn: () => fetchInventory(params),
    placeholderData: keepPreviousData,
    staleTime: STALE,
  });
}

// storeId is the store being adjusted. An owner picks it in the form; everyone else uses their own.
export function useStockOptions(storeId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: inventoryKeys.options(storeId),
    queryFn: () => fetchStockOptions(storeId),
    enabled,
    staleTime: 0,
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: StockAdjustmentRequest) => createAdjustment(req),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: inventoryKeys.all });
      void qc.invalidateQueries({ queryKey: ['products'] });
      void qc.invalidateQueries({ queryKey: ['pos'] });
    },
  });
}