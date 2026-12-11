import { useState } from 'react';
import { Check, Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import type { Language, Product, StoreSettings } from '../types.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
  lang: Language;
  settings: StoreSettings;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  lang,
  settings,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  const liveFishBlocked =
    product.isLiveFish && (!settings.liveFishGlobalEnabled || !product.fishAvailable);
  const outOfStock = product.stock <= 0 || liveFishBlocked;
  const discountPct =
    product.originalPrice > product.discountPrice
      ? Math.round(((product.originalPrice - product.discountPrice) / product.originalPrice) * 100)
      : 0;

  const title = lang === 'bn' ? product.nameBn : product.name;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group bg-white border border-[#DCE9F1] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9EC6DC] hover:shadow-[0_12px_28px_-14px_rgba(4,27,45,0.18)]">
      <div
        onClick={() => onSelectProduct(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectProduct(product);
          }
        }}
        className="relative aspect-[4/3] w-full bg-[#EDF4F8] overflow-hidden cursor-pointer"
      >
        <ProductVisual
          image={product.images[0]}
          visualKey={product.visualKey}
          alt={title}
          className="w-full h-full"
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center text-[#041B2D] hover:bg-white transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-[#E11D48] text-[#E11D48]' : 'text-[#35546B]'
            }`}
          />
        </button>

        {outOfStock && (
          <div className="absolute inset-x-0 bottom-0 bg-[#041B2D]/85 text-white text-xs font-medium px-3 py-1.5 text-center">
            {liveFishBlocked ? t(lang, 'unavailableFish') : t(lang, 'outOfStock')}
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        {/* Unboxed quiet metadata line (Zero-Pill Discipline) */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#547287] mb-1.5">
          <span className="truncate">
            {product.subcategory}
            {product.isLiveFish ? ` · ${t(lang, 'liveFishTag')}` : ''}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#35546B]">
            <Star className="w-3.5 h-3.5 fill-[#0EA5A4] text-[#0EA5A4]" />
            {product.ratingAvg.toFixed(1)}
          </span>
        </div>

        <h3
          onClick={() => onSelectProduct(product)}
          className="text-base font-semibold text-[#041B2D] leading-snug line-clamp-2 cursor-pointer group-hover:text-[#0284C7] transition-colors mb-3"
        >
          {title}
        </h3>

        {product.isLiveFish && product.fishDetails && (
          <p className="text-xs text-[#547287] mb-3 truncate">
            {product.fishDetails.size} · {product.fishDetails.tempRange} ·{' '}
            {product.fishDetails.careLevel}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-[#EDF4F8] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-bold text-[#041B2D]">
              {formatINR(product.discountPrice)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="text-xs text-[#7B97AA] line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="text-xs font-semibold text-[#0D9488]">-{discountPct}%</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              justAdded
                ? 'bg-[#0D9488] text-white'
                : 'bg-[#041B2D] text-white hover:bg-[#0284C7]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'যোগ হয়েছে' : 'Added'}
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'যোগ করুন' : 'Add'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
