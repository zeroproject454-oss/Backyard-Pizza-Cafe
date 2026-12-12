import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Minus, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react';
import {
  SIGNATURE_PIES,
  getSignaturePieById,
  type CrustOption,
  type PlacedSignatureOrder,
  type SignatureOrderLine,
  type SignaturePieId,
  type ToppingId,
} from '../config/signaturePies';

export interface SignatureOrderModalProps {
  open: boolean;
  onClose: () => void;
  lines: SignatureOrderLine[];
  thumbnails: Partial<Record<SignaturePieId, string>>;
  onQuickAdd: (itemId: SignaturePieId) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveLine: (key: string) => void;
  onClearOrder: () => void;
  onCustomizeLine: (line: SignatureOrderLine) => void;
  /** Optional integration hook to connect a live ordering backend later */
  onPlaceOrder?: (order: PlacedSignatureOrder) => Promise<void> | void;
  /** Element that triggered opening the dialog, so focus returns to it on close */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function formatLineSummary(
  itemId: SignaturePieId,
  crust: CrustOption,
  toppings: ToppingId[]
): string {
  const cfg = getSignaturePieById(itemId);
  const parts: string[] = [];
  if (cfg.hasCrustOption) {
    parts.push(crust === 'whole-wheat' ? 'Whole Wheat Crust' : 'Regular Crust');
  } else {
    parts.push('Crisp Flatbread');
  }
  if (toppings.length > 0) {
    const labels = toppings.map(
      (tid) => cfg.toppings.find((t) => t.id === tid)?.label ?? tid
    );
    parts.push(labels.join(', '));
  } else {
    parts.push('No extra toppings');
  }
  return parts.join(' · ');
}

export function SignatureOrderModal({
  open,
  onClose,
  lines,
  thumbnails,
  onQuickAdd,
  onUpdateQty,
  onRemoveLine,
  onClearOrder,
  onCustomizeLine,
  onPlaceOrder,
  returnFocusRef,
}: SignatureOrderModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElRef = useRef<HTMLElement | null>(null);

  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedSignatureOrder | null>(null);

  const total = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  // Manage focus trap, Esc key, body scroll lock, and return-focus restoration
  useEffect(() => {
    if (!open) return;

    previousActiveElRef.current =
      returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first focusable control inside the dialog once mounted
    const focusTimer = window.setTimeout(() => {
      const root = dialogRef.current;
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      (focusables[0] ?? root).focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousActiveElRef.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  // Reset confirmation view if user closes and reopens after placing
  useEffect(() => {
    if (!open) {
      const t = window.setTimeout(() => {
        setPlacedOrder(null);
        setErrorMsg(null);
      }, 240);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      setErrorMsg('Add at least one signature pie before placing your order.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }
    if (fulfillment === 'delivery' && !deliveryAddress.trim()) {
      setErrorMsg('Please enter a delivery address.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    const order: PlacedSignatureOrder = {
      orderNumber: `BP-${Math.floor(1000 + Math.random() * 9000)}`,
      fulfillment,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : undefined,
      notes: notes.trim() || undefined,
      lines: [...lines],
      total: Number(total.toFixed(2)),
      placedAt: new Date().toISOString(),
    };

    try {
      if (onPlaceOrder) {
        await onPlaceOrder(order);
      }
      setPlacedOrder(order);
      onClearOrder();
    } catch {
      setErrorMsg('Could not submit your order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="signature-order-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleBackdropClick}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          style={{
            backgroundColor: 'rgba(10, 7, 7, 0.45)',
            backdropFilter: 'blur(16px) saturate(1.1)',
            WebkitBackdropFilter: 'blur(16px) saturate(1.1)',
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="signature-order-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[760px] max-h-[90vh] flex flex-col overflow-hidden text-[#f6efe6] outline-none"
            style={{
              backgroundColor: 'rgba(24, 19, 18, 0.82)',
              border: '1px solid #3a302c',
              borderRadius: '22px',
              boxShadow: '0 34px 90px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(232, 176, 74, 0.08)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#3a302c]">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e8b04a]">
                  Signature Pies · Order Now
                </p>
                <h2
                  id="signature-order-title"
                  className="mt-1 font-serif text-[26px] sm:text-[30px] font-bold leading-tight text-[#f6efe6]"
                >
                  {placedOrder ? 'Order Received' : 'Your Oven Order'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order dialog"
                className="w-11 h-11 rounded-full border border-[#3a302c] bg-[#121010]/70 hover:border-[#e8b04a] text-[#b9aea4] hover:text-[#f6efe6] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {placedOrder ? (
                <div className="py-6 text-center max-w-md mx-auto">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#e8b04a]/18 border border-[#e8b04a] flex items-center justify-center text-[#e8b04a]">
                    <Check className="w-7 h-7" strokeWidth={2.5} />
                  </div>
                  <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#e8b04a]">
                    Order {placedOrder.orderNumber}
                  </p>
                  <h3 className="mt-1 font-serif text-[28px] font-bold text-[#f6efe6]">
                    Thank you, {placedOrder.customerName}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-[#b9aea4]">
                    We&apos;ve logged your{' '}
                    {placedOrder.fulfillment === 'delivery' ? 'delivery' : 'pickup'} order totaling{' '}
                    <span className="font-mono font-semibold text-[#f6efe6] tabular-nums">
                      ${placedOrder.total.toFixed(2)}
                    </span>
                    .
                  </p>

                  <div className="mt-5 rounded-2xl border border-[#3a302c] bg-[#121010]/70 p-4 text-left space-y-2 text-[13px]">
                    {placedOrder.lines.map((line) => {
                      const cfg = getSignaturePieById(line.itemId);
                      return (
                        <div key={line.key} className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#f6efe6]">
                              {line.quantity} × {cfg.name}
                            </p>
                            <p className="text-[12px] text-[#8a7f78]">
                              {formatLineSummary(line.itemId, line.crust, line.toppings)}
                            </p>
                          </div>
                          <span className="font-mono text-[#e8b04a] tabular-nums shrink-0">
                            ${(line.unitPrice * line.quantity).toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {!onPlaceOrder && (
                    <p className="mt-4 font-mono text-[11px] text-[#8a7f78]">
                      Preview only: orders aren&apos;t sent yet
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 inline-flex items-center justify-center rounded-full bg-[#e8b04a] hover:bg-[#f1bd5e] text-[#121010] font-semibold text-[13px] tracking-[0.04em] px-8 min-h-[46px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
                  >
                    Back to Signature Pies
                  </button>
                </div>
              ) : (
                <>
                  {/* Quick-Add Row for all 3 Signature Items */}
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78] mb-3">
                      Quick Add Signature Pies
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {SIGNATURE_PIES.map((pie) => (
                        <div
                          key={pie.id}
                          className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#3a302c] bg-[#121010]/70 p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {thumbnails[pie.id] ? (
                              <img
                                src={thumbnails[pie.id]}
                                alt={pie.name}
                                className="w-11 h-11 rounded-full object-cover border border-[#3a302c] shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-[#241c1a] border border-[#3a302c] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#f6efe6] truncate">
                                {pie.name}
                              </p>
                              <p className="font-mono text-[12px] text-[#e8b04a] tabular-nums">
                                ${pie.basePrice.toFixed(2)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAdd(pie.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#e8b04a]/70 hover:bg-[#e8b04a] text-[#e8b04a] hover:text-[#121010] font-semibold text-[12px] px-3 min-h-[36px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Order Lines */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78]">
                        Selected Items ({lines.reduce((s, l) => s + l.quantity, 0)})
                      </p>
                      {lines.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearOrder}
                          className="text-[12px] text-[#8a7f78] hover:text-[#e8b04a] transition-colors focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    {lines.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#3a302c] bg-[#121010]/45 px-5 py-7 text-center">
                        <p className="text-[14px] text-[#b9aea4]">
                          Your oven box is empty. Use Quick Add above or customize a pie in 3D.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {lines.map((line) => {
                          const cfg = getSignaturePieById(line.itemId);
                          const thumb = thumbnails[line.itemId];
                          return (
                            <div
                              key={line.key}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 rounded-2xl border border-[#3a302c] bg-[#121010]/75 p-3.5"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt={cfg.name}
                                    className="w-12 h-12 rounded-full object-cover border border-[#3a302c] shrink-0 mt-0.5"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-full bg-[#241c1a] border border-[#3a302c] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-serif text-[18px] font-bold text-[#f6efe6]">
                                      {cfg.name}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => onCustomizeLine(line)}
                                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#e8b04a] hover:underline focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                                    >
                                      <SlidersHorizontal className="w-3 h-3" />
                                      <span>Customize</span>
                                    </button>
                                  </div>
                                  <p className="mt-0.5 text-[12px] leading-relaxed text-[#b9aea4]">
                                    {formatLineSummary(line.itemId, line.crust, line.toppings)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <div className="inline-flex items-center rounded-full border border-[#3a302c] bg-[#181312] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(line.key, -1)}
                                    aria-label={`Decrease ${cfg.name} quantity`}
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#b9aea4] hover:text-[#f6efe6] hover:bg-[#2a2220] transition-colors focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="min-w-[28px] text-center font-mono text-[13px] font-semibold tabular-nums text-[#f6efe6]">
                                    {line.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(line.key, 1)}
                                    aria-label={`Increase ${cfg.name} quantity`}
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#b9aea4] hover:text-[#f6efe6] hover:bg-[#2a2220] transition-colors focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <span className="min-w-[68px] text-right font-mono text-[14px] font-semibold text-[#e8b04a] tabular-nums">
                                  ${(line.unitPrice * line.quantity).toFixed(2)}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => onRemoveLine(line.key)}
                                  aria-label={`Remove ${cfg.name}`}
                                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#8a7f78] hover:text-[#f6efe6] hover:bg-[#2a2220] transition-colors focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Checkout Form */}
                  <form id="signature-order-form" onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-[#3a302c]">
                    {/* Pickup / Delivery Segmented Control */}
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78] mb-2">
                        Fulfillment
                      </p>
                      <div
                        role="group"
                        aria-label="Fulfillment method"
                        className="inline-grid grid-cols-2 rounded-full border border-[#3a302c] bg-[#121010]/80 p-1 w-full sm:w-auto sm:min-w-[260px]"
                      >
                        {(['pickup', 'delivery'] as const).map((mode) => {
                          const active = fulfillment === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setFulfillment(mode)}
                              aria-pressed={active}
                              className={`rounded-full px-5 min-h-[40px] text-[13px] font-semibold capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a] ${
                                active
                                  ? 'bg-[#e8b04a] text-[#121010]'
                                  : 'text-[#b9aea4] hover:text-[#f6efe6]'
                              }`}
                            >
                              {mode}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="sig-order-name"
                          className="block text-[12px] font-medium text-[#b9aea4] mb-1.5"
                        >
                          Name *
                        </label>
                        <input
                          id="sig-order-name"
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full rounded-xl border border-[#3a302c] bg-[#121010]/85 px-3.5 min-h-[44px] text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:border-[#e8b04a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b04a]/40"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sig-order-phone"
                          className="block text-[12px] font-medium text-[#b9aea4] mb-1.5"
                        >
                          Phone *
                        </label>
                        <input
                          id="sig-order-phone"
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="(718) 555-0194"
                          className="w-full rounded-xl border border-[#3a302c] bg-[#121010]/85 px-3.5 min-h-[44px] text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:border-[#e8b04a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b04a]/40"
                        />
                      </div>
                    </div>

                    {fulfillment === 'delivery' && (
                      <div>
                        <label
                          htmlFor="sig-order-address"
                          className="block text-[12px] font-medium text-[#b9aea4] mb-1.5"
                        >
                          Delivery Address *
                        </label>
                        <input
                          id="sig-order-address"
                          type="text"
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Street address, apartment, Brooklyn NY"
                          className="w-full rounded-xl border border-[#3a302c] bg-[#121010]/85 px-3.5 min-h-[44px] text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:border-[#e8b04a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b04a]/40"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="sig-order-notes"
                        className="block text-[12px] font-medium text-[#b9aea4] mb-1.5"
                      >
                        Kitchen Notes
                      </label>
                      <textarea
                        id="sig-order-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Well done crust, extra napkins, gate code..."
                        className="w-full rounded-xl border border-[#3a302c] bg-[#121010]/85 px-3.5 py-2.5 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:border-[#e8b04a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b04a]/40 resize-none"
                      />
                    </div>

                    {errorMsg && (
                      <p role="alert" className="text-[13px] text-[#f29b7c]">
                        {errorMsg}
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>

            {/* Footer with Total + PLACE ORDER button */}
            {!placedOrder && (
              <div className="px-6 py-4 border-t border-[#3a302c] bg-[#121010]/65 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78]">
                      Total
                    </span>
                    <span className="font-serif text-[28px] font-bold text-[#f6efe6] tabular-nums leading-none">
                      ${total.toFixed(2)}
                    </span>
                  </div>
                  {!onPlaceOrder && (
                    <p className="mt-1 font-mono text-[11px] text-[#8a7f78]">
                      Preview only: orders aren&apos;t sent yet
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  form="signature-order-form"
                  disabled={submitting || lines.length === 0}
                  className="inline-flex items-center justify-center rounded-full bg-[#e8b04a] hover:bg-[#f2be60] disabled:opacity-45 disabled:pointer-events-none text-[#121010] font-bold text-[13px] tracking-[0.08em] uppercase px-8 min-h-[48px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
                >
                  {submitting ? 'Placing…' : 'PLACE ORDER'}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
