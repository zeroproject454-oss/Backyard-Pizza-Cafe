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
        className="w-full max-w-xl bg-[#1a1413] text-[#d9cfc6] border border-[#3a302c] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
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
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-[#121010]/85 text-[#f6efe6] hover:text-[#e8b04a] border border-[#3a302c] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] text-[#b9aea4] tracking-[0.04em]">
                {item.category}
                {item.note ? ` · ${item.note}` : ''}
              </p>
              <h3
                id="dish-modal-title"
                className="mt-1.5 font-serif text-2xl sm:text-[28px] font-semibold text-[#f6efe6] leading-tight"
              >
                {item.name}
              </h3>
            </div>
            {!item.image && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish details"
                className="w-10 h-10 flex items-center justify-center text-[#b9aea4] hover:text-[#f6efe6] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <p className="mt-3 text-[15px] leading-relaxed text-[#d9cfc6]">
            {item.description}
          </p>

          {item.options && item.options.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#3a302c]">
              <p className="text-[13px] font-medium text-[#f6efe6] mb-3">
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
                          ? 'border-[#e8b04a] bg-[rgba(36,28,26,0.85)] text-[#f6efe6]'
                          : 'border-[#3a302c] bg-[rgba(0,0,0,0.35)] text-[#d9cfc6] hover:border-[#4a3f3a] hover:text-[#f6efe6]'
                      }`}
                    >
                      <span className="text-[14px] font-medium">{opt.label}</span>
                      <span className="font-mono text-[13px] tabular-nums text-[#e8b04a]">
                        ${optPrice.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#3a302c]">
            <label
              htmlFor="dish-special-notes"
              className="block text-[13px] font-medium text-[#f6efe6] mb-2"
            >
              Kitchen Note (Optional)
            </label>
            <input
              id="dish-special-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., extra crisp crust, sauce on the side, no onions"
              className="w-full bg-[rgba(0,0,0,0.35)] border border-[#3a302c] px-4 py-3 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:outline-none focus:border-[#e8b04a] transition-colors"
            />
          </div>
        </div>

        <div className="px-6 sm:px-8 py-5 border-t border-[#3a302c] bg-[#1a1413] flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
          <div className="inline-flex items-center border border-[#3a302c] bg-[rgba(0,0,0,0.35)]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 flex items-center justify-center text-[#b9aea4] hover:text-[#f6efe6] transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-mono text-[14px] tabular-nums text-[#f6efe6]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="w-10 h-10 flex items-center justify-center text-[#b9aea4] hover:text-[#f6efe6] transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-3 rounded-full bg-[#e8b04a] hover:bg-[#f0be62] text-[#1a1208] font-semibold text-[13px] tracking-[0.04em] px-7 py-3 min-h-[44px] transition-colors whitespace-nowrap"
          >
            <span>Add to Order</span>
            <span className="font-mono tabular-nums">${lineTotal.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
