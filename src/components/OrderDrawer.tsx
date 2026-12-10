import { useEffect, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { RESTAURANT_INFO, type CartItem } from '../data/menu';

interface OrderDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  initialFulfillment?: 'pickup' | 'delivery';
}

interface ConfirmedReceipt {
  orderNumber: string;
  fulfillment: 'pickup' | 'delivery';
  customerName: string;
  phone: string;
  address?: string;
  items: CartItem[];
  total: number;
  eta: string;
}

export function OrderDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  initialFulfillment = 'pickup',
}: OrderDrawerProps) {
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>(initialFulfillment);
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<ConfirmedReceipt | null>(null);

  useEffect(() => {
    setFulfillment(initialFulfillment);
  }, [initialFulfillment]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const qualifiesFreeDelivery = subtotal >= RESTAURANT_INFO.freeDeliveryThreshold;
  const deliveryFee =
    fulfillment === 'delivery' && subtotal > 0 && !qualifiesFreeDelivery
      ? RESTAURANT_INFO.deliveryFee
      : 0;
  const tax = subtotal * RESTAURANT_INFO.taxRate;
  const total = subtotal + deliveryFee + tax;

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) {
      setFormError('Please provide your name and phone number so our kitchen can reach you.');
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      setFormError('Please enter your Brooklyn delivery street address.');
      return;
    }

    const orderNum = `BPC-${Math.floor(1000 + Math.random() * 9000)}`;
    setReceipt({
      orderNumber: orderNum,
      fulfillment,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: fulfillment === 'delivery' ? address.trim() : undefined,
      items: [...items],
      total,
      eta: fulfillment === 'pickup' ? '20–25 mins at 2113 Avenue Z' : '35–45 mins to your door',
    });
    setFormError('');
    setStep('confirmed');
    onClearCart();
  };

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setReceipt(null);
    }
    onClose();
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
              {step === 'confirmed' ? 'Order Confirmed' : 'Your Order'}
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

        {/* Fulfillment Toggle */}
        {step !== 'confirmed' && (
          <div className="px-6 pt-5 pb-4 border-b border-[#0D0D0D]/12">
            <div className="grid grid-cols-2 p-1 bg-white/70 border border-[#0D0D0D]/15">
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  fulfillment === 'pickup'
                    ? 'bg-[#0D0D0D] text-[#FFFCEC]'
                    : 'text-[#574E45] hover:text-[#0D0D0D]'
                }`}
              >
                Pickup · 20–25m
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  fulfillment === 'delivery'
                    ? 'bg-[#0D0D0D] text-[#FFFCEC]'
                    : 'text-[#574E45] hover:text-[#0D0D0D]'
                }`}
              >
                Delivery · 35–45m
              </button>
            </div>
            {fulfillment === 'delivery' && subtotal > 0 && (
              <p className="mt-2.5 text-[12px] text-[#574E45]">
                {qualifiesFreeDelivery
                  ? 'Free local Brooklyn delivery unlocked on this order.'
                  : `Add $${(RESTAURANT_INFO.freeDeliveryThreshold - subtotal).toFixed(2)} more for free local delivery.`}
              </p>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'confirmed' && receipt ? (
            <div className="space-y-6">
              <div className="p-5 bg-[#0D0D0D] text-[#FFFCEC] border border-[#FFFCEC]">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#D99B38] text-[#0D0D0D] flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <div>
                    <p className="font-mono text-[12px] text-[#EBB454] tabular-nums">
                      Order #{receipt.orderNumber}
                    </p>
                    <p className="text-[15px] font-semibold text-[#FFFCEC]">
                      Sent to the Stone Oven
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-[14px] text-[#FFFCEC]/80 leading-relaxed">
                  Thank you, <span className="text-[#FFFCEC] font-medium">{receipt.customerName}</span>. Estimated{' '}
                  {receipt.fulfillment === 'pickup' ? 'pickup' : 'delivery'} window:{' '}
                  <span className="text-[#FFFCEC] font-medium">{receipt.eta}</span>.
                </p>
                {receipt.address && (
                  <p className="mt-2 text-[13px] text-[#FFFCEC]/80">
                    Delivering to: <span className="text-[#FFFCEC]">{receipt.address}</span>
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-[13px] font-medium text-[#574E45] mb-3">
                  Receipt Summary
                </h3>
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
                  <span>Total Paid at {receipt.fulfillment === 'pickup' ? 'Counter' : 'Door'}</span>
                  <span className="font-mono tabular-nums text-[#9A600D]">
                    ${receipt.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#786D62] mb-4" strokeWidth={1.5} />
              <h3 className="font-serif text-xl text-[#0D0D0D]">Your bag is empty</h3>
              <p className="mt-2 text-[14px] text-[#574E45] max-w-[260px] leading-relaxed">
                Explore our 18-inch stone-fired pizzas, Turkish pide, and homemade doner platters.
              </p>
              <a
                href="#menu"
                onClick={onClose}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-[#0D0D0D] hover:bg-[#9A600D] text-[#FFFCEC] text-[13px] font-medium px-6 py-2.5 transition-colors"
              >
                Browse Menu
              </a>
            </div>
          ) : step === 'bag' ? (
            <div className="divide-y divide-[#0D0D0D]/12">
              {items.map((entry) => (
                <div key={entry.key} className="py-4 first:pt-0 flex items-start justify-between gap-4">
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
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-serif text-lg text-[#0D0D0D]">Contact &amp; Verification</h3>
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="text-[12px] text-[#9A600D] font-medium hover:underline"
                >
                  Edit items
                </button>
              </div>

              <div>
                <label htmlFor="order-name" className="block text-[13px] text-[#574E45] mb-1.5">
                  Full Name
                </label>
                <input
                  id="order-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                />
              </div>

              <div>
                <label htmlFor="order-phone" className="block text-[13px] text-[#574E45] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(718) 555-0192"
                  className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                />
              </div>

              {fulfillment === 'delivery' && (
                <div>
                  <label
                    htmlFor="order-address"
                    className="block text-[13px] text-[#574E45] mb-1.5"
                  >
                    Brooklyn Delivery Address
                  </label>
                  <input
                    id="order-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, Apt #, Brooklyn NY 11235"
                    className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D]"
                  />
                </div>
              )}

              <div className="pt-2 text-[12px] text-[#574E45] leading-relaxed">
                Pay securely by card or cash upon {fulfillment === 'pickup' ? 'counter pickup' : 'delivery'}.
              </div>

              {formError && (
                <p role="alert" className="text-[13px] text-[#9A600D] font-medium">
                  {formError}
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
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                </div>
                {fulfillment === 'delivery' && (
                  <div className="flex justify-between text-[#574E45]">
                    <span>Local Delivery</span>
                    <span className="font-mono tabular-nums">
                      {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#574E45]">
                  <span>NY Sales Tax</span>
                  <span className="font-mono tabular-nums">${tax.toFixed(2)}</span>
                </div>
                <div className="pt-2.5 mt-2.5 border-t border-[#0D0D0D]/12 flex justify-between text-[15px] font-semibold text-[#0D0D0D]">
                  <span>Total</span>
                  <span className="font-mono tabular-nums text-[#9A600D]">
                    ${total.toFixed(2)}
                  </span>
                </div>
              </div>

              {step === 'bag' ? (
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full mt-2 rounded-full bg-[#D99B38] hover:bg-[#EBB454] text-[#0D0D0D] font-semibold text-[13px] tracking-[0.08em] uppercase py-3.5 transition-colors"
                >
                  Proceed to Checkout
                </button>
              ) : (
                <button
                  type="submit"
                  form="checkout-form"
                  className="w-full mt-2 rounded-full bg-[#D99B38] hover:bg-[#EBB454] text-[#0D0D0D] font-semibold text-[13px] tracking-[0.08em] uppercase py-3.5 transition-colors"
                >
                  Place {fulfillment === 'pickup' ? 'Pickup' : 'Delivery'} Order · ${total.toFixed(2)}
                </button>
              )}
            </div>
          )
        )}
      </aside>
    </div>
  );
}
