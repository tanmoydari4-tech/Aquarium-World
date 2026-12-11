import { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import type { Category, Language, Product, StoreSettings } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface CatalogPageProps {
  lang: Language;
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  initialCategory: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function CatalogPage({
  lang,
  settings,
  categories,
  products,
  initialCategory,
  searchQuery,
  onSearchChange,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
}: CatalogPageProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState('all');
  const [maxPrice, setMaxPrice] = useState(12000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>(
    'featured',
  );

  // Sync if user clicked a different top-bar category shortcut
  const activeCatObj = categories.find((c) => c.id === selectedCategory);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (selectedSubcategory !== 'all' && p.subcategory !== selectedSubcategory) return false;
      if (p.discountPrice > maxPrice) return false;
      if (inStockOnly) {
        if (p.stock <= 0) return false;
        if (p.isLiveFish && (!settings.liveFishGlobalEnabled || !p.fishAvailable)) return false;
      }
      if (q) {
        const hay = `${p.name} ${p.nameBn} ${p.subcategory} ${p.description} ${p.descriptionBn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...list].sort((a, b) => a.discountPrice - b.discountPrice);
      case 'price_desc':
        return [...list].sort((a, b) => b.discountPrice - a.discountPrice);
      case 'rating':
        return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg);
      default:
        return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
  }, [
    products,
    selectedCategory,
    selectedSubcategory,
    maxPrice,
    inStockOnly,
    searchQuery,
    sortBy,
    settings.liveFishGlobalEnabled,
  ]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setMaxPrice(12000);
    setInStockOnly(false);
    setSortBy('featured');
    onSearchChange('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE9F1]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#041B2D] tracking-tight">
            {selectedCategory === 'all'
              ? t(lang, 'navShop')
              : lang === 'bn'
                ? activeCatObj?.nameBn || t(lang, 'navShop')
                : activeCatObj?.name || t(lang, 'navShop')}
          </h1>
          <p className="text-sm text-[#4F6D82] mt-1 tabular-nums">
            {filtered.length} {lang === 'bn' ? 'টি পণ্য পাওয়া গেছে' : 'products available for local delivery'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5D7B90] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="h-10 pl-9 pr-3 w-64 rounded-lg bg-white border border-[#D4E4EE] text-sm text-[#041B2D] focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={t(lang, 'sortBy')}
            className="h-10 px-3 rounded-lg bg-white border border-[#D4E4EE] text-sm text-[#041B2D] focus:outline-none focus:border-[#0284C7]"
          >
            <option value="featured">{t(lang, 'sortFeatured')}</option>
            <option value="price_asc">{t(lang, 'sortPriceLow')}</option>
            <option value="price_desc">{t(lang, 'sortPriceHigh')}</option>
            <option value="rating">{t(lang, 'sortRating')}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-5 space-y-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#041B2D]">
                <SlidersHorizontal className="w-4 h-4 text-[#0284C7]" />
                {lang === 'bn' ? 'ফিল্টার' : 'Filters'}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {lang === 'bn' ? 'রিসেট' : 'Reset'}
              </button>
            </div>

            {/* Category List */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#547287]">
                {t(lang, 'filterByCategory')}
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedSubcategory('all');
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#041B2D] text-white font-medium'
                      : 'text-[#315066] hover:bg-[#F0F6FA]'
                  }`}
                >
                  {lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}
                </button>
                {categories
                  .filter((c) => c.isActive)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setSelectedSubcategory('all');
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-[#041B2D] text-white font-medium'
                          : 'text-[#315066] hover:bg-[#F0F6FA]'
                      }`}
                    >
                      {lang === 'bn' ? cat.nameBn : cat.name}
                    </button>
                  ))}
              </div>
            </div>

            {/* Subcategories */}
            {activeCatObj && (
              <div className="space-y-2 pt-4 border-t border-[#E8F1F7]">
                <div className="text-xs font-semibold text-[#547287]">
                  {lang === 'bn' ? 'উপ-বিভাগ' : 'Subcategory'}
                </div>
                <select
                  value={selectedSubcategory}
                  onChange={(e) => setSelectedSubcategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm text-[#041B2D]"
                >
                  <option value="all">{lang === 'bn' ? 'সব উপ-বিভাগ' : 'All Subcategories'}</option>
                  {activeCatObj.subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Max Price Filter */}
            <div className="space-y-2 pt-4 border-t border-[#E8F1F7]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#547287]">{t(lang, 'filterByPrice')}</span>
                <span className="font-mono font-semibold text-[#041B2D] tabular-nums">
                  {formatINR(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={12000}
                step={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#0284C7] cursor-pointer"
              />
            </div>

            {/* Stock Toggle */}
            <label className="flex items-center gap-2.5 pt-4 border-t border-[#E8F1F7] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-[#0284C7]"
              />
              <span className="text-sm text-[#26465C]">{t(lang, 'inStockOnly')}</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#DCE9F1] rounded-xl p-12 text-center space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#041B2D]">
                {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching aquarium products'}
              </h2>
              <p className="text-sm text-[#547287]">
                {lang === 'bn'
                  ? 'অনুগ্রহ করে ফিল্টার পরিবর্তন করুন বা অন্য শব্দ দিয়ে খুঁজুন।'
                  : 'Try broadening your price range, clearing the search term, or viewing all categories.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#093252] cursor-pointer"
              >
                {lang === 'bn' ? 'সব ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((prod) => (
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
          )}
        </div>
      </div>
    </div>
  );
}
