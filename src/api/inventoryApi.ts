import { api, apiError } from './client';

export const INVENTORY_PAGE_SIZE = 10;

export type StockStatusName = 'OutOfStock' | 'Low' | 'InStock' | 'Inactive';
export type InventoryStatusFilter = 'all' | 'instock' | 'low' | 'out' | 'inactive';
export type InventorySortBy = 'name' | 'sku' | 'category' | 'onhand' | 'reorder' | 'status';
export type SortDir = 'asc' | 'desc';
export type AdjustmentType = 'Receive' | 'Return' | 'Damage' | 'Missing' | 'Correction';

export interface InventoryQueryParams {
  page: number;
  search: string;
  status: InventoryStatusFilter;
  sortBy: InventorySortBy;
  sortDir: SortDir;
}

export interface InventorySummary {
  activeProducts: number;
  unitsOnHand: number;
  lowStock: number;
  outOfStock: number;
  costValue: number;
}

export interface InventoryLastMovement {
  type: string;
  quantityChange: number;
  createdAt: string;
}

export interface InventoryItem {
  productId: number;
  name: string;
  sku: string;
  categoryName: string | null;
  imageUrl: string | null;
  onHand: number;
  reorderLevel: number;
  status: StockStatusName;
  lastMovement: InventoryLastMovement | null;
}

export interface InventoryPage {
  items: InventoryItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface StockOption {
  productId: number;
  name: string;
  sku: string;
  onHand: number;
  reorderLevel: number;
}

export interface StockAdjustmentRequest {
  productId: number;
  storeId: number | null;
  type: AdjustmentType;
  quantity: number;
  reason: string;
  notes: string | null;
}

export interface StockAdjustmentResult {
  productId: number;
  storeId: number;
  type: string;
  quantityBefore: number;
  quantityAfter: number;
  quantityChange: number;
}

export const inventoryKeys = {
  all: ['inventory'] as const,
  summary: (storeId: number | null) => ['inventory', 'summary', storeId] as const,
  list: (storeId: number | null, p: InventoryQueryParams) => ['inventory', 'list', storeId, p] as const,
  options: (storeId: number | null) => ['inventory', 'options', storeId] as const,
};

async function call<T>(run: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    return (await run()).data;
  } catch (err) {
    throw apiError(err, fallback);
  }
}

export const fetchInventorySummary = () =>
  call(() => api.get<InventorySummary>('/inventory/summary'), "Couldn't load the inventory summary.");

export const fetchInventory = (p: InventoryQueryParams) =>
  call(
    () =>
      api.get<InventoryPage>('/inventory', {
        params: {
          page: p.page,
          pageSize: INVENTORY_PAGE_SIZE,
          search: p.search || undefined,
          status: p.status === 'all' ? undefined : p.status,
          sortBy: p.sortBy,
          sortDir: p.sortDir,
        },
      }),
    "Couldn't load stock levels.",
  );

export const fetchStockOptions = (storeId: number | null) =>
  call(
    () => api.get<StockOption[]>('/inventory/options', { params: { storeId: storeId ?? undefined } }),
    "Couldn't load the product list.",
  );

export const createAdjustment = (req: StockAdjustmentRequest) =>
  call(() => api.post<StockAdjustmentResult>('/inventory/adjustments', req), "Couldn't save the adjustment.");