import { useEffect, useState } from 'react';
import { Button } from '../../components';
import { cx } from '../../lib/cx';
import { formatDate, formatPeso, formatTime, spaceCamel } from '../../lib/format';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { INVENTORY_PAGE_SIZE } from '../../api/inventoryApi';
import type { InventorySortBy, InventoryStatusFilter, SortDir, StockStatusName } from '../../api/inventoryApi';
import { useInventory, useInventorySummary } from '../../hooks/useInventory';
import { ProductThumb } from '../products/ProductBadges';
import StockAdjustmentModal from './StockAdjustmentModal';

const th = 'px-4 py-3 font-semibold uppercase tracking-wide text-slate-500';

const STATUS_STYLES: Record<StockStatusName, string> = {
  OutOfStock: 'border-rose-200 bg-rose-50 text-rose-700',
  Low: 'border-amber-200 bg-amber-50 text-amber-700',
  InStock: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Inactive: 'border-slate-200 bg-slate-100 text-slate-600',
};

const STATUS_LABELS: Record<StockStatusName, string> = {
  OutOfStock: 'Out of stock',
  Low: 'Low stock',
  InStock: 'In stock',
  Inactive: 'Inactive',
};

function compactPeso(n: number) {
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₱${(n / 1_000).toFixed(1)}k`;
  return formatPeso(n);
}

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  tone: string;
  active?: boolean;
  onClick?: () => void;
}

function StatCard({ label, value, icon, tone, active, onClick }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className={cx('grid size-9 place-items-center rounded-xl text-lg', tone)}>
          <i className={icon} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </>
  );

  const base = 'rounded-2xl border bg-white p-4 text-left';
  if (!onClick) return <div className={cx(base, 'border-slate-200')}>{body}</div>;

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        base,
        'cursor-pointer transition-colors hover:border-slate-300',
        active ? 'border-brand ring-4 ring-brand/15' : 'border-slate-200',
      )}
    >
      {body}
    </button>
  );
}

interface SortHeaderProps {
  label: string;
  col: InventorySortBy;
  sortBy: InventorySortBy;
  sortDir: SortDir;
  onSort: (col: InventorySortBy) => void;
  align?: 'left' | 'right';
}

function SortHeader({ label, col, sortBy, sortDir, onSort, align = 'left' }: SortHeaderProps) {
  const active = sortBy === col;
  const icon = !active ? 'ri-expand-up-down-line' : sortDir === 'asc' ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line';

  return (
    <th
      aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cx('px-4 py-3 font-semibold', align === 'right' ? 'text-right' : 'text-left')}
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        className={cx(
          'inline-flex cursor-pointer items-center gap-1 uppercase tracking-wide transition-colors hover:text-brand',
          active ? 'text-brand' : 'text-slate-500',
        )}
      >
        {label}
        <i className={cx(icon, active ? 'text-brand' : 'text-slate-400')} aria-hidden="true" />
      </button>
    </th>
  );
}

export default function InventoryPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [status, setStatus] = useState<InventoryStatusFilter>('all');
  const [sortBy, setSortBy] = useState<InventorySortBy>('onhand');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: summary } = useInventorySummary();
  const { data, isLoading, isError, isFetching, refetch } = useInventory({ page, search, status, sortBy, sortDir });

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const from = totalCount === 0 ? 0 : (page - 1) * INVENTORY_PAGE_SIZE + 1;
  const to = Math.min(page * INVENTORY_PAGE_SIZE, totalCount);

  const onSort = (col: InventorySortBy) => {
    if (col === sortBy) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const toggleStatus = (next: InventoryStatusFilter) => {
    setStatus((s) => (s === next ? 'all' : next));
    setPage(1);
  };

  return (
    <div>
      <p className="text-sm text-slate-500">
        Workspace <span className="mx-1.5 text-slate-300">&rsaquo;</span>
        <span className="text-slate-900">Inventory</span>
      </p>

      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Inventory</h1>
          <p className="mt-1 max-w-2xl text-slate-500">
            Stock levels, reorder thresholds, and a complete movement trail. Negative stock is blocked in normal
            operations.
          </p>
        </div>
        <Button variant="primary" fullWidth={false} icon="ri-inbox-archive-line" onClick={() => setAdjustOpen(true)}>
          Stock adjustment
        </Button>
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Active products"
          value={String(summary?.activeProducts ?? '—')}
          icon="ri-price-tag-3-line"
          tone="bg-brand/10 text-brand"
        />
        <StatCard
          label="Units on hand"
          value={summary ? summary.unitsOnHand.toLocaleString() : '—'}
          icon="ri-inbox-archive-line"
          tone="bg-teal-50 text-teal-600"
        />
        <StatCard
          label="Low stock"
          value={String(summary?.lowStock ?? '—')}
          icon="ri-error-warning-line"
          tone="bg-amber-50 text-amber-600"
          active={status === 'low'}
          onClick={() => toggleStatus('low')}
        />
        <StatCard
          label="Out of stock"
          value={String(summary?.outOfStock ?? '—')}
          icon="ri-close-circle-line"
          tone="bg-rose-50 text-rose-600"
          active={status === 'out'}
          onClick={() => toggleStatus('out')}
        />
        <StatCard
          label="Inventory cost value"
          value={summary ? compactPeso(summary.costValue) : '—'}
          icon="ri-database-2-line"
          tone="bg-emerald-50 text-emerald-600"
        />
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-4 p-4">
          <div className="relative flex-1">
            <i
              className="ri-search-line pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search stock levels"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search stock levels..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </div>
          <p className="whitespace-nowrap text-sm text-slate-500">
            {totalCount} {totalCount === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className={cx('overflow-x-auto border-t border-slate-100 transition-opacity', isFetching && !isLoading && 'opacity-60')}>
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs">
              <tr>
                <SortHeader label="Product" col="name" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                <SortHeader label="SKU" col="sku" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                <SortHeader label="Category" col="category" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                <SortHeader label="On hand" col="onhand" sortBy={sortBy} sortDir={sortDir} onSort={onSort} align="right" />
                <SortHeader label="Reorder at" col="reorder" sortBy={sortBy} sortDir={sortDir} onSort={onSort} align="right" />
                <SortHeader label="Status" col="status" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                <th className={cx(th, 'text-left')}>Last movement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                    <i className="ri-loader-4-line mr-2 animate-spin" aria-hidden="true" />
                    Loading stock levels…
                  </td>
                </tr>
              )}

              {isError && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <p className="text-rose-600">Couldn't load stock levels.</p>
                    <Button variant="secondary" fullWidth={false} className="mx-auto mt-3" onClick={() => refetch()}>
                      Retry
                    </Button>
                  </td>
                </tr>
              )}

              {!isLoading && !isError && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                    No stock levels match these filters.
                  </td>
                </tr>
              )}

              {items.map((i) => (
                <tr key={i.productId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb url={i.imageUrl} name={i.name} />
                      <p className="truncate font-semibold text-slate-900">{i.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{i.sku}</td>
                  <td className="px-4 py-3 text-slate-700">{i.categoryName ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">{i.onHand}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{i.reorderLevel}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cx(
                        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                        STATUS_STYLES[i.status],
                      )}
                    >
                      {STATUS_LABELS[i.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {i.lastMovement ? (
                      <>
                        <p className="text-slate-900">
                          {spaceCamel(i.lastMovement.type)} {i.lastMovement.quantityChange > 0 ? '+' : ''}
                          {i.lastMovement.quantityChange}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(i.lastMovement.createdAt)}, {formatTime(i.lastMovement.createdAt)}
                        </p>
                      </>
                    ) : (
                      <span className="text-slate-400">No movements yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
          <p>
            Showing <span className="font-semibold text-slate-900">{from}–{to}</span> of {totalCount}
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              fullWidth={false}
              icon="ri-arrow-left-s-line"
              disabled={page <= 1}
              onClick={() => setPage((n) => n - 1)}
            >
              Prev
            </Button>
            <span className="font-semibold text-slate-900">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              fullWidth={false}
              icon="ri-arrow-right-s-line"
              iconPosition="right"
              disabled={page >= totalPages}
              onClick={() => setPage((n) => n + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <StockAdjustmentModal open={adjustOpen} onClose={() => setAdjustOpen(false)} onDone={setNotice} />
    </div>
  );
}