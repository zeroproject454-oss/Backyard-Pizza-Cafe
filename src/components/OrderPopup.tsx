import { ArrowRight, Minus, Pencil, Plus, ShoppingBag, X } from 'lucide-react';
import { RESTAURANT_INFO, type CartItem } from '../data/menu';

interface OrderPopupProps {
  items: CartItem[];
  popKey: number;
  expanded: boolean;
  drawerOpen: boolean;
  onExpand: () => void;
  onMinimize: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onEditOrder: () => void;
  onCompleteOrder: () => void;
}

export function OrderPopup({
  items,
  popKey,
  expanded,
  drawerOpen,
  onExpand,
  onMinimize,
  onUpdateQty,
  onEditOrder,
  onCompleteOrder,
}: OrderPopupProps) {
  if (items.length === 0 || drawerOpen) return null;

  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = items.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const tax = subtotal * RESTAURANT_INFO.taxRate;
  const total = subtotal + tax;

  const latestEntry = items[items.length - 1];
  const extraItemsCount = items.length - 1;
  const summaryLabel =
    extraItemsCount > 0
      ? `${latestEntry.item.name} + ${extraItemsCount} more`
      : latestEntry.item.name;

  if (!expanded) {
    return (
      <button
        key={`pill-${popKey}`}
        type="button"
        onClick={onExpand}
        className="animate-order-pop fixed bottom-5 right-5 md:bottom-6 md:right-6 z-40 flex flex-col md:flex-row items-center gap-1 md:gap-3 rounded-[22px] md:rounded-full bg-[#D99B38] hover:bg-[#EBB454] active:scale-[0.98] text-[#0D0D0D] font-semibold text-[11px] md:text-[12px] tracking-[0.1em] uppercase px-4 py-2.5 md:px-5 md:py-3 shadow-[0_16px_42px_rgba(0,0,0,0.55)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFCEC]"
      >
        <span className="inline-flex items-center gap-1.5 md:gap-2">
          <ShoppingBag className="w-3.5 h-3.5 md:w-4 md:h-4" />
          <span>ORDER NOW</span>
        </span>
        <span className="font-mono tabular-nums text-[11px] md:text-[12px] px-2.5 py-0.5 rounded-full bg-[#0D0D0D] text-[#EBB454]">
          {totalCount} · ${total.toFixed(2)}
        </span>
      </button>
    );
  }

  return (
    <aside
      key={`bubble-${popKey}`}
      aria-label="Order summary pop-up"
      className="animate-order-pop fixed bottom-5 right-5 md:bottom-6 md:right-6 z-40 w-[192px] md:w-auto md:max-w-[calc(100vw-2rem)] rounded-[24px] md:rounded-full bg-[#0D0D0D]/92 backdrop-blur-md text-[#FFFCEC] border border-[#D99B38]/65 shadow-[0_22px_56px_rgba(0,0,0,0.68)] p-3.5 md:px-4 md:py-2.5 flex flex-col md:flex-row md:items-center gap-3 md:gap-3.5"
    >
      {/* Selected Item Summary + Mobile Collapse Button */}
      <div className="flex items-start md:items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-[#D99B38]/15 border border-[#D99B38]/50 text-[#EBB454] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={2} />
          </span>

          <div className="min-w-0 md:max-w-[190px]">
            <p className="text-[12px] md:text-[13px] font-medium text-[#FFFCEC] truncate leading-tight">
              {summaryLabel}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[#EBB454] leading-tight mt-0.5">
              {totalCount} {totalCount === 1 ? 'item' : 'items'} · ${total.toFixed(2)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onMinimize}
          aria-label="Collapse order bubble"
          className="md:hidden w-6 h-6 rounded-full flex items-center justify-center text-[#FFFCEC]/55 hover:text-[#FFFCEC] hover:bg-[#FFFCEC]/10 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quantity Stepper + Edit Row (Portrait Stack on Mobile, Inline on Desktop) */}
      <div className="flex items-center justify-between md:justify-start gap-2 md:gap-3 shrink-0">
        <div className="inline-flex items-center rounded-full border border-[#FFFCEC]/20 bg-[#151413] px-1 py-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateQty(latestEntry.key, -1)}
            aria-label={`Decrease ${latestEntry.item.name}`}
            className="w-6 h-6 rounded-full flex items-center justify-center text-[#FFFCEC]/70 hover:text-[#FFFCEC] hover:bg-[#FFFCEC]/10 transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="min-w-[20px] text-center font-mono text-[12px] tabular-nums text-[#FFFCEC]">
            {totalCount}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(latestEntry.key, 1)}
            aria-label={`Increase ${latestEntry.item.name}`}
            className="w-6 h-6 rounded-full flex items-center justify-center text-[#FFFCEC]/70 hover:text-[#FFFCEC] hover:bg-[#FFFCEC]/10 transition-colors"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onEditOrder}
          aria-label="Edit order items"
          className="inline-flex items-center justify-center gap-1 rounded-full border border-[#FFFCEC]/25 hover:border-[#FFFCEC] text-[#FFFCEC] text-[11px] font-medium px-3 py-1.5 md:py-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Pencil className="w-3 h-3" />
          <span>Edit</span>
        </button>
      </div>

      {/* Primary Rounded Pill ORDER NOW Button */}
      <button
        type="button"
        onClick={onCompleteOrder}
        className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#D99B38] hover:bg-[#EBB454] active:scale-[0.97] text-[#0D0D0D] font-semibold text-[11px] md:text-[12px] tracking-[0.09em] uppercase px-4 md:px-5 py-2.5 transition-all whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(217,155,56,0.28)]"
      >
        <span>ORDER NOW</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>

      {/* Desktop Minimize Bubble Button */}
      <button
        type="button"
        onClick={onMinimize}
        aria-label="Collapse order bubble"
        className="hidden md:flex w-7 h-7 rounded-full items-center justify-center text-[#FFFCEC]/55 hover:text-[#FFFCEC] hover:bg-[#FFFCEC]/10 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </aside>
  );
}
