import { useState } from 'react';
import { Menu as MenuIcon, X } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/menu';

interface NavbarProps {
  cartCount: number;
  onOpenOrder: () => void;
}

const NAV_LINKS = [
  { label: 'Signatures', href: '#signatures' },
  { label: 'Menu', href: '#menu' },
  { label: 'Our Craft', href: '#craft' },
  { label: 'Visit', href: '#visit' },
];

export function Navbar({ cartCount, onOpenOrder }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FFFCEC]/92 backdrop-blur-md border-b border-[#0D0D0D]/12">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-element editorial brand wordmark */}
        <a
          href="#top"
          className="font-serif text-[21px] sm:text-[23px] font-semibold tracking-[-0.015em] text-[#0D0D0D] hover:text-[#9A600D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A600D]"
        >
          {RESTAURANT_INFO.name}
        </a>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-9 text-[14px] font-medium text-[#574E45]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 text-[#574E45] hover:text-[#0D0D0D] transition-colors duration-150 whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[1px] after:bg-[#9A600D] after:scale-x-0 after:origin-left hover:after:scale-x-100 after:transition-transform after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A600D]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action — pill-shaped ORDER NOW button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenOrder}
            className="inline-flex items-center justify-center rounded-full bg-[#D99B38] hover:bg-[#EBB454] active:scale-[0.98] text-[#0D0D0D] font-semibold text-[12px] tracking-[0.11em] uppercase px-6 py-2.5 min-h-[40px] transition-all duration-150 whitespace-nowrap shrink-0 shadow-[0_2px_14px_rgba(13,13,13,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
          >
            <span>ORDER NOW</span>
            {cartCount > 0 && (
              <span className="ml-2 pl-2 border-l border-[#0D0D0D]/25 font-mono tabular-nums text-[12px]">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#0D0D0D] hover:text-[#9A600D] transition-colors focus-visible:outline-2 focus-visible:outline-[#9A600D]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#0D0D0D]/10 bg-[#FFFCEC] px-6 py-5">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-[15px] font-medium text-[#0D0D0D] hover:text-[#9A600D] transition-colors border-b border-[#0D0D0D]/10 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
