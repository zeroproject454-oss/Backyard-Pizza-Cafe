import { useEffect, useState, type FormEvent } from 'react';
import { Check, ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { RESTAURANT_INFO, SLICE_ORDER_URL, type CartItem } from '../data/menu';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '8a6e5d88-4423-4918-9c75-5a63809d1d65';

interface OrderDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

interface ConfirmedOrder {
  customerName: string;
  phone: string;
  email: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
}

export function OrderDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: OrderDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseDrawer();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, step]);

  if (!open) return null;

  const subtotal = items.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const tax = subtotal * RESTAURANT_INFO.taxRate;
  const total = subtotal + tax;

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setReceipt(null);
    }
    setErrorMessage('');
    onClose();
  };

  const handleOrderSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setErrorMessage('');

    const formattedItems = items
      .map((entry) => {
        const optionPart = entry.optionLabel ? ` (${entry.optionLabel})` : '';
        const notesPart = entry.notes ? ` [Note: ${entry.notes}]` : '';
        return `${entry.quantity}x ${entry.item.name}${optionPart}${notesPart} — $${(
          entry.unitPrice * entry.quantity
        ).toFixed(2)}`;
      })
      .join('\n');

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: 'Novo pedido - Backyard Pizza Cafe',
          name: customerName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          items: formattedItems,
          subtotal: `$${subtotal.toFixed(2)}`,
          tax: `$${tax.toFixed(2)}`,
          total: `$${total.toFixed(2)}`,
          message: `Order Items:\n${formattedItems}\n\nSubtotal: $${subtotal.toFixed(
            2
          )}\nEst. NY Sales Tax: $${tax.toFixed(2)}\nTotal: $${total.toFixed(2)}`,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        setReceipt({
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          items: [...items],
          subtotal,
          tax,
          total,
        });
        setCustomerName('');
        setPhone('');
        setEmail('');
        setStep('confirmed');
        onClearCart();
      } else {
        setErrorMessage('Something went wrong, please try again.');
      }
    } catch {
      setErrorMessage('Something went wrong, please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Your Order"
      onClick={handleCloseDrawer}
    >
      <aside
        className="w-full max-w-[460px] h-full bg-[#FFFCEC] text-[#0D0D0D] border-l border-[#0D0D0D]/12 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#0D0D0D]/12 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#0D0D0D]">
              {step === 'confirmed' ? 'Order Sent' : 'Your Order List'}
            </h2>
            <p className="text-[12px] text-[#574E45] mt-0.5">
              {RESTAURANT_INFO.addressLine1} · {RESTAURANT_INFO.phone}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close order drawer"
            className="w-10 h-10 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'confirmed' && receipt ? (
            <div className="space-y-6">
              <div className="p-5 bg-[#0D0D0D] text-[#FFFCEC] border border-[#0D0D0D]">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#D99B38] text-[#0D0D0D] flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-[#FFFCEC]">
                      Order Received
                    </p>
                    <p className="text-[12px] text-[#EBB454]">Backyard Pizza Cafe</p>
                  </div>
                </div>
                <p className="mt-4 text-[14px] text-[#FFFCEC]/85 leading-relaxed">
                  Thank you, <span className="text-[#FFFCEC] font-medium">{receipt.customerName}</span>!
                  Your order has been sent and we&apos;ll reach out shortly at{' '}
                  <span className="font-mono text-[#FFFCEC]">{receipt.phone}</span>.
                </p>
              </div>

              <div>
                <h3 className="text-[13px] font-medium text-[#574E45] mb-3">Order Summary</h3>
                <div className="divide-y divide-[#0D0D0D]/12 border-t border-b border-[#0D0D0D]/12">
                  {receipt.items.map((entry) => (
                    <div key={entry.key} className="py-3 flex justify-between gap-4 text-[14px]">
                      <div>
                        <p className="text-[#0D0D0D]">
                          <span className="font-mono text-[#9A600D] tabular-nums mr-2">
                            {entry.quantity}×
                          </span>
                          {entry.item.name}
                        </p>
                        {entry.optionLabel && (
                          <p className="text-[12px] text-[#574E45] mt-0.5">{entry.optionLabel}</p>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-[#0D0D0D] shrink-0">
                        ${(entry.unitPrice * entry.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between items-center text-[15px] font-semibold text-[#0D0D0D]">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums text-[#9A600D]">
                    ${receipt.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#786D62] mb-4" strokeWidth={1.5} />
              <h3 className="font-serif text-xl text-[#0D0D0D]">Your order list is empty</h3>
              <p className="mt-2 text-[14px] text-[#574E45] max-w-[270px] leading-relaxed">
                Explore our 100% Halal 18-inch pizzas, Iskender Kebab, and Homemade Gyro (Doner).
              </p>
              <a
                href={SLICE_ORDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#D99B38] hover:bg-[#EBB454] text-[#0D0D0D] text-[13px] font-semibold px-6 py-2.5 transition-colors"
              >
                <span>Order Online on Slice</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : step === 'bag' ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <p className="text-[12px] text-[#574E45]">
                  Selected items ({items.reduce((acc, i) => acc + i.quantity, 0)})
                </p>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-[12px] font-medium text-[#9A600D] hover:underline"
                >
                  Clear all
                </button>
              </div>
              <div className="divide-y divide-[#0D0D0D]/12">
                {items.map((entry) => (
                  <div
                    key={entry.key}
                    className="py-4 first:pt-0 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium text-[#0D0D0D]">{entry.item.name}</p>
                      {entry.optionLabel && (
                        <p className="text-[12px] text-[#574E45] mt-0.5">{entry.optionLabel}</p>
                      )}
                      {entry.notes && (
                        <p className="text-[12px] text-[#9A600D] mt-1">Note: {entry.notes}</p>
                      )}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center border border-[#0D0D0D]/15 bg-white/75">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, -1)}
                            aria-label={`Decrease ${entry.item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-[13px] tabular-nums text-[#0D0D0D]">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, 1)}
                            aria-label={`Increase ${entry.item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.key)}
                          aria-label={`Remove ${entry.item.name}`}
                          className="p-1.5 text-[#786D62] hover:text-[#0D0D0D] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <span className="font-mono text-[14px] tabular-nums text-[#0D0D0D] shrink-0">
                      ${(entry.unitPrice * entry.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form id="order-submit-form" onSubmit={handleOrderSubmit} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-serif text-lg text-[#0D0D0D]">Your Contact Details</h3>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage('');
                    setStep('bag');
                  }}
                  className="text-[12px] text-[#9A600D] font-medium hover:underline"
                >
                  Edit items
                </button>
              </div>

              <div>
                <label htmlFor="order-name" className="block text-[13px] text-[#574E45] mb-1.5">
                  Name
                </label>
                <input
                  id="order-name"
                  name="name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                />
              </div>

              <div>
                <label htmlFor="order-phone" className="block text-[13px] text-[#574E45] mb-1.5">
                  Phone
                </label>
                <input
                  id="order-phone"
                  name="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(718) 555-0192"
                  className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                />
              </div>

              <div>
                <label htmlFor="order-email" className="block text-[13px] text-[#574E45] mb-1.5">
                  Email
                </label>
                <input
                  id="order-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                />
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="p-3 border border-[#9A600D]/40 bg-[#9A600D]/10 text-[13px] text-[#9A600D] font-medium"
                >
                  {errorMessage}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {step === 'confirmed' ? (
          <div className="p-6 border-t border-[#0D0D0D]/12 bg-[#FFFCEC]">
            <button
              type="button"
              onClick={handleCloseDrawer}
              className="w-full rounded-full bg-[#0D0D0D] hover:bg-[#9A600D] text-[#FFFCEC] font-semibold text-[13px] tracking-[0.06em] uppercase py-3.5 transition-colors"
            >
              Return to Menu
            </button>
          </div>
        ) : (
          items.length > 0 && (
            <div className="p-6 border-t border-[#0D0D0D]/12 bg-[#FFFCEC] space-y-3">
              <div className="space-y-1.5 text-[13px]">
                <div className="flex justify-between text-[#574E45]">
                  <span>Estimated Subtotal</span>
                  <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#574E45]">
                  <span>Est. NY Sales Tax</span>
                  <span className="font-mono tabular-nums">${tax.toFixed(2)}</span>
                </div>
                <div className="pt-2.5 mt-2.5 border-t border-[#0D0D0D]/12 flex justify-between text-[15px] font-semibold text-[#0D0D0D]">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums text-[#9A600D]">${total.toFixed(2)}</span>
                </div>
              </div>

              {step === 'bag' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep('checkout');
                    }}
                    className="w-full mt-2 rounded-full bg-[#D99B38] hover:bg-[#EBB454] text-[#0D0D0D] font-semibold text-[13px] tracking-[0.08em] uppercase py-3.5 transition-colors"
                  >
                    Proceed to Order
                  </button>
                  <a
                    href={SLICE_ORDER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#574E45] hover:text-[#0D0D0D] pt-1 transition-colors"
                  >
                    <span>Or order directly on Slice</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              ) : (
                <button
                  type="submit"
                  form="order-submit-form"
                  disabled={submitting}
                  className="w-full mt-2 rounded-full bg-[#D99B38] hover:bg-[#EBB454] disabled:opacity-60 text-[#0D0D0D] font-semibold text-[13px] tracking-[0.08em] uppercase py-3.5 transition-colors"
                >
                  {submitting ? 'Sending Order...' : `Send Order · $${total.toFixed(2)}`}
                </button>
              )}
            </div>
          )
        )}
      </aside>
    </div>
  );
}
