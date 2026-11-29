import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input, Modal, Select } from '../../components';
import type { SelectOption } from '../../components';
import { useAuth } from '../../auth/AuthContext';
import { useStores } from '../../stores/StoreContext';
import type { AdjustmentType } from '../../api/inventoryApi';
import { useAdjustStock, useStockOptions } from '../../hooks/useInventory';

interface Props {
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}

const TYPE_OPTIONS: SelectOption[] = [
  { value: 'Receive', label: 'Receive stock' },
  { value: 'Return', label: 'Return to inventory' },
  { value: 'Damage', label: 'Damaged goods' },
  { value: 'Missing', label: 'Missing stock' },
  { value: 'Correction', label: 'Manual correction' },
];

const QUANTITY_HINT: Record<AdjustmentType, string> = {
  Receive: 'Added to stock',
  Return: 'Added to stock',
  Damage: 'Removed from stock',
  Missing: 'Removed from stock',
  Correction: 'Stock is set to this counted number',
};

const textarea =
  'w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-colors duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15';

export default function StockAdjustmentModal({ open, onClose, onDone }: Props) {
  return (
    <Modal open={open} labelledBy="stock-adjustment-title" variant="panel">
      {open && <AdjustmentForm onClose={onClose} onDone={onDone} />}
    </Modal>
  );
}

function AdjustmentForm({ onClose, onDone }: Omit<Props, 'open'>) {
  const { user } = useAuth();
  const { stores, activeStore } = useStores();
  const mutation = useAdjustStock();
  const isOwner = user?.role === 'Owner';

  const [storeId, setStoreId] = useState(activeStore ? String(activeStore.id) : '');
  const [productId, setProductId] = useState('');
  const [type, setType] = useState<AdjustmentType>('Receive');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState('');

  const optionsEnabled = !isOwner || storeId !== '';
  const { data: options = [], isLoading, isError } = useStockOptions(isOwner ? Number(storeId) || null : null, optionsEnabled);

  const selected = options.find((o) => String(o.productId) === productId);
  const isCorrection = type === 'Correction';
  const removing = type === 'Damage' || type === 'Missing';
  const qtyN = Number(qty);
  const qtyIsNumber = qty.trim() !== '' && Number.isInteger(qtyN);

  const touch = (key: string) => setTouched((t) => (t[key] ? t : { ...t, [key]: true }));
  const clearError = () => setServerError('');

  const errors: Partial<Record<'store' | 'product' | 'qty' | 'reason', string>> = {};
  if (isOwner && !storeId) errors.store = 'Pick a store.';
  if (!productId) errors.product = 'Pick a product.';
  if (!qtyIsNumber || qtyN < (isCorrection ? 0 : 1))
    errors.qty = isCorrection ? 'Enter a whole number, 0 or more.' : 'Enter a whole number, 1 or more.';
  else if (selected && removing && qtyN > selected.onHand) errors.qty = `Only ${selected.onHand} on hand.`;
  else if (selected && isCorrection && qtyN === selected.onHand) errors.qty = 'That matches the current stock.';
  if (!reason.trim()) errors.reason = 'Give a reason for this adjustment.';

  const shown = (key: keyof typeof errors) => (touched[key] ? errors[key] : undefined);
  const hasErrors = Object.keys(errors).length > 0;
  const hasVisibleErrors = Object.keys(errors).some((k) => touched[k]);

  const current = selected?.onHand ?? 0;
  const resulting = !selected || !qtyIsNumber || qtyN < 0
    ? current
    : isCorrection
      ? qtyN
      : removing
        ? current - qtyN
        : current + qtyN;

  const canSubmit = !mutation.isPending && !hasErrors;

  const productOptions: SelectOption[] = options.map((o) => ({
    value: String(o.productId),
    label: `${o.name} — ${o.onHand} on hand`,
  }));
  const storeOptions: SelectOption[] = stores.map((s) => ({ value: String(s.id), label: s.name }));

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!canSubmit) return;
    setServerError('');
    try {
      const result = await mutation.mutateAsync({
        productId: Number(productId),
        storeId: isOwner ? Number(storeId) : null,
        type,
        quantity: qtyN,
        reason: reason.trim(),
        notes: notes.trim() || null,
      });
      onDone(`${selected?.name ?? 'Stock'}: ${result.quantityBefore} → ${result.quantityAfter} on hand.`);
      onClose();
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-6 py-4">
        <div>
          <h2 id="stock-adjustment-title" className="text-base font-semibold text-slate-900">
            Stock adjustment
          </h2>
          <p className="text-xs text-slate-500">Receipts and adjustments always create a movement record.</p>
        </div>
        <Button variant="view" icon="ri-close-line" disabled={mutation.isPending} onClick={onClose}>
          Close
        </Button>
      </div>

      <div className="space-y-4 px-6 py-5">
        {isOwner && (
          <Select
            label="Store"
            value={storeId}
            options={storeOptions}
            placeholder="Pick a store"
            onChange={(v) => {
              setStoreId(v);
              setProductId('');
              clearError();
            }}
            error={shown('store')}
          />
        )}

        <Select
          label="Product"
          value={productId}
          options={productOptions}
          placeholder={
            !optionsEnabled ? 'Pick a store first' : isLoading ? 'Loading products…' : isError ? "Couldn't load products" : 'Pick a product'
          }
          disabled={!optionsEnabled || isLoading}
          onChange={(v) => {
            setProductId(v);
            clearError();
          }}
          onBlur={() => touch('product')}
          error={shown('product')}
        />

        <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Current stock</p>
            <p className="text-xl font-bold text-slate-900">{selected ? selected.onHand : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Reorder level</p>
            <p className="text-xl font-bold text-slate-900">{selected ? selected.reorderLevel : '—'}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Adjustment type"
            value={type}
            options={TYPE_OPTIONS}
            onChange={(v) => {
              setType(v as AdjustmentType);
              clearError();
            }}
          />
          <Input
            label={isCorrection ? 'Counted quantity' : 'Quantity'}
            type="number"
            min={0}
            step="1"
            inputMode="numeric"
            placeholder="0"
            value={qty}
            onChange={(v) => {
              setQty(v);
              clearError();
            }}
            onBlur={() => touch('qty')}
            hint={QUANTITY_HINT[type]}
            error={shown('qty')}
          />
        </div>

        <Input
          label="Reason"
          value={reason}
          onChange={(v) => {
            setReason(v);
            clearError();
          }}
          onBlur={() => touch('reason')}
          maxLength={500}
          placeholder="Supplier delivery DR-1042 / expired stock"
          hint="Recorded on the movement and audit log"
          error={shown('reason')}
        />

        <div>
          <label htmlFor="adjustment-notes" className="mb-1.5 block text-sm font-medium text-slate-700">
            Notes (optional)
          </label>
          <textarea
            id="adjustment-notes"
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              clearError();
            }}
            placeholder="Anything the next shift should know..."
            className={textarea}
          />
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-slate-100 bg-white px-6 py-4">
        <div className="min-w-0 text-xs">
          {serverError ? (
            <p role="alert" className="text-red-600">
              {serverError}
            </p>
          ) : hasVisibleErrors ? (
            <p role="alert" className="text-red-600">
              Fix the highlighted fields to continue.
            </p>
          ) : (
            <p className="text-slate-500">
              Resulting stock: <span className="font-semibold text-slate-900">{resulting}</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-3">
          <Button variant="cancel" fullWidth={false} disabled={mutation.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            fullWidth={false}
            disabled={!canSubmit}
            loading={mutation.isPending}
            loadingText="Saving…"
          >
            Confirm adjustment
          </Button>
        </div>
      </div>
    </form>
  );
}