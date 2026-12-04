import { useEffect, useRef, useState } from 'react';
import { useStores } from '../stores/StoreContext';

const labelStyle = 'max-w-[180px] truncate whitespace-nowrap text-sm font-semibold text-slate-900';

interface OptionProps {
  label: string;
  hint?: string;
  selected: boolean;
  onSelect: () => void;
}

function StoreOption({ label, hint, selected, onSelect }: OptionProps) {
  return (
    <li role="option" aria-selected={selected}>
      <button
        type="button"
        onClick={onSelect}
        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 ${
          selected ? 'font-semibold text-[#5b44d6]' : 'text-slate-700'
        }`}
      >
        <span className="truncate">{label}</span>
        <span className="flex shrink-0 items-center gap-2">
          {hint && <span className="text-xs font-normal text-slate-400">{hint}</span>}
          {selected && <i className="ri-check-line" aria-hidden="true" />}
        </span>
      </button>
    </li>
  );
}

// Sits in the Topbar (right side, before the New sale button and user chip).
// Staff see their store as a read-only chip; an owner with several stores gets a dropdown.
export function StoreSwitcher() {
  const { stores, activeStore, canSwitch, loading, error, selectStore, reload } = useStores();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (loading) {
    return <div className="h-10 w-36 animate-pulse rounded-xl bg-slate-200" aria-busy="true" />;
  }

  if (error) {
    return (
      <button
        type="button"
        onClick={reload}
        className="flex h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-600 hover:bg-red-100"
      >
        <i className="ri-error-warning-line" aria-hidden="true" />
        Store unavailable, retry
      </button>
    );
  }

  if (!canSwitch) {
    return (
      <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5">
        <i className="ri-store-2-line text-base text-slate-500" aria-hidden="true" />
        <p className={labelStyle}>{activeStore?.name ?? 'No store assigned'}</p>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 hover:bg-slate-50"
      >
        <i className="ri-store-2-line text-base text-slate-500" aria-hidden="true" />
        <span className={labelStyle}>{activeStore?.name ?? 'All stores'}</span>
        <i
          className={`ri-arrow-down-s-line text-base text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 top-full z-50 mt-2 w-max min-w-[16rem] max-w-[20rem] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <StoreOption
            label="All stores"
            selected={activeStore === null}
            onSelect={() => {
              selectStore(null);
              setOpen(false);
            }}
          />
          {stores.map((s) => (
            <StoreOption
              key={s.id}
              label={s.name}
              hint={s.code}
              selected={activeStore?.id === s.id}
              onSelect={() => {
                selectStore(s.id);
                setOpen(false);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}