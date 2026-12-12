import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Plus, ShoppingBag } from 'lucide-react';
import {
  SIGNATURE_MENU_NOTICE,
  SIGNATURE_PIES,
  buildSignatureLineKey,
  calculateSignaturePiePrice,
  getSignaturePieById,
  type CrustOption,
  type PlacedSignatureOrder,
  type SignatureOrderLine,
  type SignaturePieId,
  type ToppingId,
} from '../config/signaturePies';
import {
  buildSignaturePieAssets,
  type SharedSignatureAssets,
} from '../lib/signaturePieTextures';
import { SignaturePiesCanvas } from './SignaturePiesCanvas';
import { SignatureOrderModal } from './SignatureOrderModal';

export interface SignaturePiesSectionProps {
  /** Optional callback to wire a real ordering backend later */
  onPlaceOrder?: (order: PlacedSignatureOrder) => Promise<void> | void;
}

export function SignaturePiesSection({ onPlaceOrder }: SignaturePiesSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const orderTriggerRef = useRef<HTMLButtonElement | null>(null);
  const viewOrderBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastOpenerRef = useRef<HTMLElement | null>(null);
  const addedTimerRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [crustByItem, setCrustByItem] = useState<Record<SignaturePieId, CrustOption>>({
    margherita: 'regular',
    lahmacun: 'regular',
    'classic-cheese': 'regular',
  });
  const [toppingsByItem, setToppingsByItem] = useState<Record<SignaturePieId, ToppingId[]>>({
    margherita: [],
    lahmacun: [],
    'classic-cheese': [],
  });

  const [orderLines, setOrderLines] = useState<SignatureOrderLine[]>([]);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const [assets, setAssets] = useState<SharedSignatureAssets | null>(null);
  const [loadingPercent, setLoadingPercent] = useState(12);
  const [isInView, setIsInView] = useState(true);

  const activePie = SIGNATURE_PIES[activeIndex];
  const activeCrust = activePie.hasCrustOption ? crustByItem[activePie.id] : 'regular';
  const activeToppings = toppingsByItem[activePie.id];

  const livePrice = useMemo(
    () => calculateSignaturePiePrice(activePie, activeToppings),
    [activePie, activeToppings]
  );

  const cartCount = useMemo(
    () => orderLines.reduce((sum, line) => sum + line.quantity, 0),
    [orderLines]
  );

  const thumbnails = useMemo<Partial<Record<SignaturePieId, string>>>(() => {
    if (!assets) return {};
    return {
      margherita: assets.pies.margherita.thumbnailUrl,
      lahmacun: assets.pies.lahmacun.thumbnailUrl,
      'classic-cheese': assets.pies['classic-cheese'].thumbnailUrl,
    };
  }, [assets]);

  // Build rectified 1536x1536 textures, height maps, roughness maps & thumbnails once
  useEffect(() => {
    let cancelled = false;
    let built: SharedSignatureAssets | null = null;

    buildSignaturePieAssets(8, (pct) => {
      if (!cancelled) setLoadingPercent(pct);
    }).then((res) => {
      if (cancelled) {
        res.dispose();
        return;
      }
      built = res;
      setAssets(res);
    });

    return () => {
      cancelled = true;
      built?.dispose();
    };
  }, []);

  // Pause 3D rendering automatically whenever the section scrolls off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const toggleTopping = (tid: ToppingId) => {
    setToppingsByItem((prev) => {
      const list = prev[activePie.id];
      const next = list.includes(tid) ? list.filter((id) => id !== tid) : [...list, tid];
      return { ...prev, [activePie.id]: next };
    });
  };

  const setActiveCrust = (crust: CrustOption) => {
    if (!activePie.hasCrustOption) return;
    setCrustByItem((prev) => ({ ...prev, [activePie.id]: crust }));
  };

  const addLineToOrder = (itemId: SignaturePieId, crust: CrustOption, toppings: ToppingId[]) => {
    const pie = getSignaturePieById(itemId);
    const effectiveCrust: CrustOption = pie.hasCrustOption ? crust : 'regular';
    const unitPrice = calculateSignaturePiePrice(pie, toppings);
    const key = buildSignatureLineKey(itemId, effectiveCrust, toppings);

    setOrderLines((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          key,
          itemId,
          crust: effectiveCrust,
          toppings: [...toppings],
          unitPrice,
          quantity: 1,
        },
      ];
    });
  };

  const handleAddCurrentPie = () => {
    addLineToOrder(activePie.id, activeCrust, activeToppings);
    setJustAdded(true);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleQuickAdd = (itemId: SignaturePieId) => {
    addLineToOrder(itemId, 'regular', []);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setOrderLines((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0)
    );
  };

  const handleRemoveLine = (key: string) => {
    setOrderLines((prev) => prev.filter((l) => l.key !== key));
  };

  const handleCustomizeLine = (line: SignatureOrderLine) => {
    const idx = SIGNATURE_PIES.findIndex((p) => p.id === line.itemId);
    if (idx >= 0) setActiveIndex(idx);
    setCrustByItem((prev) => ({ ...prev, [line.itemId]: line.crust }));
    setToppingsByItem((prev) => ({ ...prev, [line.itemId]: [...line.toppings] }));
    setOrderModalOpen(false);
  };

  const openOrderModalFrom = (triggerEl: HTMLElement | null) => {
    lastOpenerRef.current = triggerEl;
    setOrderModalOpen(true);
  };

  const goPrev = () => {
    setActiveIndex((i) => (i - 1 + SIGNATURE_PIES.length) % SIGNATURE_PIES.length);
  };

  const goNext = () => {
    setActiveIndex((i) => (i + 1) % SIGNATURE_PIES.length);
  };

  const crustSubline =
    activePie.hasCrustOption && activeCrust === 'whole-wheat'
      ? activePie.crustLabelWholeWheat ?? activePie.crustLabelRegular
      : activePie.crustLabelRegular;

  return (
    <section
      ref={sectionRef}
      id="signature-pies"
      data-surface="dark"
      aria-label="Signature Pies Interactive 3D Showcase"
      className="relative bg-[#121010] text-[#f6efe6] border-b border-[#3a302c] md:pl-[176px] lg:pl-[192px] overflow-hidden"
    >
      {/* Deep red radial glow (#4a1414) centered behind the 3D food */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(74, 20, 20, 0.88) 0%, rgba(74, 20, 20, 0.34) 30%, rgba(18, 16, 16, 0) 64%)',
        }}
      />

      <div className="relative z-10 max-w-[1400px] mx-auto px-5 sm:px-6 lg:px-10 pt-6 pb-10 lg:pt-8 lg:pb-12">
        {/* Top Row: Section Lead + Top-Right Gold ORDER NOW Pill with Cart Count Badge */}
        <div className="flex items-center justify-between gap-4 pb-5 lg:pb-6 border-b border-[#3a302c]/70">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#e8b04a]">
              Signature Pies
            </span>
            <span aria-hidden="true" className="text-[#3a302c]">
              ·
            </span>
            <span className="font-mono text-[11px] text-[#8a7f78]">{SIGNATURE_MENU_NOTICE}</span>
          </div>

          <button
            ref={orderTriggerRef}
            type="button"
            onClick={() => openOrderModalFrom(orderTriggerRef.current)}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#e8b04a] hover:bg-[#f2be60] text-[#121010] font-bold text-[12px] tracking-[0.09em] uppercase px-5 min-h-[44px] transition-all duration-150 active:scale-[0.98] shadow-[0_10px_28px_rgba(232,176,74,0.28)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
            <span>ORDER NOW</span>
            <span
              aria-live="polite"
              className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#121010] text-[#e8b04a] font-mono text-[11px] font-semibold tabular-nums"
            >
              {cartCount}
            </span>
          </button>
        </div>

        {/* Main 3-Column Desktop / Mobile-Stacked Grid (Mobile: 3D top -> Info -> Make It Yours) */}
        <div className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)_minmax(280px,332px)] gap-7 lg:gap-6 items-center">
          {/* LEFT COLUMN (Desktop col 1, Mobile order 2) */}
          <div className="order-2 lg:order-1 flex flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePie.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-mono text-[12px] font-medium tracking-[0.14em] uppercase text-[#e8b04a]">
                  {activePie.indexLabel} · {activePie.categoryLabel}
                </p>

                <h1 className="mt-2.5 font-serif text-[42px] sm:text-[50px] xl:text-[54px] font-bold leading-[1.03] tracking-[-0.02em] text-[#f6efe6]">
                  {activePie.name}
                </h1>

                <p className="mt-4 text-[15px] leading-[1.68] text-[#b9aea4] max-w-[38ch]">
                  {activePie.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Live Price + Crust Subtitle */}
            <div className="mt-7 pt-5 border-t border-[#3a302c]">
              <div className="flex items-baseline gap-3">
                <p
                  aria-live="polite"
                  className="font-serif text-[40px] sm:text-[44px] font-bold leading-none text-[#f6efe6] tabular-nums"
                >
                  ${livePrice.toFixed(2)}
                </p>
              </div>
              <p className="mt-2 text-[13px] font-medium text-[#b9aea4]">{crustSubline}</p>
            </div>

            {/* Primary Pill Actions: + ADD THIS PIE & View Order */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAddCurrentPie}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e8b04a] hover:bg-[#f2be60] text-[#121010] font-bold text-[12px] tracking-[0.08em] uppercase px-6 min-h-[46px] transition-all duration-150 active:scale-[0.98] shadow-[0_12px_28px_rgba(232,176,74,0.24)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={2.6} />
                    <span>✓ ADDED</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" strokeWidth={2.5} />
                    <span>ADD THIS PIE</span>
                  </>
                )}
              </button>

              <button
                ref={viewOrderBtnRef}
                type="button"
                onClick={() => openOrderModalFrom(viewOrderBtnRef.current)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#3a302c] hover:border-[#e8b04a] text-[#f6efe6] hover:text-[#e8b04a] font-semibold text-[13px] px-5 min-h-[46px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
              >
                <span>View Order</span>
                {cartCount > 0 && (
                  <span className="font-mono text-[11px] text-[#e8b04a] tabular-nums">
                    ({cartCount})
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* CENTER COLUMN: Large Frameless 3D Canvas (Desktop col 2, Mobile order 1) */}
          <div className="order-1 lg:order-2">
            <SignaturePiesCanvas
              activeItemId={activePie.id}
              crust={activeCrust}
              activeToppings={activeToppings}
              assets={assets}
              loadingPercent={loadingPercent}
              isInView={isInView}
            />
          </div>

          {/* RIGHT COLUMN: Dark Glass "MAKE IT YOURS" Panel (Desktop col 3, Mobile order 3) */}
          <aside
            aria-label={`Customize ${activePie.name}`}
            className="order-3 rounded-[22px] border border-[#3a302c] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
            style={{
              backgroundColor: 'rgba(24, 19, 18, 0.78)',
            }}
          >
            <div className="pb-4 border-b border-[#3a302c]">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-[#e8b04a]">
                MAKE IT YOURS
              </p>
              <h2 className="mt-1 font-serif text-[24px] font-bold leading-tight text-[#f6efe6]">
                {activePie.name}
              </h2>
            </div>

            {/* Crust Segmented Control (hidden for Lahmacun) */}
            {activePie.hasCrustOption && (
              <div className="mt-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78] mb-2">
                  Crust
                </p>
                <div
                  role="group"
                  aria-label="Crust option"
                  className="grid grid-cols-2 rounded-full border border-[#3a302c] bg-[#121010]/85 p-1"
                >
                  {(
                    [
                      { id: 'regular', label: 'Regular' },
                      { id: 'whole-wheat', label: 'Whole Wheat' },
                    ] as const
                  ).map((opt) => {
                    const active = activeCrust === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setActiveCrust(opt.id)}
                        aria-pressed={active}
                        className={`rounded-full px-3 min-h-[40px] text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a] ${
                          active
                            ? 'bg-[#e8b04a] text-[#121010]'
                            : 'text-[#b9aea4] hover:text-[#f6efe6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Real-Time Toppings List */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8a7f78]">
                  Toppings
                </p>
                {activeToppings.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setToppingsByItem((prev) => ({ ...prev, [activePie.id]: [] }))
                    }
                    className="font-mono text-[11px] text-[#8a7f78] hover:text-[#e8b04a] transition-colors focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {activePie.toppings.map((topping) => {
                  const selected = activeToppings.includes(topping.id);
                  return (
                    <button
                      key={topping.id}
                      type="button"
                      onClick={() => toggleTopping(topping.id)}
                      aria-pressed={selected}
                      className={`w-full flex items-center justify-between gap-2.5 rounded-full px-3.5 min-h-[44px] text-left transition-all duration-150 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a] ${
                        selected
                          ? 'bg-[#e8b04a]/14 border-[#e8b04a] text-[#f6efe6]'
                          : 'bg-[#121010]/70 border-[#3a302c] text-[#b9aea4] hover:border-[#8a7f78] hover:text-[#f6efe6]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                            selected
                              ? 'bg-[#e8b04a] border-[#e8b04a] text-[#121010]'
                              : 'border-[#8a7f78]/60 bg-transparent'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                        <span className="text-[13px] font-medium truncate">{topping.label}</span>
                      </span>

                      <span className="font-mono text-[11px] font-medium text-[#e8b04a] tabular-nums whitespace-nowrap shrink-0">
                        {topping.priceDisplay}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom Carousel: ‹ › Arrows + 3 Round Thumbnails Cut from Each Item's Texture */}
        <div className="mt-8 lg:mt-10 pt-6 border-t border-[#3a302c]/70 flex items-center justify-center gap-4 sm:gap-7">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous signature pie"
            className="w-11 h-11 rounded-full border border-[#3a302c] bg-[#181312] hover:border-[#e8b04a] text-[#b9aea4] hover:text-[#e8b04a] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            role="tablist"
            aria-label="Choose a signature pie"
            className="flex items-center gap-4 sm:gap-7"
          >
            {SIGNATURE_PIES.map((pie, idx) => {
              const isActive = idx === activeIndex;
              const thumb = thumbnails[pie.id];
              return (
                <button
                  key={pie.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className="group flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8b04a] rounded-2xl px-1"
                >
                  <div
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden transition-all duration-300 ${
                      isActive
                        ? 'scale-110 ring-2 ring-[#e8b04a] ring-offset-2 ring-offset-[#121010] shadow-[0_0_24px_rgba(232,176,74,0.45)]'
                        : 'opacity-70 border border-[#3a302c] group-hover:opacity-100 group-hover:border-[#8a7f78]'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={pie.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#221918]" />
                    )}
                  </div>
                  <span
                    className={`text-[12px] font-medium whitespace-nowrap transition-colors ${
                      isActive ? 'text-[#f6efe6]' : 'text-[#8a7f78] group-hover:text-[#b9aea4]'
                    }`}
                  >
                    {pie.name}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next signature pie"
            className="w-11 h-11 rounded-full border border-[#3a302c] bg-[#181312] hover:border-[#e8b04a] text-[#b9aea4] hover:text-[#e8b04a] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Blurred-Background ORDER NOW Pop-Up (same page, no route change) */}
      <SignatureOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        lines={orderLines}
        thumbnails={thumbnails}
        onQuickAdd={handleQuickAdd}
        onUpdateQty={handleUpdateQty}
        onRemoveLine={handleRemoveLine}
        onClearOrder={() => setOrderLines([])}
        onCustomizeLine={handleCustomizeLine}
        onPlaceOrder={onPlaceOrder}
        returnFocusRef={lastOpenerRef}
      />
    </section>
  );
}
