import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  BACKYARD_IMAGE,
  MENU_CATEGORIES,
  MENU_ITEMS,
  RESTAURANT_INFO,
  SIGNATURE_ITEMS,
  SPOTLIGHT_ITEMS,
  STORY_IMAGE,
  type CartItem,
  type MenuCategory,
  type MenuItem,
} from './data/menu';
import { ContactSection } from './components/ContactSection';
import { DishImage } from './components/DishImage';
import { DishModal } from './components/DishModal';
import { GlassSidebar } from './components/GlassSidebar';
import { Navbar } from './components/Navbar';
import { OrderDrawer } from './components/OrderDrawer';
import { OrderPopup } from './components/OrderPopup';

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);

  const [activeCategory, setActiveCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<'bag' | 'checkout'>('bag');
  const [popupExpanded, setPopupExpanded] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const addToCart = (payload: {
    item: MenuItem;
    optionLabel?: string;
    unitPrice: number;
    quantity: number;
    notes?: string;
  }) => {
    const key = `${payload.item.id}::${payload.optionLabel || 'default'}::${payload.notes || ''}`;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity + payload.quantity }
            : entry
        );
      }
      return [
        ...prev,
        {
          key,
          item: payload.item,
          optionLabel: payload.optionLabel,
          unitPrice: payload.unitPrice,
          quantity: payload.quantity,
          notes: payload.notes,
        },
      ];
    });
    setPopupExpanded(true);
    setPopKey((k) => k + 1);
  };

  const quickAdd = (item: MenuItem) => {
    const defaultOpt = item.options?.[0];
    addToCart({
      item,
      optionLabel: defaultOpt?.label,
      unitPrice: item.price + (defaultOpt?.priceDelta ?? 0),
      quantity: 1,
    });
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + delta } : entry
        )
        .filter((entry) => entry.quantity > 0);
      if (next.length === 0) setPopupExpanded(false);
      return next;
    });
  };

  const removeItem = (key: string) => {
    setCart((prev) => {
      const next = prev.filter((entry) => entry.key !== key);
      if (next.length === 0) setPopupExpanded(false);
      return next;
    });
  };

  const clearCart = () => {
    setCart([]);
    setPopupExpanded(false);
  };

  const handleOrderNow = () => {
    if (cartCount > 0) {
      setDrawerStep('checkout');
      setOrderOpen(true);
    } else {
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openDrawerToStep = (step: 'bag' | 'checkout') => {
    setDrawerStep(step);
    setOrderOpen(true);
  };

  const renderMenuAction = (item: MenuItem, compact = false) => {
    const defaultOptLabel = item.options?.[0]?.label || 'default';
    const quickKey = `${item.id}::${defaultOptLabel}::`;
    const matchingEntries = cart.filter((entry) => entry.item.id === item.id);
    const itemQty = matchingEntries.reduce((sum, entry) => sum + entry.quantity, 0);
    const targetEntry =
      matchingEntries.find((entry) => entry.key === quickKey) ?? matchingEntries[0];

    if (itemQty > 0 && targetEntry) {
      return (
        <div
          className={`inline-flex items-center rounded-full border border-[#E2A43B] bg-[#E2A43B] text-[#0E0D0B] group-hover:bg-[#0E0D0B] group-hover:text-[#E2A43B] group-hover:border-[#0E0D0B] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
            compact ? 'p-1 min-h-[38px]' : 'p-1 min-h-[40px]'
          }`}
        >
          <button
            type="button"
            onClick={() => updateQty(targetEntry.key, -1)}
            aria-label={`Decrease ${item.name} quantity`}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#0E0D0B]/10 group-hover:hover:bg-[#E2A43B]/15 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span
            aria-live="polite"
            className="min-w-[26px] text-center font-mono text-[13px] font-semibold tabular-nums"
          >
            {itemQty}
          </span>
          <button
            type="button"
            onClick={() => {
              if (targetEntry.key === quickKey) {
                quickAdd(item);
              } else {
                updateQty(targetEntry.key, 1);
                setPopupExpanded(true);
                setPopKey((k) => k + 1);
              }
            }}
            aria-label={`Increase ${item.name} quantity`}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#0E0D0B]/10 group-hover:hover:bg-[#E2A43B]/15 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => quickAdd(item)}
        aria-label={`Add ${item.name} to order`}
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-[0.04em] text-[#FFFCEC] bg-transparent border border-[#FFFCEC]/28 group-hover:bg-[#0E0D0B] group-hover:text-[#E2A43B] group-hover:border-[#0E0D0B] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 whitespace-nowrap shrink-0 ${
          compact ? 'text-[12px] px-4 py-2 min-h-[38px]' : 'text-[13px] px-5 py-2.5 min-h-[40px]'
        }`}
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add</span>
      </button>
    );
  };

  return (
    <div id="top" className="relative min-h-screen bg-[#0D0D0D] text-[#FFFCEC]">
      {/* Subtle analog editorial grain layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 editorial-grain opacity-[0.035]"
      />

      {/* Top Navigation Bar */}
      <Navbar />

      {/* Fixed Left Glassmorphism Vertical Sidebar */}
      <GlassSidebar />

      <main className="relative z-10">
        {/* SECTION 1 (OBSIDIAN #0E0D0B): Cinematic Hero & About Us Story */}
        <section
          id="about"
          data-surface="dark"
          className="relative min-h-[calc(100vh-72px)] flex items-center py-12 sm:py-16 lg:py-20 bg-[#0E0D0B] text-[#FFFCEC] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px] overflow-hidden"
        >
          {/* Warm ambient obsidian & golden illumination */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 58% 55% at 72% 45%, rgba(226, 164, 59, 0.14) 0%, rgba(74, 20, 20, 0.18) 42%, rgba(14, 13, 11, 0) 75%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#121010]"
          />

          <div className="relative z-10 max-w-[1360px] mx-auto w-full px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left / Main Editorial Block */}
              <div className="lg:col-span-7 flex flex-col justify-between py-2">
                <div>
                  <p className="inline-flex items-center rounded-full bg-[#E2A43B]/12 border border-[#E2A43B]/45 text-[#E2A43B] text-[11px] font-semibold tracking-[0.16em] uppercase px-4 py-1.5">
                    100% HALAL · BROOKLYN, NY
                  </p>

                  <h1 className="mt-5 font-serif text-[38px] sm:text-[50px] lg:text-[56px] xl:text-[62px] font-semibold leading-[1.05] tracking-[-0.025em] text-[#FFFCEC]">
                    Crafted Over Stone. Served in Our Brooklyn Backyard.
                  </h1>

                  <p className="mt-5 text-[15px] sm:text-[16px] leading-[1.74] text-[#d9cfc6] max-w-[56ch]">
                    Welcome to Backyard Pizza Cafe on Avenue Z — where New York neighborhood
                    tradition meets Anatolian warmth. Every day our 100% Halal kitchen stretches
                    hand-tossed 18-inch stone-deck pizzas, carves sizzling Iskender Kebab and
                    homemade doner fresh from the spit, and welcomes families into our Sheepshead
                    Bay dining room and cozy backyard patio.
                  </p>

                  {/* Rounded Pill Action Buttons */}
                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <a
                      href="#signature-pies"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E2A43B] hover:bg-[#EBB454] active:scale-[0.98] text-[#0E0D0B] font-semibold text-[13px] tracking-[0.06em] uppercase px-7 py-3.5 min-h-[46px] shadow-[0_12px_32px_rgba(226,164,59,0.28)] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2A43B]"
                    >
                      <span>Explore Signatures ↓</span>
                    </a>

                    <a
                      href="#menu"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#151413]/75 backdrop-blur-md border border-[#FFFCEC]/22 hover:border-[#E2A43B] hover:text-[#EBB454] text-[#FFFCEC] font-medium text-[13px] tracking-[0.06em] uppercase px-7 py-3.5 min-h-[46px] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2A43B]"
                    >
                      <span>Full Menu</span>
                    </a>
                  </div>
                </div>

                {/* 3 Clean Horizontal Stat / Feature Highlights */}
                <div className="mt-10 pt-7 border-t border-[#FFFCEC]/12 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="font-serif text-[18px] font-semibold text-[#EBB454]">
                      100% Halal Certified Kitchen
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      Prepared fresh daily with certified halal meats, house sauces &amp; whole-milk mozzarella.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[18px] font-semibold text-[#FFFCEC]">
                      Stone-Deck &amp; Turkish Grill
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      Blistered 18&quot; NY crusts paired with carved doner, Iskender &amp; Turkish pide.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[18px] font-semibold text-[#FFFCEC]">
                      Family Backyard Seating
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      Relaxed Sheepshead Bay patio dining with a dedicated kids&apos; play area.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Visual Frame — Dark Editorial Showcase Card */}
              <div className="lg:col-span-5 flex">
                <div className="group relative w-full min-h-[420px] lg:min-h-[540px] rounded-2xl border border-[#E2A43B]/28 bg-[#141312] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.68)] flex flex-col justify-between p-6">
                  <img
                    src="/src/assets/real/margherita.jpg"
                    alt="Hand-tossed 18-inch Margherita pizza blistered golden over our stone deck at Backyard Pizza Cafe"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />

                  {/* Measured dark editorial contrast scrim & warm rim glow */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0E0D0B] via-[#0E0D0B]/48 to-[#0E0D0B]/35"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, rgba(226, 164, 59, 0.22) 0%, rgba(14, 13, 11, 0) 65%)',
                    }}
                  />

                  {/* Backyard Pizza Cafe Crest / Emblem Badge */}
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-3 rounded-2xl bg-[#0E0D0B]/78 backdrop-blur-md border border-[#E2A43B]/40 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
                      <span className="w-10 h-10 rounded-full bg-[#E2A43B]/15 border border-[#E2A43B]/55 flex items-center justify-center shrink-0">
                        <svg
                          viewBox="0 0 32 32"
                          className="w-5 h-5 text-[#E2A43B]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle cx="16" cy="16" r="12.5" stroke="currentColor" strokeWidth="1.5" />
                          <path
                            d="M16 16L25 8.5A11.8 11.8 0 0 0 16 4.2V16Z"
                            fill="currentColor"
                            fillOpacity="0.28"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                          <circle cx="11.5" cy="14" r="1.4" fill="currentColor" />
                          <circle cx="13" cy="21" r="1.5" fill="currentColor" />
                          <circle cx="20.5" cy="19.5" r="1.4" fill="currentColor" />
                        </svg>
                      </span>
                      <div>
                        <p className="font-serif text-[14px] font-semibold tracking-tight text-[#FFFCEC] leading-tight">
                          {RESTAURANT_INFO.name}
                        </p>
                        <p className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#E2A43B] mt-0.5">
                          2113 Avenue Z · Brooklyn
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Caption & Scroll to Spin 3D Pies Cue */}
                  <div className="relative z-10 mt-auto pt-24 flex flex-col gap-4">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E2A43B]">
                        Stone-Fired House Favorites
                      </p>
                      <p className="mt-1.5 font-serif text-[22px] sm:text-[24px] font-semibold leading-snug text-[#FFFCEC]">
                        18&quot; Blistered Crusts &amp; Anatolian Grill
                      </p>
                    </div>

                    <a
                      href="#signature-pies"
                      className="self-start inline-flex items-center gap-2 rounded-full bg-[#0E0D0B]/80 backdrop-blur-md border border-[#E2A43B]/45 hover:border-[#E2A43B] hover:bg-[#E2A43B] text-[#FFFCEC] hover:text-[#0E0D0B] text-[12px] font-semibold tracking-[0.06em] uppercase px-4 py-2 transition-all duration-200 whitespace-nowrap"
                    >
                      <span>Scroll to Spin 3D Pies</span>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 (#121010): Full-Width Signature Pies 3D Showcase */}
        <section
          id="signature-pies"
          data-surface="dark"
          className="relative w-full bg-[#121010] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px]"
        >
          <iframe
            src="/signature-pies.html"
            title="Signature Pies"
            className="block w-full h-screen border-0 bg-[#121010]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#1a1413]"
          />
        </section>

        {/* SECTION 2 (DARK #1a1413): Signature Dishes Trio — Pizza & Turkish Classics */}
        <section
          id="signatures"
          data-surface="dark"
          className="relative py-20 lg:py-24 bg-[#1a1413] text-[#d9cfc6] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(74, 20, 20, 0.25) 0%, rgba(26, 20, 19, 0) 72%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0D0D0D]"
          />

          <div className="relative z-10 max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-[13px] font-semibold text-[#e8b04a]">01. Signature Selections</p>
                <h2 className="mt-2 font-serif text-[34px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#f6efe6]">
                  Stone-Fired Pizza &amp; Turkish Classics
                </h2>
              </div>
              <p className="text-[15px] leading-relaxed text-[#b9aea4] max-w-[42ch]">
                House favorites uniting our 18-inch brick-deck pies with carved-to-order Iskender
                Kebab and Homemade Gyro (Doner).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
              {SIGNATURE_ITEMS.map((dish) => (
                <article
                  key={dish.id}
                  className="group flex flex-col bg-[rgba(36,28,26,0.85)] border border-[#3a302c] hover:border-[#e8b04a]/60 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDish(dish)}
                    className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#e8b04a]"
                    aria-label={`Inspect ${dish.name}`}
                  >
                    <DishImage
                      src={dish.image || ''}
                      alt={dish.name}
                      title={dish.name}
                      aspectClass="aspect-[4/3]"
                    />
                  </button>

                  <div className="p-6 flex flex-col flex-1">
                    <p className="text-[12px] text-[#b9aea4]">
                      {dish.category}
                      {dish.note ? ` · ${dish.note}` : ''}
                    </p>

                    <div className="mt-2 flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-[22px] font-semibold text-[#f6efe6] leading-snug">
                        <button
                          type="button"
                          onClick={() => setSelectedDish(dish)}
                          className="text-left hover:text-[#e8b04a] transition-colors"
                        >
                          {dish.name}
                        </button>
                      </h3>
                      <span className="font-mono text-[15px] font-medium tabular-nums text-[#e8b04a] shrink-0">
                        ${dish.price.toFixed(2)}
                      </span>
                    </div>

                    <p className="mt-3 text-[14px] leading-relaxed text-[#d9cfc6] flex-1">
                      {dish.description}
                    </p>

                    <div className="mt-6 pt-4 border-t border-[#3a302c] flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setSelectedDish(dish)}
                        className="text-[13px] font-medium text-[#b9aea4] hover:text-[#e8b04a] transition-colors py-1.5 whitespace-nowrap"
                      >
                        Customize
                      </button>
                      <button
                        type="button"
                        onClick={() => quickAdd(dish)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#f6efe6] bg-transparent hover:text-[#1a1208] hover:bg-[#e8b04a] border border-[#4a3f3a] hover:border-[#e8b04a] px-4 py-2 transition-colors duration-150 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Order</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3 (BLACK #0D0D0D): Editorial NY Bistro Typography Menu */}
        <section
          id="menu"
          data-surface="dark"
          className="relative py-20 lg:py-24 bg-[#0D0D0D] text-[#FFFCEC] scroll-mt-[72px] md:px-[176px] lg:px-[192px]"
        >
          <div className="max-w-[1080px] mx-auto px-6 sm:px-8 lg:px-10">
            {/* Editorial Section Header + Pill Search */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-[13px] font-semibold tracking-[0.04em] text-[#E2A43B]">
                  02. Complete 100% Halal Menu
                </p>
                <h2 className="mt-2 font-serif text-[36px] sm:text-[46px] font-semibold leading-[1.06] tracking-[-0.025em] text-[#FFFCEC]">
                  Pizzas, Turkish Kebabs &amp; Oven Specials
                </h2>
              </div>

              {/* Pill-Shaped Search Input */}
              <div className="relative w-full lg:w-[340px]">
                <Search
                  className="w-4 h-4 text-[#FFFCEC]/55 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pizza, iskender, gyro, pide..."
                  aria-label="Search menu items"
                  className="w-full rounded-full bg-[#141312] border border-[#FFFCEC]/20 pl-11 pr-10 py-3 text-[14px] text-[#FFFCEC] placeholder:text-[#FFFCEC]/45 focus:outline-none focus:border-[#E2A43B] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#FFFCEC]/70 hover:text-[#0E0D0B] hover:bg-[#E2A43B] transition-colors duration-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Editorial Chef's Picks (Centered 2x2 Grid, 16px Rounded Cards, Untruncated Text & Golden Sweep) */}
            <div className="mt-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#FFFCEC]/15">
                <div>
                  <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#E2A43B]">
                    Chef&apos;s Picks · Turkish Kitchen &amp; Stone-Deck Pies
                  </p>
                  <p className="mt-1.5 text-[14px] text-[#FFFCEC]/70">
                    Carved-to-order Iskender Kebab and Homemade Gyro (Doner) alongside our signature
                    18-inch pizzas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openDrawerToStep('bag')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#E2A43B] hover:text-[#FFFCEC] transition-colors duration-200 whitespace-nowrap shrink-0"
                >
                  <span>View Order List</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                {SPOTLIGHT_ITEMS.map((item, idx) => {
                  const pickNumber = String(idx + 1).padStart(2, '0');
                  return (
                    <article
                      key={item.id}
                      className="group relative overflow-hidden rounded-2xl bg-[#141312]/70 border border-[#FFFCEC]/12 hover:border-[#E2A43B] p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    >
                      {/* Golden Sweep Fill (16px rounded corners) */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl bg-[#E2A43B] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />

                      <div className="relative z-10 flex items-start gap-5">
                        <span
                          aria-hidden="true"
                          className="font-serif text-[42px] sm:text-[48px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#E2A43B]/35 group-hover:text-[#0E0D0B]/25 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 select-none pt-0.5"
                        >
                          {pickNumber}
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedDish(item)}
                          className="text-left flex-1 min-w-0 focus-visible:outline-2 focus-visible:outline-[#E2A43B]"
                        >
                          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E2A43B] group-hover:text-[#0E0D0B]/75 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.category}
                            {item.note ? ` · ${item.note}` : ''}
                          </p>
                          <h3 className="mt-1.5 font-serif text-[23px] sm:text-[25px] font-bold leading-[1.15] text-[#FFFCEC] group-hover:text-[#0E0D0B] group-hover:translate-x-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.name}
                          </h3>
                          <p className="mt-3 text-[14px] leading-[1.68] text-[#FFFCEC]/75 group-hover:text-[#0E0D0B]/85 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.description}
                          </p>
                        </button>
                      </div>

                      <div className="relative z-10 pt-4 border-t border-[#FFFCEC]/12 group-hover:border-[#0E0D0B]/15 flex items-center justify-between gap-4 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                        <span className="font-mono text-[20px] font-medium tabular-nums text-[#E2A43B] group-hover:text-[#0E0D0B] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                          ${item.price.toFixed(2)}
                        </span>
                        {renderMenuAction(item, true)}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Pill-Shaped Interactive Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Menu categories"
              className="mt-12 pb-6 border-b border-[#FFFCEC]/12 flex items-center gap-2.5 overflow-x-auto"
            >
              {MENU_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={`rounded-full px-5 py-2.5 text-[13px] tracking-[0.02em] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 min-h-[40px] border ${
                      isActive
                        ? 'bg-[#E2A43B] text-[#0E0D0B] border-[#E2A43B] font-semibold shadow-[0_0_20px_rgba(226,164,59,0.22)]'
                        : 'bg-[#141312] text-[#FFFCEC]/80 border-[#FFFCEC]/18 font-medium hover:text-[#FFFCEC] hover:border-[#E2A43B]/65'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Full-Width Editorial Bistro Menu Rows (Aligned on Central Axis, 16px Rounded Hover Bar) */}
            {filteredMenu.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-serif text-2xl text-[#FFFCEC]">
                  No dishes matched &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="mt-2 text-[14px] text-[#FFFCEC]/75">
                  Try searching for Margherita, Iskender, Homemade Gyro, Lahmacun, or Baklava.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                  className="mt-6 rounded-full border border-[#E2A43B] text-[#E2A43B] hover:bg-[#E2A43B] hover:text-[#0E0D0B] px-5 py-2 text-[13px] font-semibold transition-colors duration-300"
                >
                  Reset menu filters
                </button>
              </div>
            ) : (
              <div className="flex flex-col">
                {filteredMenu.map((item) => (
                  <div key={item.id} className="border-b border-[#FFFCEC]/12 py-1.5">
                    <div className="group relative overflow-hidden rounded-2xl">
                      {/* Golden Sweep Highlight Bar (16px rounded corners) */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl bg-[#E2A43B] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />

                      <div className="relative z-10 py-6 sm:py-7 px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-10">
                        {/* Left: Category Tag, Large Bold Editorial Serif Title & Full Ingredient Description */}
                        <button
                          type="button"
                          onClick={() => setSelectedDish(item)}
                          className="text-left flex-1 min-w-0 focus-visible:outline-2 focus-visible:outline-[#E2A43B]"
                        >
                          <p className="text-[11px] font-semibold tracking-[0.15em] uppercase text-[#E2A43B] group-hover:text-[#0E0D0B]/75 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.category}
                            {item.note ? ` · ${item.note}` : ''}
                          </p>
                          <h3 className="mt-1.5 font-serif text-[25px] sm:text-[30px] lg:text-[32px] font-bold leading-[1.15] tracking-[-0.015em] text-[#FFFCEC] group-hover:text-[#0E0D0B] group-hover:translate-x-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.name}
                          </h3>
                          <p className="mt-2.5 text-[14px] sm:text-[15px] leading-[1.65] text-[#FFFCEC]/72 group-hover:text-[#0E0D0B]/85 max-w-[66ch] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            {item.description}
                          </p>
                        </button>

                        {/* Right: Large Tabular Price + Morphing Pill (+ Add / - qty +) */}
                        <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-7 shrink-0">
                          <span className="font-mono text-[22px] sm:text-[24px] font-medium tabular-nums text-[#E2A43B] group-hover:text-[#0E0D0B] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            ${item.price.toFixed(2)}
                          </span>
                          {renderMenuAction(item)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#1a1413]"
          />
        </section>

        {/* SECTION 4 (DARK #1a1413): "Our Backyard" Family Space Section */}
        <section
          id="backyard"
          data-surface="dark"
          className="relative py-20 lg:py-24 bg-[#1a1413] text-[#d9cfc6] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(74, 20, 20, 0.25) 0%, rgba(26, 20, 19, 0) 72%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0D0D0D]"
          />

          <div className="relative z-10 max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-1 order-2 lg:order-1">
                <div>
                  <p className="text-[13px] font-semibold text-[#e8b04a]">03. Our Backyard</p>
                  <h2 className="mt-2 font-serif text-[34px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#f6efe6]">
                    A Cozy Family Backyard Made to Stay Awhile.
                  </h2>
                  <p className="mt-5 text-[15px] leading-[1.72] text-[#d9cfc6] max-w-[54ch]">
                    Behind our Avenue Z dining room sits the heart of our name: a warm, welcoming
                    backyard designed for families and neighbors to gather comfortably. Share fresh
                    18-inch pizzas, sizzling Iskender Kebab, and Turkish tea at relaxed outdoor
                    tables while little ones enjoy their own dedicated play area right in sight.
                  </p>
                </div>

                <div className="mt-10 pt-7 border-t border-[#3a302c] grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#f6efe6]">
                      Family-Friendly Patio
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      Cozy seating for parents, kids, and group dinners in a relaxed neighborhood
                      atmosphere.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#f6efe6]">
                      Bounce House
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      A lively bounce house inside the kids&apos; play zone so children can jump and
                      play freely.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#f6efe6]">
                      Kids&apos; Ball Pit
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9aea4]">
                      A dedicated ball pit area that keeps younger guests happily entertained while
                      you dine.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex order-1 lg:order-2">
                <div className="group relative w-full min-h-[340px] lg:min-h-[480px] border border-[#3a302c] overflow-hidden bg-[#141312] shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
                  <img
                    src={BACKYARD_IMAGE}
                    alt="Backyard Pizza Cafe enclosed backyard patio lounge in Sheepshead Bay, Brooklyn with wooden armchairs, dining tables, and Brooklyn mural"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5 (BLACK #0D0D0D): Our Craft & Brooklyn Heritage */}
        <section
          id="craft"
          data-surface="dark"
          className="relative py-20 lg:py-24 bg-[#0D0D0D] text-[#FFFCEC] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#1a1413]"
          />
          <div className="relative z-10 max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 flex">
                <div className="group relative w-full min-h-[340px] lg:min-h-[480px] border border-[#3a302c] overflow-hidden bg-[#141312] shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
                  <img
                    src={STORY_IMAGE}
                    alt="Backyard Pizza Cafe storefront at 2113 Avenue Z in Brooklyn, NY"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between py-1">
                <div>
                  <p className="text-[13px] font-medium text-[#EBB454]">04. Avenue Z Heritage</p>
                  <h2 className="mt-2 font-serif text-[34px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#FFFCEC]">
                    New York Brick-Oven Craft Meets Anatolian Hospitality.
                  </h2>
                  <p className="mt-5 text-[15px] leading-[1.72] text-[#FFFCEC]/75 max-w-[54ch]">
                    At 2113 Avenue Z, our 100% Halal kitchen runs from morning Turkish breakfast
                    through late Brooklyn nights. Every 18-inch pizza and boat-shaped pide is
                    hand-stretched to order, our beef and lamb doner is stacked in-house each
                    morning, and every meal can close with flaky pistachio baklava or caramelized
                    kazandibi alongside copper-brewed Turkish coffee.
                  </p>
                </div>

                <div className="mt-10 pt-7 border-t border-[#FFFCEC]/12 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="font-serif text-[19px] text-[#FFFCEC]">18&quot; Hand-Tossed</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#FFFCEC]/70">
                      Slow-fermented dough blistered crisp on our stone deck with whole-milk
                      mozzarella.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] text-[#FFFCEC]">Turkish Grill &amp; Oven</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#FFFCEC]/70">
                      Homemade doner, Iskender Kebab, lahmacun, and butter-brushed Anatolian pide.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] text-[#FFFCEC]">Morning to Night</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#FFFCEC]/70">
                      Skillet menemen, charcoal Adana kebabs, Italian pastas, and house desserts.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6 (DARK #1a1413): Contact Form (#contact) */}
        <ContactSection />

        {/* SECTION 7 (DARK #121010 -> #1a1413): Visit, Hours & Editorial Footer */}
        <footer
          id="visit"
          data-surface="dark"
          className="relative bg-[#121010] text-[#d9cfc6] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#1a1413] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(74, 20, 20, 0.25) 0%, rgba(18, 16, 16, 0) 72%)',
            }}
          />

          <div className="relative z-10 max-w-[1360px] mx-auto px-6 lg:px-10 py-16 lg:py-20">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-[#3a302c]">
              <div className="md:col-span-5">
                <p className="font-serif text-[28px] font-semibold text-[#f6efe6]">
                  {RESTAURANT_INFO.name}
                </p>
                <p className="mt-2 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#e8b04a]">
                  100% Halal Kitchen · Family Backyard
                </p>
                <p className="mt-3 text-[15px] text-[#d9cfc6] leading-relaxed max-w-[38ch]">
                  {RESTAURANT_INFO.addressLine1}, {RESTAURANT_INFO.addressLine2}
                </p>
                <p className="mt-1 font-mono text-[14px] tabular-nums text-[#e8b04a]">
                  <a href={RESTAURANT_INFO.phoneHref} className="hover:underline">
                    {RESTAURANT_INFO.phone}
                  </a>
                </p>
              </div>

              <div className="md:col-span-4">
                <p className="text-[12px] text-[#b9aea4] mb-3">Kitchen Hours</p>
                <div className="space-y-2 text-[14px]">
                  {RESTAURANT_INFO.hoursDetail.map((row) => (
                    <div key={row.days} className="flex justify-between gap-4">
                      <span className="text-[#d9cfc6]">{row.days}</span>
                      <span className="font-mono text-[13px] tabular-nums text-[#f6efe6]">
                        {row.hours}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-3 flex flex-col justify-between">
                <div>
                  <p className="text-[12px] text-[#b9aea4] mb-3">Order Online</p>
                  <div className="flex flex-col items-start gap-3">
                    <button
                      type="button"
                      onClick={handleOrderNow}
                      className="inline-flex items-center gap-2 rounded-full bg-[#e8b04a] hover:bg-[#f0be62] text-[#1a1208] font-semibold text-[12px] tracking-[0.1em] uppercase px-6 py-2.5 transition-colors whitespace-nowrap"
                    >
                      <span>Order Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={RESTAURANT_INFO.phoneHref}
                      className="inline-flex items-center gap-2 text-[14px] font-medium text-[#f6efe6] hover:text-[#e8b04a] transition-colors font-mono tabular-nums"
                    >
                      <span>Call {RESTAURANT_INFO.phone}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#e8b04a]" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-[#b9aea4]">
              <p>
                &copy; {new Date().getFullYear()} {RESTAURANT_INFO.name}. All rights reserved.
              </p>
              <p>
                {RESTAURANT_INFO.addressLine1} · {RESTAURANT_INFO.neighborhood}
              </p>
            </div>
          </div>
        </footer>
      </main>

      {/* Dynamic Bottom-Right ORDER NOW Pop-up (hidden by default until a product is selected) */}
      <OrderPopup
        items={cart}
        popKey={popKey}
        expanded={popupExpanded}
        drawerOpen={orderOpen}
        onExpand={() => setPopupExpanded(true)}
        onMinimize={() => setPopupExpanded(false)}
        onUpdateQty={updateQty}
        onEditOrder={() => openDrawerToStep('bag')}
        onCompleteOrder={() => openDrawerToStep('checkout')}
      />

      {/* Dish Customization Modal */}
      <DishModal
        item={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAddToCart={addToCart}
      />

      {/* Slide-Over Order List Drawer */}
      <OrderDrawer
        open={orderOpen}
        initialStep={drawerStep}
        items={cart}
        onClose={() => setOrderOpen(false)}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
      />
    </div>
  );
}
