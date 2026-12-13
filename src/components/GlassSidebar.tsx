import { useEffect, useRef, useState } from 'react';
import { Menu as MenuIcon, X } from 'lucide-react';

export const NAV_LINKS = [
  { label: 'About', href: '#about', id: 'about' },
  { label: 'Signatures', href: '#signature-pies', id: 'signature-pies' },
  { label: 'Menu', href: '#menu', id: 'menu' },
  { label: 'Our Backyard', href: '#backyard', id: 'backyard' },
  { label: 'Visit', href: '#visit', id: 'visit' },
  { label: 'Contact', href: '#contact', id: 'contact' },
] as const;

type SurfaceTone = 'dark' | 'cream';

export function GlassSidebar() {
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const [linkTones, setLinkTones] = useState<SurfaceTone[]>(() =>
    NAV_LINKS.map(() => 'dark')
  );
  const [activeId, setActiveId] = useState<string>('about');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const updateSidebarState = () => {
      const surfaces = Array.from(
        document.querySelectorAll<HTMLElement>('[data-surface]')
      );
      if (surfaces.length > 0) {
        // Adapt each desktop link's text color based on the section directly underneath it
        const nextTones: SurfaceTone[] = NAV_LINKS.map((_, index) => {
          const el = linkRefs.current[index];
          if (!el) return 'dark';
          const rect = el.getBoundingClientRect();
          const midY = rect.top + rect.height / 2;

          for (const section of surfaces) {
            const sRect = section.getBoundingClientRect();
            if (midY >= sRect.top && midY <= sRect.bottom) {
              return section.dataset.surface === 'cream' ? 'cream' : 'dark';
            }
          }
          return 'dark';
        });

        setLinkTones((prev) =>
          prev.every((tone, i) => tone === nextTones[i]) ? prev : nextTones
        );
      }

      // Highlight the current section in view
      const probeY = window.innerHeight * 0.32;
      let currentActive: string = NAV_LINKS[0].id;
      for (const link of NAV_LINKS) {
        const target = document.getElementById(link.id);
        if (!target) continue;
        const rect = target.getBoundingClientRect();
        if (rect.top <= probeY) {
          currentActive = link.id;
        }
      }
      setActiveId(currentActive);
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateSidebarState);
    };

    updateSidebarState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  // Close mobile floating glass panel on outside tap or Escape key
  useEffect(() => {
    if (!mobileOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (mobileDrawerRef.current && target && !mobileDrawerRef.current.contains(target)) {
        setMobileOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop (>= 768px): Fixed Left Glassmorphism Vertical Sidebar */}
      <aside
        aria-label="Section navigation"
        className="hidden md:flex fixed left-0 top-[72px] bottom-0 w-[176px] lg:w-[192px] z-30 flex-col justify-center px-6 lg:px-7 bg-transparent backdrop-blur-md border-r border-[#D99B38]/15"
      >
        <nav aria-label="Primary" className="flex flex-col gap-5">
          {NAV_LINKS.map((link, idx) => {
            const isCreamSurface = linkTones[idx] === 'cream';
            const isActive = activeId === link.id;

            const baseColor = isCreamSurface
              ? isActive
                ? 'text-[#0D0D0D] font-semibold'
                : 'text-[#0D0D0D]/70 hover:text-[#0D0D0D]'
              : isActive
                ? 'text-[#FFFCEC] font-semibold'
                : 'text-[#FFFCEC]/75 hover:text-[#FFFCEC]';

            const indicatorColor = isActive
              ? isCreamSurface
                ? 'bg-[#9A600D] w-3.5 opacity-100'
                : 'bg-[#EBB454] w-3.5 opacity-100'
              : 'bg-[#D99B38] w-0 opacity-0 group-hover:w-2.5 group-hover:opacity-80';

            return (
              <a
                key={link.href}
                ref={(el) => {
                  linkRefs.current[idx] = el;
                }}
                href={link.href}
                className={`group relative flex items-center gap-2.5 py-1 text-[14px] tracking-[0.01em] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D99B38] ${baseColor}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-[1.5px] transition-all duration-200 shrink-0 ${indicatorColor}`}
                />
                <span>{link.label}</span>
              </a>
            );
          })}
        </nav>
      </aside>

      {/* Mobile (< 768px): Bottom-Left Floating Menu Trigger & Upward Glassmorphism Panel */}
      <div
        ref={mobileDrawerRef}
        className="md:hidden fixed bottom-5 left-5 z-50 flex flex-col items-start"
      >
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="animate-order-pop mb-3 w-[216px] rounded-[20px] bg-[#0D0D0D]/72 backdrop-blur-[16px] border border-[#FFFCEC]/18 shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-2.5 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-2xl text-[14px] transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#E2A43B]/20 text-[#EBB454] font-semibold'
                      : 'text-[#FFFCEC]/90 hover:bg-[#FFFCEC]/10 hover:text-[#FFFCEC] font-medium'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#EBB454]"
                    />
                  )}
                </a>
              );
            })}
          </nav>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center gap-2 rounded-full bg-[#0D0D0D]/68 backdrop-blur-[14px] border border-[#FFFCEC]/22 hover:border-[#E2A43B]/70 text-[#FFFCEC] px-4 py-3 min-h-[44px] text-[13px] font-medium shadow-[0_12px_32px_rgba(0,0,0,0.48)] transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#E2A43B]"
        >
          {mobileOpen ? (
            <X className="w-4 h-4 text-[#EBB454]" />
          ) : (
            <MenuIcon className="w-4 h-4 text-[#EBB454]" />
          )}
          <span>{mobileOpen ? 'Close' : 'Menu'}</span>
        </button>
      </div>
    </>
  );
}
