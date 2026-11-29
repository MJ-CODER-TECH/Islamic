import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X, Search, Download } from 'lucide-react';
import { navLinks } from '../../data/site.js';
import { cn } from '../../utils/cn.js';
import Logo from './Logo.jsx';

const navItemCls = ({ isActive }) =>
  cn(
    'group relative rounded-md px-1 py-2 text-sm font-medium transition-colors duration-200',
    isActive ? 'text-brand-800' : 'text-muted hover:text-ink'
  );

export default function Navbar({ onOpenSearch }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const hijriDate = (() => {
    try {
      return new Intl.DateTimeFormat('en-u-ca-islamic', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  })();

  return (
    <header className="sticky top-0 z-50">
      {hijriDate && (
        <div className="hidden bg-brand-950 text-white/70 md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <p className="tracking-wide">{hijriDate} AH</p>
            <p className="tracking-wide">In the name of Allah, the Most Gracious, the Most Merciful</p>
          </div>
        </div>
      )}

      <div
        className={cn(
          'border-b bg-ivory/95 backdrop-blur-md transition-shadow duration-300',
          scrolled ? 'border-line shadow-[0_4px_20px_-12px_rgba(13,42,36,0.25)]' : 'border-transparent'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Logo />

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navItemCls}>
                {({ isActive }) => (
                  <span className="relative">
                    {link.label}
                    <span
                      className={cn(
                        'absolute -bottom-0.5 left-0 h-[2px] rounded-full bg-gold-400 transition-all duration-300',
                        isActive ? 'w-full' : 'w-0 group-hover:w-full'
                      )}
                    />
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Open search"
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand-50 hover:text-ink"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              to="/download-app"
              className="hidden items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-brand-800 hover:shadow-md sm:inline-flex"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download App
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-brand-50 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-line bg-ivory lg:hidden animate-slide-down">
            <nav aria-label="Mobile" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
              <ul className="flex flex-col">
                {navLinks.map((link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      end={link.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium transition-colors',
                          isActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-brand-50/60 hover:text-ink'
                        )
                      }
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted transition-colors hover:text-ink"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search the site
                </button>
                <Link
                  to="/download-app"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download App
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
