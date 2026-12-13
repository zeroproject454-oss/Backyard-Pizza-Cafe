import { RESTAURANT_INFO } from '../data/menu';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 header-glass border-b border-[#FFFCEC]/12">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-[68px] md:h-[72px] flex items-center justify-between gap-6">
        {/* Editorial brand wordmark */}
        <a
          href="#about"
          className="font-serif text-[21px] sm:text-[23px] font-semibold tracking-[-0.015em] text-[#FFFCEC] hover:text-[#EBB454] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D99B38]"
        >
          {RESTAURANT_INFO.name}
        </a>

        {/* Top-right address, real operating hours & glowing OPEN NOW badge */}
        <div className="flex items-center gap-3.5 shrink-0">
          <p className="hidden md:flex items-center gap-2.5 text-[12px] text-[#d9cfc6]/85 tracking-[0.02em] whitespace-nowrap">
            <span>
              {RESTAURANT_INFO.addressLine1}, {RESTAURANT_INFO.addressLine2}
            </span>
            <span aria-hidden="true" className="text-[#FFFCEC]/35">
              ·
            </span>
            <span className="font-mono text-[11.5px] tabular-nums text-[#FFFCEC]/85">
              {RESTAURANT_INFO.hoursShort}
            </span>
          </p>

          <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 px-3 py-1 text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] uppercase whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.28)]">
            OPEN NOW
          </span>
        </div>
      </div>
    </header>
  );
}
