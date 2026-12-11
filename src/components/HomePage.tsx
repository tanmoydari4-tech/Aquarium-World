import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  MapPin,
  ShieldCheck,
  Star,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import type {
  AppView,
  Banner,
  Category,
  DeliveryArea,
  Language,
  Product,
  Review,
  StoreSettings,
} from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { ProductVisual } from './ProductVisual.tsx';

interface HomePageProps {
  lang: Language;
  settings: StoreSettings;
  banners: Banner[];
  categories: Category[];
  products: Product[];
  deliveryAreas: DeliveryArea[];
  reviews: Review[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onNavigate: (view: AppView, opts?: { category?: string }) => void;
}

type ShelfTab = 'bestSeller' | 'featuredFish' | 'newArrival' | 'specialOffer' | 'accessories';

export function HomePage({
  lang,
  settings,
  banners,
  categories,
  products,
  deliveryAreas,
  reviews,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onNavigate,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<ShelfTab>('bestSeller');
  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<{
    checked: boolean;
    area: DeliveryArea | null;
  }>({ checked: false, area: null });

  const activeBanner = banners.find((b) => b.isActive) || banners[0];
  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);

  const shelfProducts = useMemo(() => {
    switch (activeTab) {
      case 'bestSeller':
        return activeProducts.filter((p) => p.bestSeller).slice(0, 6);
      case 'featuredFish':
        return activeProducts.filter((p) => p.isLiveFish).slice(0, 6);
      case 'newArrival':
        return activeProducts.filter((p) => p.newArrival).slice(0, 6);
      case 'specialOffer':
        return activeProducts.filter((p) => p.specialOffer).slice(0, 6);
      case 'accessories':
        return activeProducts
          .filter((p) => p.categoryId === 'tanks' || p.categoryId === 'accessories' || p.categoryId === 'equipment')
          .slice(0, 6);
    }
  }, [activeProducts, activeTab]);

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    const matched =
      deliveryAreas.find((a) => a.isEnabled && a.pincodes.includes(cleaned)) || null;
    setPinResult({ checked: true, area: matched });
  };

  const bubbles = [
    { left: '8%', size: 8, duration: '11s', delay: '0s' },
    { left: '22%', size: 12, duration: '14s', delay: '2s' },
    { left: '38%', size: 6, duration: '9s', delay: '1.5s' },
    { left: '56%', size: 10, duration: '13s', delay: '3.2s' },
    { left: '74%', size: 7, duration: '10s', delay: '0.8s' },
    { left: '89%', size: 11, duration: '15s', delay: '2.5s' },
  ];

  return (
    <div>
      {/* HERO SECTION — Deep Ocean Underwater Showcase */}
      <section className="relative bg-[#041B2D] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={activeBanner?.imageUrl}
            alt={activeBanner?.title || 'Aquarium World planted aquarium'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041B2D]/95 via-[#041B2D]/78 to-[#041B2D]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#041B2D] via-transparent to-transparent" />
        </div>

        {/* Floating Underwater Bubbles (Compositor-only) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {bubbles.map((b, i) => (
            <span
              key={i}
              className="animate-bubble absolute bottom-[-20px] rounded-full border border-[#7DD3FC]/40 bg-[#38BDF8]/10"
              style={
                {
                  left: b.left,
                  width: `${b.size}px`,
                  height: `${b.size}px`,
                  '--bubble-duration': b.duration,
                  '--bubble-delay': b.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#5EEAD4]">
              {t(lang, 'localDeliveryOnly')} · {settings.shopName}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.08] tracking-tight text-balance max-w-2xl">
              {lang === 'bn'
                ? activeBanner?.titleBn || settings.taglineBn
                : activeBanner?.title || settings.tagline}
            </h1>
            <p className="text-base sm:text-lg text-[#C4DFEE] leading-relaxed max-w-xl">
              {lang === 'bn' ? activeBanner?.subtitleBn : activeBanner?.subtitle}
            </p>

            {!settings.liveFishGlobalEnabled && (
              <div className="max-w-xl rounded-lg bg-[#FEF3C7]/10 border border-[#FBBF24]/40 px-4 py-3 text-sm text-[#FDE68A]">
                {t(lang, 'liveFishPausedGlobal')}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('catalog', { category: 'all' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#0EA5A4] text-white text-sm font-semibold hover:bg-[#0D9488] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t(lang, 'shopNow')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('catalog', { category: 'live-fish' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t(lang, 'exploreFish')}
              </button>
            </div>
          </div>

          {/* Right: Local Delivery PIN Checker Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#07263D]/90 backdrop-blur-md border border-white/15 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-white">
                <MapPin className="w-5 h-5 text-[#2DD4BF] shrink-0" />
                <h2 className="font-display text-lg font-semibold">
                  {lang === 'bn'
                    ? 'আপনার এলাকায় লোকাল ডেলিভারি যাচাই করুন'
                    : 'Check Local Delivery Availability'}
                </h2>
              </div>
              <p className="text-xs text-[#A9CADC] leading-relaxed">
                {lang === 'bn'
                  ? 'অ্যাকোয়ারিয়াম ওয়ার্ল্ড শুধুমাত্র নির্ধারিত লোকাল এলাকায় নিরাপদ ডেলিভারি প্রদান করে। আপনার পিন কোড লিখুন।'
                  : 'Aquarium World serves approved local zones only so live fish arrive oxygen-rich and stress-free. Enter your PIN code.'}
              </p>

              <form onSubmit={handlePinCheck} className="flex gap-2">
                <input
                  type="text"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="e.g. 700091"
                  maxLength={10}
                  className="flex-1 h-11 px-3.5 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-[#84AAC0] font-mono focus:outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="submit"
                  className="px-4 h-11 rounded-lg bg-white text-[#041B2D] text-sm font-semibold hover:bg-[#E1F1FA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {lang === 'bn' ? 'যাচাই করুন' : 'Check PIN'}
                </button>
              </form>

              {pinResult.checked && (
                <div
                  className={`rounded-lg p-3.5 text-xs leading-relaxed ${
                    pinResult.area
                      ? 'bg-[#0D9488]/20 border border-[#2DD4BF]/35 text-[#CCFBF1]'
                      : 'bg-[#E11D48]/15 border border-[#FB7185]/35 text-[#FFE4E6]'
                  }`}
                >
                  {pinResult.area ? (
                    <div className="space-y-1">
                      <p className="font-semibold flex items-center gap-1.5 text-white">
                        <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                        {lang === 'bn' ? pinResult.area.nameBn : pinResult.area.name}
                      </p>
                      <p className="tabular-nums">
                        {lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery'}:{' '}
                        {formatINR(pinResult.area.deliveryCharge)} ·{' '}
                        {lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free above'}{' '}
                        {formatINR(pinResult.area.freeDeliveryThreshold)} ·{' '}
                        {pinResult.area.estimatedTime}
                      </p>
                      <p>
                        {pinResult.area.liveFishAllowed
                          ? lang === 'bn'
                            ? `জীবন্ত মাছ ডেলিভারি চালু (${formatINR(pinResult.area.liveFishCharge)} অক্সিজেন প্যাকিং)`
                            : `Live Fish Delivery Available (${formatINR(pinResult.area.liveFishCharge)} express oxygen handoff)`
                          : t(lang, 'liveFishUnavailableZone')}
                      </p>
                    </div>
                  ) : (
                    <p className="font-medium flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-[#FDA4AF] shrink-0" />
                      {t(lang, 'localDeliveryNotServiceable')}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-white/10 text-[11px] text-[#8EB4C8] flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  {lang === 'bn' ? 'চালু পিন কোড:' : 'Sample local PINs:'}{' '}
                  <button
                    type="button"
                    onClick={() => setPinInput('700091')}
                    className="underline hover:text-white font-mono cursor-pointer"
                  >
                    700091
                  </button>
                  ,{' '}
                  <button
                    type="button"
                    onClick={() => setPinInput('700019')}
                    className="underline hover:text-white font-mono cursor-pointer"
                  >
                    700019
                  </button>
                  ,{' '}
                  <button
                    type="button"
                    onClick={() => setPinInput('711101')}
                    className="underline hover:text-white font-mono cursor-pointer"
                  >
                    711101
                  </button>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: FEATURED CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#041B2D] tracking-tight">
              {t(lang, 'featuredCategories')}
            </h2>
            <p className="text-sm text-[#4F6D82] mt-1">
              {lang === 'bn'
                ? 'জীবন্ত মাছ, রিমলেস ট্যাঙ্ক, ফিল্টার, খাবার এবং প্রাকৃতিক জলজ গাছের সম্পূর্ণ সংগ্রহ।'
                : 'Browse quarantined freshwater fish, rimless glass tanks, silent filtration, nutrition, and aquascaping essentials.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog', { category: 'all' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] cursor-pointer whitespace-nowrap"
          >
            {t(lang, 'navShop')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {categories
            .filter((c) => c.isActive)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate('catalog', { category: cat.id })}
                className="group text-left bg-white border border-[#DCE9F1] rounded-xl overflow-hidden hover:border-[#0284C7] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#EDF4F8] overflow-hidden">
                  <ProductVisual
                    image={cat.imageUrl}
                    alt={lang === 'bn' ? cat.nameBn : cat.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-display text-base font-semibold text-[#041B2D] group-hover:text-[#0284C7] transition-colors">
                    {lang === 'bn' ? cat.nameBn : cat.name}
                  </h3>
                  <p className="text-xs text-[#547287] mt-1 line-clamp-2 leading-relaxed">
                    {lang === 'bn' ? cat.descriptionBn : cat.description}
                  </p>
                  <span className="mt-3 text-xs font-medium text-[#0284C7] tabular-nums">
                    {cat.subcategories.length}{' '}
                    {lang === 'bn' ? 'টি উপ-বিভাগ' : 'subcategories'}
                  </span>
                </div>
              </button>
            ))}
        </div>
      </section>

      {/* SECTION 2: CURATED COLLECTION TABS (Best Sellers, Live Fish, New Arrivals, Special Offers, Tanks & Gear) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#041B2D] tracking-tight">
              {lang === 'bn' ? 'নির্বাচিত অ্যাকোয়ারিয়াম কালেকশন' : 'Curated Storefront Collection'}
            </h2>
            <p className="text-sm text-[#4F6D82] mt-1">
              {lang === 'bn'
                ? 'সর্বাধিক বিক্রিত, নতুন আগমন, বিশেষ অফার এবং সেরা জীবন্ত মাছ দেখুন।'
                : 'Switch between best sellers, live fish arrivals, special offers, and aquascaping hardware.'}
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#EBF3F8] rounded-lg overflow-x-auto"
            role="tablist"
          >
            {(
              [
                ['bestSeller', t(lang, 'bestSellers')],
                ['featuredFish', t(lang, 'featuredFish')],
                ['newArrival', t(lang, 'newArrivals')],
                ['specialOffer', t(lang, 'specialOffers')],
                ['accessories', t(lang, 'aquariumAccessories')],
              ] as const
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                role="tab"
                aria-selected={activeTab === tabKey}
                onClick={() => setActiveTab(tabKey)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tabKey
                    ? 'bg-white text-[#041B2D] shadow-xs'
                    : 'text-[#446378] hover:text-[#041B2D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shelfProducts.map((prod) => (
            <ProductCard
              key={prod.id}
              product={prod}
              lang={lang}
              settings={settings}
              isWishlisted={wishlistIds.includes(prod.id)}
              onToggleWishlist={onToggleWishlist}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* SECTION 3: WHY CHOOSE AQUARIUM WORLD + VERIFIED CUSTOMER REVIEWS (Claim-to-Proof Adjacency) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#DCE9F1] rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Why Choose Us & Live Fish Protocol */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#041B2D] tracking-tight">
                  {t(lang, 'whyChooseUs')}
                </h2>
                <p className="text-sm text-[#4F6D82] mt-2 leading-relaxed">
                  {lang === 'bn'
                    ? settings.liveFishGlobalNoticeBn
                    : settings.liveFishGlobalNotice}
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: lang === 'bn' ? '১৪ দিনের কোয়ারেন্টাইন নিশ্চয়তা' : '14-Day Quarantine Standard',
                    desc:
                      lang === 'bn'
                        ? 'প্রতিটি মাছ বিক্রির আগে আলাদা ট্যাঙ্কে পর্যবেক্ষণ ও পরীক্ষা করা হয়।'
                        : 'Every live fish undergoes 14-day disease observation and appetite verification before listing.',
                  },
                  {
                    icon: Droplets,
                    title: lang === 'bn' ? 'বিশুদ্ধ অক্সিজেন প্যাকিং' : 'Medical-Grade Oxygen Packing',
                    desc:
                      lang === 'bn'
                        ? 'তাপ-নিরোধক ব্যাগে বিশুদ্ধ অক্সিজেন ও স্ট্রেস-গার্ডসহ প্যাক করা হয়।'
                        : 'Double-sealed breather bags filled with pure oxygen and stress-coat conditioner.',
                  },
                  {
                    icon: Truck,
                    title: lang === 'bn' ? 'নিজস্ব লোকাল ডেলিভারি টিম' : 'Dedicated Local Riders Only',
                    desc:
                      lang === 'bn'
                        ? 'দূরপাল্লার কুরিয়ার নয় — আমাদের প্রশিক্ষিত কর্মীরাই ২–৬ ঘণ্টায় পৌঁছে দেন।'
                        : 'Zero overnight courier stress. Our trained aquatic riders hand-deliver directly in 2–6 hours.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#EBF5FA] text-[#0284C7] flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#041B2D]">{item.title}</h3>
                      <p className="text-xs text-[#547287] mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('care-guide')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] cursor-pointer"
              >
                {t(lang, 'acclimationGuide')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Attributable Local Customer Reviews */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#041B2D]">
                  {t(lang, 'customerReviews')}
                </h3>
                <span className="text-xs font-medium text-[#4F6D82] tabular-nums">
                  4.9 / 5.0 · {reviews.length}+ verified local orders
                </span>
              </div>

              <div className="divide-y divide-[#E6F0F6] border-t border-[#E6F0F6]">
                {reviews.slice(0, 3).map((rev) => (
                  <div key={rev.id} className="py-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-[#041B2D]">
                        {rev.userName}{' '}
                        {rev.userLocation && (
                          <span className="font-normal text-[#5D7B90]">· {rev.userLocation}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 text-[#0EA5A4]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#38566C] leading-relaxed">“{rev.comment}”</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
