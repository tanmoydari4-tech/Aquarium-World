import { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { t } from '../i18n.ts';
import type { AppView, Language, StoreSettings } from '../types.ts';

interface NavbarProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  currentView: AppView;
  onNavigate: (view: AppView, opts?: { category?: string }) => void;
  cartCount: number;
  wishlistCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  userName: string | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
  settings: StoreSettings;
}

export function Navbar({
  lang,
  onToggleLang,
  currentView,
  onNavigate,
  cartCount,
  wishlistCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  userName,
  isAdmin,
  onOpenAuth,
  settings,
}: NavbarProps) {
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const announcement =
    lang === 'bn' ? settings.announcementTextBn : settings.announcementText;

  return (
    <div className="sticky top-0 z-40 no-print">
      {showAnnouncement && (
        <div className="bg-[#041B2D] text-[#D7EDF7] text-xs border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
            <p className="truncate font-medium tracking-wide">{announcement}</p>
            <div className="flex items-center gap-3 shrink-0">
              <div
                className="flex items-center gap-1 text-[11px] font-medium"
                role="group"
                aria-label="Language switcher"
              >
                <button
                  type="button"
                  onClick={() => onToggleLang('en')}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-white/15 text-white'
                      : 'text-[#8BB3C9] hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLang('bn')}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'bn'
                      ? 'bg-white/15 text-white'
                      : 'text-[#8BB3C9] hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#5EEAD4] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t(lang, 'navAdmin')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAnnouncement(false)}
                aria-label="Dismiss notice"
                className="text-[#8BB3C9] hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur-md border-b border-[#DCE9F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[#041B2D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0284C7] rounded"
          >
            {settings.shopName || 'Aquarium World'}
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#35546B]"
          >
            <button
              type="button"
              onClick={() => onNavigate('catalog', { category: 'all' })}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#041B2D] ${
                currentView === 'catalog' ? 'text-[#0284C7] font-semibold' : ''
              }`}
            >
              {t(lang, 'navShop')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog', { category: 'live-fish' })}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#041B2D]"
            >
              {t(lang, 'navLiveFish')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog', { category: 'tanks' })}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#041B2D]"
            >
              {t(lang, 'navTanks')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('care-guide')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#041B2D] ${
                currentView === 'care-guide' ? 'text-[#0284C7] font-semibold' : ''
              }`}
            >
              {t(lang, 'navCare')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('track-order')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#041B2D] ${
                currentView === 'track-order' ? 'text-[#0284C7] font-semibold' : ''
              }`}
            >
              {t(lang, 'navTrack')}
            </button>
          </nav>

          {/* Zone 3: Storefront Utility Controls & Primary CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search products"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-[#294960] hover:bg-[#EDF5FA] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label={t(lang, 'wishlist')}
              className="relative hidden sm:flex w-10 h-10 items-center justify-center rounded-lg text-[#294960] hover:bg-[#EDF5FA] transition-colors cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[10px] font-mono font-semibold text-[#0284C7] tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cart')}
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-lg border border-[#D4E4EE] text-sm font-medium text-[#041B2D] hover:border-[#0284C7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#0284C7]" />
              <span className="hidden sm:inline">{t(lang, 'cart')}</span>
              <span className="font-mono text-xs font-semibold text-[#0284C7] tabular-nums">
                ({cartCount})
              </span>
            </button>

            {userName ? (
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-[#041B2D] text-white text-sm font-medium hover:bg-[#093252] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[96px] truncate hidden sm:inline">{userName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 h-10 rounded-lg bg-[#041B2D] text-white text-sm font-medium hover:bg-[#093252] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t(lang, 'signIn')}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg text-[#041B2D] hover:bg-[#EDF5FA] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E6F0F6] bg-[#F8FBFD]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
                setSearchOpen(false);
              }}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#5D7C90] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                autoFocus
                className="w-full bg-transparent text-sm text-[#041B2D] placeholder:text-[#6B889C] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E1EEF5] bg-white px-4 py-4 space-y-2">
            {(
              [
                ['catalog', 'all', t(lang, 'navShop')],
                ['catalog', 'live-fish', t(lang, 'navLiveFish')],
                ['catalog', 'tanks', t(lang, 'navTanks')],
                ['care-guide', undefined, t(lang, 'navCare')],
                ['track-order', undefined, t(lang, 'navTrack')],
                ['about', undefined, t(lang, 'aboutUs')],
                ['contact', undefined, t(lang, 'contactUs')],
              ] as const
            ).map(([view, cat, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onNavigate(view, cat ? { category: cat } : undefined);
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#16364E] hover:bg-[#F1F7FA] cursor-pointer"
              >
                {label}
              </button>
            ))}
            <div className="pt-2 border-t border-[#E6F0F6] flex items-center justify-between px-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLang('en')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold ${
                    lang === 'en' ? 'bg-[#041B2D] text-white' : 'bg-[#EDF5FA] text-[#35546B]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLang('bn')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold ${
                    lang === 'bn' ? 'bg-[#041B2D] text-white' : 'bg-[#EDF5FA] text-[#35546B]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('admin');
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-semibold text-[#0284C7] hover:underline"
              >
                {t(lang, 'navAdmin')}
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
