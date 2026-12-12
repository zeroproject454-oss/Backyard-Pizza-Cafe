import { RESTAURANT_INFO } from '../data/menu';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-[#0D0D0D]/55 md:bg-[#0D0D0D]/92 backdrop-blur-[14px] md:backdrop-blur-md border-b border-[#FFFCEC]/12 md:border-[#FFFCEC]/10">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-[68px] md:h-[72px] flex items-center justify-between gap-8">
        {/* Editorial brand wordmark */}
        <a
          href="#top"
          className="font-serif text-[21px] sm:text-[23px] font-semibold tracking-[-0.015em] text-[#FFFCEC] hover:text-[#EBB454] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D99B38]"
        >
          {RESTAURANT_INFO.name}
        </a>

        {/* Desktop-only subtle address & hours note */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <span className="text-[12px] text-[#FFFCEC]/55 tracking-[0.04em]">
            {RESTAURANT_INFO.addressLine1} · {RESTAURANT_INFO.hoursShort}
          </span>
        </div>
      </div>
    </header>
  );
}
