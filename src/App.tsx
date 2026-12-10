import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, Plus, Search, X } from 'lucide-react';
import {
  HERO_IMAGE,
  MENU_CATEGORIES,
  MENU_ITEMS,
  RESTAURANT_INFO,
  SIGNATURE_ITEMS,
  STORY_IMAGE,
  type CartItem,
  type MenuCategory,
  type MenuItem,
} from './data/menu';
import { DishImage } from './components/DishImage';
import { DishModal } from './components/DishModal';
import { Navbar } from './components/Navbar';
import { OrderDrawer } from './components/OrderDrawer';

const STORAGE_KEY = 'backyard-pizza-cafe-bag-v1';

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [activeCategory, setActiveCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [preferredFulfillment, setPreferredFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage write errors
    }
  }, [cart]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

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
    setToastMessage(`Added ${payload.item.name} to your order`);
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
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + delta } : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const removeItem = (key: string) => {
    setCart((prev) => prev.filter((entry) => entry.key !== key));
  };

  const clearCart = () => setCart([]);

  const openOrderWithMode = (mode: 'pickup' | 'delivery') => {
    setPreferredFulfillment(mode);
    setOrderOpen(true);
  };

  const heroFeaturedPie = MENU_ITEMS.find((i) => i.id === 'pepperoni-pizza') ?? MENU_ITEMS[0];

  return (
    <div id="top" className="relative min-h-screen bg-[#FFFCEC] text-[#0D0D0D]">
      {/* Subtle analog editorial grain layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 editorial-grain opacity-[0.03]"
      />

      {/* Top Navigation Bar */}
      <Navbar cartCount={cartCount} onOpenOrder={() => setOrderOpen(true)} />

      <main className="relative z-10">
        {/* SECTION 1: 16:9 Editorial Split Hero */}
        <section className="relative bg-[#FFFCEC] border-b border-[#0D0D0D]/12">
          {/* Subtle warm studio ambient light behind hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-[55%] h-[520px] opacity-20"
            style={{
              background:
                'radial-gradient(ellipse at 65% 30%, rgba(217,155,56,0.24), transparent 68%)',
            }}
          />

          <div className="max-w-[1360px] mx-auto px-6 lg:px-10 pt-10 pb-12 lg:pt-14 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Editorial Copy Column */}
              <div className="lg:col-span-5 flex flex-col justify-between py-2">
                <div>
                  <p className="text-[13px] text-[#9A600D] tracking-[0.04em] font-semibold">
                    {RESTAURANT_INFO.addressLine1} · {RESTAURANT_INFO.neighborhood}
                  </p>

                  <h1 className="mt-5 font-serif text-[46px] sm:text-[58px] lg:text-[68px] font-semibold leading-[1.02] tracking-[-0.025em] text-[#0D0D0D]">
                    Stone-Fired Pies{' '}
                    <span className="block">
                      &amp; Turkish{' '}
                      <em className="font-serif italic font-medium text-[#9A600D]">
                        Oven Craft.
                      </em>
                    </span>
                  </h1>

                  <p className="mt-6 text-[16px] leading-[1.68] text-[#574E45] max-w-[44ch]">
                    Hand-tossed 18-inch New York pizzas, golden Anatolian pide, and homemade doner
                    kebab carved fresh to order — served daily from our Avenue Z kitchen.
                  </p>

                  <div className="mt-9 flex flex-wrap items-center gap-5">
                    <a
                      href="#menu"
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#0D0D0D] hover:bg-[#9A600D] text-[#FFFCEC] font-semibold text-[13px] tracking-[0.05em] px-7 py-3.5 min-h-[46px] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A600D]"
                    >
                      <span>Explore the Menu</span>
                      <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
                    </a>

                    <a
                      href={RESTAURANT_INFO.phoneHref}
                      className="inline-flex items-center gap-2 text-[14px] font-medium text-[#0D0D0D] hover:text-[#9A600D] py-2.5 transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums"
                    >
                      <span>{RESTAURANT_INFO.phone}</span>
                    </a>
                  </div>
                </div>

                {/* Quiet editorial footnote anchored to bottom of hero text column */}
                <div className="mt-10 pt-6 border-t border-[#0D0D0D]/12 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#574E45]">
                  <span>Open Daily · 10:30 AM – 11:00 PM</span>
                  <button
                    type="button"
                    onClick={() => openOrderWithMode('delivery')}
                    className="inline-flex items-center gap-1.5 text-[#9A600D] hover:text-[#0D0D0D] font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Free Local Delivery $35+</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Studio-Lit 16:9 Hero Photograph */}
              <div className="lg:col-span-7 flex">
                <div className="group relative w-full min-h-[340px] sm:min-h-[420px] lg:min-h-[500px] border-2 border-[#FFFCEC] ring-1 ring-[#0D0D0D]/12 bg-[#141312] overflow-hidden">
                  <img
                    src={HERO_IMAGE}
                    alt="Stone-fired Backyard Pizza Cafe artisan pizza with blistered leopard-spotted crust, melted fresh mozzarella, crisp curled pepperoni, and fresh basil on dark volcanic slate"
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="sync"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />

                  {/* Measured contrast scrim for bottom caption */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0D0D0D]/90 via-[#0D0D0D]/40 to-transparent"
                  />

                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-[12px] text-[#EBB454] tracking-[0.04em]">
                        Fresh From the Stone Deck · 18-Inch Pie
                      </p>
                      <p className="mt-0.5 font-serif text-[20px] sm:text-[22px] text-[#FFFCEC]">
                        Pepperoni &amp; Fresh Basil Margherita
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => quickAdd(heroFeaturedPie)}
                      className="inline-flex items-center gap-2 bg-[#0D0D0D]/85 hover:bg-[#D99B38] text-[#FFFCEC] hover:text-[#0D0D0D] border border-[#FFFCEC]/45 hover:border-[#D99B38] px-4 py-2.5 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 backdrop-blur-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Pie</span>
                      <span className="font-mono tabular-nums text-[12px] opacity-85">
                        ${heroFeaturedPie.price.toFixed(2)}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Architectural Strip Below Hero Split */}
            <div className="mt-10 lg:mt-12 pt-7 border-t border-[#0D0D0D]/12 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div>
                <p className="text-[12px] text-[#786D62]">Location</p>
                <p className="mt-1 text-[14px] font-medium text-[#0D0D0D]">
                  2113 Avenue Z, Brooklyn NY
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#786D62]">Kitchen Hours</p>
                <p className="mt-1 text-[14px] font-medium text-[#0D0D0D] tabular-nums">
                  Mon – Sun, 10:30 AM – 11:00 PM
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#786D62]">House Specialties</p>
                <p className="mt-1 text-[14px] font-medium text-[#0D0D0D]">
                  18&quot; Pies · Pide · Homemade Doner
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#786D62]">Order Direct</p>
                <p className="mt-1 text-[14px] font-medium text-[#0D0D0D]">
                  Pickup in 20m · Brooklyn Delivery
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Signature Dishes Trio */}
        <section
          id="signatures"
          className="py-20 lg:py-24 bg-[#FFFCEC] text-[#0D0D0D] border-b border-[#FFFCEC]"
        >
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-[13px] font-semibold text-[#9A600D]">01. Signature Selections</p>
                <h2 className="mt-2 font-serif text-[34px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#0D0D0D]">
                  Icons of the Avenue Z Oven
                </h2>
              </div>
              <p className="text-[15px] leading-relaxed text-[#574E45] max-w-[40ch]">
                Three house signatures uniting Brooklyn brick-deck pizza craft with slow-roasted
                Turkish culinary tradition.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
              {SIGNATURE_ITEMS.map((dish) => (
                <article
                  key={dish.id}
                  className="group flex flex-col bg-[#FFFCEC] border-2 border-[#FFFCEC] ring-1 ring-[#0D0D0D]/12 hover:ring-[#9A600D]/50 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDish(dish)}
                    className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#9A600D]"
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
                    <p className="text-[12px] text-[#6B6157]">
                      {dish.category}
                      {dish.note ? ` · ${dish.note}` : ''}
                    </p>

                    <div className="mt-2 flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-[22px] font-semibold text-[#0D0D0D] leading-snug">
                        <button
                          type="button"
                          onClick={() => setSelectedDish(dish)}
                          className="text-left hover:text-[#9A600D] transition-colors"
                        >
                          {dish.name}
                        </button>
                      </h3>
                      <span className="font-mono text-[15px] font-medium tabular-nums text-[#9A600D] shrink-0">
                        ${dish.price.toFixed(2)}
                      </span>
                    </div>

                    <p className="mt-3 text-[14px] leading-relaxed text-[#574E45] flex-1">
                      {dish.description}
                    </p>

                    <div className="mt-6 pt-4 border-t border-[#0D0D0D]/12 flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setSelectedDish(dish)}
                        className="text-[13px] font-medium text-[#574E45] hover:text-[#0D0D0D] transition-colors py-1.5 whitespace-nowrap"
                      >
                        Customize
                      </button>
                      <button
                        type="button"
                        onClick={() => quickAdd(dish)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D0D0D] hover:text-[#FFFCEC] hover:bg-[#0D0D0D] border border-[#0D0D0D]/30 hover:border-[#0D0D0D] px-4 py-2 transition-colors duration-150 whitespace-nowrap shrink-0"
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

        {/* SECTION 3: Complete Editorial Menu Ledger on Sleek Black #0D0D0D */}
        <section
          id="menu"
          className="py-20 lg:py-24 bg-[#0D0D0D] text-[#FFFCEC] border-y-2 border-[#FFFCEC]"
        >
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-[13px] font-medium text-[#EBB454]">02. Complete Menu</p>
                <h2 className="mt-2 font-serif text-[34px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#FFFCEC]">
                  Pizza, Pide, Kebabs &amp; Cafe Fare
                </h2>
              </div>

              {/* Clean Search Input */}
              <div className="relative w-full lg:w-[320px]">
                <Search
                  className="w-4 h-4 text-[#FFFCEC]/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pizza, pide, gyro, pasta..."
                  aria-label="Search menu items"
                  className="w-full bg-[#141312] border border-[#FFFCEC]/30 pl-10 pr-9 py-2.5 text-[14px] text-[#FFFCEC] placeholder:text-[#FFFCEC]/45 focus:outline-none focus:border-[#FFFCEC] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#FFFCEC]/70 hover:text-[#FFFCEC]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Category Filter Bar */}
            <div
              role="tablist"
              aria-label="Menu categories"
              className="mt-8 pb-6 border-b border-[#FFFCEC]/20 flex items-center gap-2 overflow-x-auto"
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
                    className={`px-4 py-2 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] border ${
                      isActive
                        ? 'bg-[#FFFCEC] text-[#0D0D0D] border-[#FFFCEC]'
                        : 'bg-[#0D0D0D] text-[#FFFCEC]/80 border-[#FFFCEC]/25 hover:text-[#FFFCEC] hover:border-[#FFFCEC]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Menu Ledger Grid */}
            {filteredMenu.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-serif text-2xl text-[#FFFCEC]">
                  No dishes matched &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="mt-2 text-[14px] text-[#FFFCEC]/75">
                  Try searching for Margherita, Lahmacun, Iskender, Menemen, or Baklava.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                  className="mt-6 text-[13px] font-medium text-[#EBB454] hover:underline"
                >
                  Reset menu filters
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-x-14">
                {filteredMenu.map((item) => (
                  <div
                    key={item.id}
                    className="group py-6 border-b border-[#FFFCEC]/15 flex items-start justify-between gap-5"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDish(item)}
                      className="text-left flex-1 min-w-0 focus-visible:outline-2 focus-visible:outline-[#FFFCEC]"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <h3 className="font-serif text-[20px] font-medium text-[#FFFCEC] group-hover:text-[#EBB454] transition-colors">
                          {item.name}
                        </h3>
                        <span className="text-[12px] text-[#FFFCEC]/55">
                          {item.category}
                          {item.note ? ` · ${item.note}` : ''}
                        </span>
                      </div>
                      <p className="mt-2 text-[14px] leading-relaxed text-[#FFFCEC]/75 max-w-[54ch]">
                        {item.description}
                      </p>
                    </button>

                    <div className="flex flex-col items-end gap-2.5 shrink-0 pt-0.5">
                      <span className="font-mono text-[15px] font-medium tabular-nums text-[#EBB454]">
                        ${item.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => quickAdd(item)}
                        aria-label={`Add ${item.name} to order`}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#FFFCEC] hover:text-[#0D0D0D] bg-[#0D0D0D] hover:bg-[#FFFCEC] border border-[#FFFCEC]/35 hover:border-[#FFFCEC] px-3.5 py-2 min-h-[36px] transition-colors duration-150 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 4: Our Craft & Brooklyn Heritage on Warm Cream #FFFCEC */}
        <section
          id="craft"
          className="py-20 lg:py-24 bg-[#FFFCEC] text-[#0D0D0D] border-b border-[#0D0D0D]/12"
        >
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 flex">
                <div className="group relative w-full min-h-[340px] lg:min-h-[480px] border-2 border-[#FFFCEC] ring-1 ring-[#0D0D0D]/12 overflow-hidden bg-[#141312]">
                  <img
                    src={STORY_IMAGE}
                    alt="Pistachio baklava, creamy hummus with crispy falafel, warm stone-baked flatbread, and traditional Turkish coffee in a hammered copper cezve"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between py-1">
                <div>
                  <p className="text-[13px] font-semibold text-[#9A600D]">03. Avenue Z Heritage</p>
                  <h2 className="mt-2 font-serif text-[34px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#0D0D0D]">
                    New York Brick-Oven Craft Meets Anatolian Hospitality.
                  </h2>
                  <p className="mt-5 text-[15px] leading-[1.72] text-[#574E45] max-w-[54ch]">
                    At 2113 Avenue Z, our kitchen runs from morning Turkish breakfast through late
                    Brooklyn nights. Every 18-inch pizza and boat-shaped pide is hand-stretched to
                    order, our beef and lamb doner is stacked in-house each morning, and every meal
                    can close with flaky pistachio baklava or caramelized kazandibi alongside copper-brewed
                    Turkish coffee.
                  </p>
                </div>

                <div className="mt-10 pt-7 border-t border-[#0D0D0D]/12 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#0D0D0D]">
                      18&quot; Hand-Tossed
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#574E45]">
                      Slow-fermented dough blistered crisp on our stone deck with whole-milk
                      mozzarella.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#0D0D0D]">
                      Turkish Stone Oven
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#574E45]">
                      Paper-thin lahmacun and butter-brushed kashkaval, sucuk, and kusbasili pide.
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-[19px] font-semibold text-[#0D0D0D]">
                      Morning to Night
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#574E45]">
                      Skillet menemen, charcoal Adana kebabs, Italian pastas, and house desserts.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: Visit, Hours & Editorial Footer */}
        <footer id="visit" className="bg-[#FFFCEC] text-[#0D0D0D]">
          <div className="max-w-[1360px] mx-auto px-6 lg:px-10 py-16 lg:py-20">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-[#0D0D0D]/12">
              <div className="md:col-span-5">
                <p className="font-serif text-[28px] font-semibold text-[#0D0D0D]">
                  {RESTAURANT_INFO.name}
                </p>
                <p className="mt-3 text-[15px] text-[#574E45] leading-relaxed max-w-[38ch]">
                  {RESTAURANT_INFO.addressLine1}, {RESTAURANT_INFO.addressLine2}
                </p>
                <p className="mt-1 font-mono text-[14px] tabular-nums text-[#9A600D]">
                  <a href={RESTAURANT_INFO.phoneHref} className="hover:underline">
                    {RESTAURANT_INFO.phone}
                  </a>
                </p>
              </div>

              <div className="md:col-span-4">
                <p className="text-[12px] text-[#786D62] mb-3">Kitchen Hours</p>
                <div className="space-y-2 text-[14px]">
                  {RESTAURANT_INFO.hoursDetail.map((row) => (
                    <div key={row.days} className="flex justify-between gap-4">
                      <span className="text-[#574E45]">{row.days}</span>
                      <span className="font-mono text-[13px] tabular-nums text-[#0D0D0D]">
                        {row.hours}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-3 flex flex-col justify-between">
                <div>
                  <p className="text-[12px] text-[#786D62] mb-3">Direct Ordering</p>
                  <div className="flex flex-col items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => openOrderWithMode('pickup')}
                      className="inline-flex items-center gap-2 text-[14px] font-medium text-[#0D0D0D] hover:text-[#9A600D] transition-colors"
                    >
                      <span>Order for Pickup</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openOrderWithMode('delivery')}
                      className="inline-flex items-center gap-2 text-[14px] font-medium text-[#0D0D0D] hover:text-[#9A600D] transition-colors"
                    >
                      <span>Order Local Delivery</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-[#786D62]">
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

      {/* Non-blocking Quick-Add Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-4 bg-[#0D0D0D] border border-[#FFFCEC]/40 px-5 py-3.5 shadow-2xl"
        >
          <span className="text-[13px] text-[#FFFCEC]">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setOrderOpen(true);
            }}
            className="text-[12px] font-semibold text-[#EBB454] hover:text-[#FFFCEC] uppercase tracking-[0.06em] whitespace-nowrap"
          >
            View Bag
          </button>
        </div>
      )}

      {/* Dish Customization Modal */}
      <DishModal
        item={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAddToCart={addToCart}
      />

      {/* Slide-Over Order Bag & Checkout Drawer */}
      <OrderDrawer
        open={orderOpen}
        items={cart}
        onClose={() => setOrderOpen(false)}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
        initialFulfillment={preferredFulfillment}
      />
    </div>
  );
}
