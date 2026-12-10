import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { MenuItem } from '../data/menu';
import { DishImage } from './DishImage';

interface DishModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onAddToCart: (payload: {
    item: MenuItem;
    optionLabel?: string;
    unitPrice: number;
    quantity: number;
    notes?: string;
  }) => void;
}

export function DishModal({ item, onClose, onAddToCart }: DishModalProps) {
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setSelectedOptionIndex(0);
    setQuantity(1);
    setNotes('');
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const selectedOption = item.options?.[selectedOptionIndex];
  const unitPrice = item.price + (selectedOption?.priceDelta ?? 0);
  const lineTotal = unitPrice * quantity;

  const handleConfirm = () => {
    onAddToCart({
      item,
      optionLabel: selectedOption?.label,
      unitPrice,
      quantity,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFCEC] text-[#0D0D0D] border-2 border-[#FFFCEC] ring-1 ring-[#0D0D0D]/15 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {item.image && (
          <div className="relative">
            <DishImage
              src={item.image}
              alt={item.name}
              title={item.name}
              aspectClass="aspect-[16/9]"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish details"
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-[#0D0D0D]/80 text-[#FFFCEC] hover:text-[#EBB454] border border-[#FFFCEC]/30 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] text-[#6B6157] tracking-[0.04em]">
                {item.category}
                {item.note ? ` · ${item.note}` : ''}
              </p>
              <h3
                id="dish-modal-title"
                className="mt-1.5 font-serif text-2xl sm:text-[28px] font-semibold text-[#0D0D0D] leading-tight"
              >
                {item.name}
              </h3>
            </div>
            {!item.image && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish details"
                className="w-10 h-10 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <p className="mt-3 text-[15px] leading-relaxed text-[#574E45]">
            {item.description}
          </p>

          {item.options && item.options.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#0D0D0D]/12">
              <p className="text-[13px] font-medium text-[#0D0D0D] mb-3">
                Preparation &amp; Size
              </p>
              <div className="space-y-2">
                {item.options.map((opt, idx) => {
                  const active = idx === selectedOptionIndex;
                  const optPrice = item.price + opt.priceDelta;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedOptionIndex(idx)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-left border transition-colors duration-150 ${
                        active
                          ? 'border-[#0D0D0D] bg-[#0D0D0D] text-[#FFFCEC]'
                          : 'border-[#0D0D0D]/15 bg-white/60 text-[#574E45] hover:border-[#0D0D0D]/40 hover:text-[#0D0D0D]'
                      }`}
                    >
                      <span className="text-[14px] font-medium">{opt.label}</span>
                      <span
                        className={`font-mono text-[13px] tabular-nums ${
                          active ? 'text-[#EBB454]' : 'text-[#9A600D]'
                        }`}
                      >
                        ${optPrice.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#0D0D0D]/12">
            <label
              htmlFor="dish-special-notes"
              className="block text-[13px] font-medium text-[#0D0D0D] mb-2"
            >
              Kitchen Note (Optional)
            </label>
            <input
              id="dish-special-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., extra crisp crust, sauce on the side, no onions"
              className="w-full bg-white/75 border border-[#0D0D0D]/15 px-4 py-3 text-[14px] text-[#0D0D0D] placeholder:text-[#786D62] focus:outline-none focus:border-[#9A600D] transition-colors"
            />
          </div>
        </div>

        <div className="px-6 sm:px-8 py-5 border-t border-[#0D0D0D]/12 bg-[#FFFCEC] flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
          <div className="inline-flex items-center border border-[#0D0D0D]/20 bg-white/70">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D] transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-mono text-[14px] tabular-nums text-[#0D0D0D]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="w-10 h-10 flex items-center justify-center text-[#574E45] hover:text-[#0D0D0D] transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-3 rounded-full bg-[#D99B38] hover:bg-[#EBB454] text-[#0D0D0D] font-semibold text-[13px] tracking-[0.04em] px-7 py-3 min-h-[44px] transition-colors whitespace-nowrap"
          >
            <span>Add to Order</span>
            <span className="font-mono tabular-nums">${lineTotal.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
