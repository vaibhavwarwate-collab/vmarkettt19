import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  LogOut,
  Package,
  Store,
  ChevronDown,
  Palette,
} from 'lucide-react';
import Logo from './Logo.jsx';
import { useStore } from '../context/StoreContext.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/shop?category=shoes', label: 'Shoes' },
  { to: '/shop', label: 'Shop' },
  { to: '/faq', label: 'FAQ' },
  { to: '/sell', label: 'Sell' },
];

export default function Navbar({ variant = 'default' }) {
  const {
    user,
    logout,
    cartCount,
    wishlistIds,
    setCartOpen,
    setSearchOpen,
    openAuthModal,
    theme,
    setTheme,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isOverlay = variant === 'hero';
  const toggleTheme = () => setTheme(theme === 'green' ? 'maroon' : 'green');

  const isLinkActive = (item) => {
    if (item.to === '/') return location.pathname === '/';
    if (item.to === '/shop?category=shoes') {
      return location.pathname === '/shop' && location.search.includes('category=shoes');
    }
    if (item.to === '/shop') {
      return location.pathname === '/shop' && !location.search.includes('category=shoes');
    }
    return location.pathname.startsWith(item.to);
  };

  return (
    <>
      <header
        className={`${
          isOverlay
            ? 'relative z-30'
            : `sticky top-0 z-40 transition-all duration-200 ${
                scrolled
                  ? 'bg-white/95 backdrop-blur-md border-b border-[#ecece9] shadow-sm'
                  : 'bg-white border-b border-transparent'
              }`
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-3 ${
            isOverlay ? 'px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pt-6' : 'max-w-[1440px] px-4 py-3 sm:px-6 lg:px-10'
          }`}
        >
          {/* Left: Brand Pill */}
          <Logo />

          {/* Center: Floating White Navigation Pill (Desktop / Laptop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-full bg-white px-2 py-1.5 border border-[#ecece9] shadow-sm"
          >
            {NAV_LINKS.map((item) => {
              const active = isLinkActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
                    active
                      ? 'bg-[var(--brand)] text-white shadow-sm'
                      : 'text-[#222725] hover:bg-[#f2f3f2] hover:text-[var(--brand)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Action Icons Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-white px-2 py-1.5 border border-[#ecece9] shadow-sm">
            {/* Theme Accent Toggle: Forest Green / Royal Maroon */}
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch theme (currently ${theme === 'green' ? 'Forest Green' : 'Royal Maroon'})`}
              aria-label="Switch store color theme"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-[#141716] hover:bg-[#f2f3f2] transition"
            >
              <span
                className="h-4.5 w-4.5 rounded-full border-2 border-white shadow ring-1 ring-black/15 transition-colors"
                style={{ backgroundColor: theme === 'green' ? '#7A1E34' : '#154237' }}
              />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#141716] hover:bg-[#f2f3f2] transition"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#141716] hover:bg-[#f2f3f2] transition"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#7A1E34] px-1 text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Shopping cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#141716] hover:bg-[#f2f3f2] transition"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User Avatar / Account Menu */}
            <div className="relative" ref={dropdownRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label="Account menu"
                  className="flex items-center gap-1 rounded-full pl-0.5 pr-1.5 py-0.5 hover:bg-[#f2f3f2] transition"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-white ring-2 ring-[#F7B917]"
                    style={{ backgroundColor: user.avatarColor || '#154237' }}
                  >
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[#555]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-1.5 text-[12.5px] font-bold text-white transition hover:bg-[var(--brand-deep)]"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Login</span>
                </button>
              )}

              {menuOpen && user && (
                <div className="absolute right-0 mt-3 w-60 animate-fade-up rounded-2xl border border-[#e6e7e5] bg-white p-2 shadow-xl shadow-black/10 z-50">
                  <div className="border-b border-[#f0f0ee] px-3 py-2.5 mb-1">
                    <p className="truncate text-sm font-bold text-[#141716]">{user.name}</p>
                    <p className="truncate text-xs text-[#646b68]">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/account')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#141716] hover:bg-[#f5f6f5]"
                  >
                    <User className="h-4 w-4 text-[#646b68]" />
                    My Account
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/orders')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#141716] hover:bg-[#f5f6f5]"
                  >
                    <Package className="h-4 w-4 text-[#646b68]" />
                    My Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/sell')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#141716] hover:bg-[#f5f6f5]"
                  >
                    <Store className="h-4 w-4 text-[#646b68]" />
                    Sell on VMarkettt
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#141716] hover:bg-[#f5f6f5]"
                  >
                    <Palette className="h-4 w-4 text-[#646b68]" />
                    Theme: {theme === 'green' ? 'Forest Green' : 'Royal Maroon'}
                  </button>
                  <div className="my-1 border-t border-[#f0f0ee]" />
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate('/');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#7A1E34] hover:bg-[#f8ecef]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full text-[#141716] hover:bg-[#f2f3f2]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Slide-out Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute right-0 top-0 flex h-full w-[min(320px,85vw)] flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#eeeeec]">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f4f3] text-[#141716]"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`rounded-2xl px-4 py-3 text-[15px] font-semibold transition ${
                    isLinkActive(item)
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[#141716] hover:bg-[#f5f6f5]'
                  }`}
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/wishlist"
                className="rounded-2xl px-4 py-3 text-[15px] font-semibold text-[#141716] hover:bg-[#f5f6f5]"
              >
                Wishlist ({wishlistIds.length})
              </Link>
              <Link
                to="/orders"
                className="rounded-2xl px-4 py-3 text-[15px] font-semibold text-[#141716] hover:bg-[#f5f6f5]"
              >
                My Orders
              </Link>
            </nav>

            <div className="mt-auto space-y-3 pt-4 border-t border-[#eeeeec]">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center justify-between rounded-2xl border border-[#e5e6e4] px-4 py-3 text-sm font-semibold text-[#141716]"
              >
                <span className="inline-flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Accent Theme
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#646b68]">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: 'var(--brand)' }}
                  />
                  {theme === 'green' ? 'Green' : 'Maroon'}
                </span>
              </button>

              {user ? (
                <div className="space-y-2">
                  <Link
                    to="/account"
                    className="flex items-center gap-3 rounded-2xl bg-[#f6f6f5] px-4 py-3"
                  >
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: user.avatarColor || '#154237' }}
                    >
                      {user.name?.[0]?.toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#141716]">{user.name}</p>
                      <p className="truncate text-xs text-[#646b68]">{user.email}</p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full rounded-2xl border border-[#7A1E34]/30 py-2.5 text-sm font-bold text-[#7A1E34]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal('login');
                  }}
                  className="w-full rounded-full bg-[var(--brand)] py-3 text-sm font-bold text-white"
                >
                  Login / Sign Up with OTP
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
