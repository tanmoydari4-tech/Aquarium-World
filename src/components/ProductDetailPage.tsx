import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Thermometer,
  XCircle,
} from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import { submitReview } from '../services/storeService.ts';
import type {
  DeliveryArea,
  Language,
  Product,
  ProductVariant,
  Review,
  StoreSettings,
} from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  reviews: Review[];
  deliveryAreas: DeliveryArea[];
  lang: Language;
  settings: StoreSettings;
  isWishlisted: boolean;
  user: { uid: string; name: string } | null;
  onOpenAuth: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant?: ProductVariant, qty?: number) => void;
  onBuyNow: (product: Product, variant?: ProductVariant, qty?: number) => void;
  onSelectProduct: (product: Product) => void;
  onBack: () => void;
  onReviewAdded: (rev: Review) => void;
}

export function ProductDetailPage({
  product,
  allProducts,
  reviews,
  deliveryAreas,
  lang,
  settings,
  isWishlisted,
  user,
  onOpenAuth,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onBack,
  onReviewAdded,
}: ProductDetailPageProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product.variants[0],
  );
  const [qty, setQty] = useState(1);
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState<{
    checked: boolean;
    area: DeliveryArea | null;
  }>({ checked: false, area: null });

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewLocation, setReviewLocation] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const effectivePrice = product.discountPrice + (selectedVariant?.priceDelta || 0);
  const effectiveOriginal = product.originalPrice + (selectedVariant?.priceDelta || 0);
  const effectiveStock = selectedVariant ? selectedVariant.stock : product.stock;

  const liveFishBlocked =
    product.isLiveFish && (!settings.liveFishGlobalEnabled || !product.fishAvailable);
  const cannotOrder = effectiveStock <= 0 || liveFishBlocked;

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product.id && r.isApproved),
    [reviews, product.id],
  );

  const related = useMemo(
    () =>
      allProducts
        .filter((p) => p.id !== product.id && p.isActive && p.categoryId === product.categoryId)
        .slice(0, 3),
    [allProducts, product],
  );

  const checkPin = (e: React.FormEvent) => {
    e.preventDefault();
    const area =
      deliveryAreas.find((a) => a.isEnabled && a.pincodes.includes(pinCode.trim())) || null;
    setPinStatus({ checked: true, area });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!reviewComment.trim()) return;
    setReviewSubmitting(true);
    setReviewMsg('');
    try {
      const created = await submitReview({
        productId: product.id,
        userId: user.uid,
        userName: user.name,
        userLocation: reviewLocation.trim() || 'Local Aquarist',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      onReviewAdded(created);
      setReviewComment('');
      setReviewLocation('');
      setReviewMsg(lang === 'bn' ? 'আপনার মতামত যুক্ত হয়েছে।' : 'Thank you! Your review has been published.');
    } catch {
      setReviewMsg(lang === 'bn' ? 'রিভিউ জমা দিতে সমস্যা হয়েছে।' : 'Could not submit review. Please try again.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#35546B] hover:text-[#041B2D] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {lang === 'bn' ? 'ক্যাটালগে ফিরে যান' : 'Back to Catalog'}
      </button>

      {/* Main Contiguous Purchase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#DCE9F1] bg-[#EDF4F8]">
            <ProductVisual
              image={product.images[selectedImageIdx] || product.images[0]}
              visualKey={product.visualKey}
              alt={lang === 'bn' ? product.nameBn : product.name}
              className="w-full h-full"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                    idx === selectedImageIdx ? 'border-[#0284C7]' : 'border-[#DCE9F1]'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#547287]">
              <span>{product.subcategory}</span>
              <span>·</span>
              <span>
                {product.isLiveFish
                  ? lang === 'bn'
                    ? 'জীবন্ত মাছ (অক্সিজেন প্যাকড)'
                    : 'Live Fish · Pure Oxygen Packed'
                  : lang === 'bn'
                    ? 'লোকাল ডেলিভারি'
                    : 'Local Delivery'}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#041B2D] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#0EA5A4] text-[#0EA5A4]" />
                {product.ratingAvg.toFixed(1)} ({product.reviewCount + productReviews.length})
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#041B2D] tracking-tight text-balance">
              {lang === 'bn' ? product.nameBn : product.name}
            </h1>
          </div>

          {/* Pricing & Availability */}
          <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="text-3xl font-bold text-[#041B2D]">
              {formatINR(effectivePrice)}
            </span>
            {effectiveOriginal > effectivePrice && (
              <span className="text-base text-[#7A96AA] line-through">
                {formatINR(effectiveOriginal)}
              </span>
            )}
            <span
              className={`text-xs font-semibold ${
                cannotOrder ? 'text-[#BE123C]' : 'text-[#0D9488]'
              }`}
            >
              {liveFishBlocked
                ? t(lang, 'unavailableFish')
                : effectiveStock > 0
                  ? `${t(lang, 'inStock')} (${effectiveStock} available)`
                  : t(lang, 'outOfStock')}
            </span>
          </div>

          <p className="text-sm sm:text-base text-[#35546B] leading-relaxed">
            {lang === 'bn' ? product.descriptionBn : product.description}
          </p>

          {/* Live Fish Safety Warning if paused */}
          {liveFishBlocked && (
            <div className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] p-4 flex items-start gap-3 text-sm text-[#9F1239]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                {!settings.liveFishGlobalEnabled
                  ? t(lang, 'liveFishPausedGlobal')
                  : lang === 'bn'
                    ? 'এই মাছটি বর্তমানে কোয়ারেন্টাইন বা স্টক শেষ হওয়ার কারণে অর্ডারের জন্য উপলব্ধ নয়।'
                    : 'This live fish is currently unavailable for ordering while new stock completes 14-day quarantine.'}
              </p>
            </div>
          )}

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#547287]">
                {lang === 'bn' ? 'সাইজ / ভ্যারিয়েন্ট বেছে নিন' : 'Select Option / Variant'}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariant(v);
                      setQty(1);
                    }}
                    className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedVariant?.id === v.id
                        ? 'border-[#041B2D] bg-[#041B2D] text-white'
                        : 'border-[#D4E4EE] bg-white text-[#294960] hover:border-[#0284C7]'
                    }`}
                  >
                    {v.label}
                    {v.priceDelta !== 0 &&
                      ` (${v.priceDelta > 0 ? '+' : ''}${formatINR(v.priceDelta)})`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#D4E4EE] bg-white rounded-lg h-12">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-full flex items-center justify-center text-[#35546B] hover:text-[#041B2D] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-mono font-semibold text-[#041B2D] tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-full flex items-center justify-center text-[#35546B] hover:text-[#041B2D] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={cannotOrder}
              onClick={() => onAddToCart(product, selectedVariant, qty)}
              className="flex-1 min-w-[150px] h-12 px-5 rounded-lg border border-[#041B2D] text-[#041B2D] text-sm font-semibold hover:bg-[#EDF5FA] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              {t(lang, 'addToCart')}
            </button>

            <button
              type="button"
              disabled={cannotOrder}
              onClick={() => onBuyNow(product, selectedVariant, qty)}
              className="flex-1 min-w-[150px] h-12 px-5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {t(lang, 'buyNow')}
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="w-12 h-12 rounded-lg border border-[#D4E4EE] bg-white flex items-center justify-center hover:border-[#0284C7] cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${
                  isWishlisted ? 'fill-[#E11D48] text-[#E11D48]' : 'text-[#35546B]'
                }`}
              />
            </button>
          </div>

          {/* Local Delivery PIN Validator */}
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#041B2D]">
              <MapPin className="w-4 h-4 text-[#0284C7]" />
              {lang === 'bn'
                ? 'লোকাল ডেলিভারি পিন কোড যাচাই করুন'
                : 'Verify Local Delivery Eligibility'}
            </div>
            <form onSubmit={checkPin} className="flex gap-2">
              <input
                type="text"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Enter 6-digit PIN (e.g. 700091)"
                className="flex-1 h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono focus:outline-none focus:border-[#0284C7]"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#093252] cursor-pointer whitespace-nowrap"
              >
                {lang === 'bn' ? 'চেক করুন' : 'Verify'}
              </button>
            </form>
            {pinStatus.checked && (
              <div className="text-xs">
                {!pinStatus.area ? (
                  <p className="text-[#BE123C] flex items-center gap-1.5 font-medium">
                    <XCircle className="w-4 h-4 shrink-0" />
                    {t(lang, 'localDeliveryNotServiceable')}
                  </p>
                ) : product.isLiveFish && !pinStatus.area.liveFishAllowed ? (
                  <p className="text-[#B45309] flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {t(lang, 'liveFishUnavailableZone')} ({pinStatus.area.liveFishNotes})
                  </p>
                ) : (
                  <p className="text-[#0F766E] flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {pinStatus.area.name} ·{' '}
                    {formatINR(
                      product.isLiveFish
                        ? pinStatus.area.liveFishCharge
                        : pinStatus.area.deliveryCharge,
                    )}{' '}
                    ({pinStatus.area.estimatedTime})
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Product Specifications */}
          {Object.keys(product.specs).length > 0 && (
            <div className="pt-2">
              <h2 className="font-display text-base font-semibold text-[#041B2D] mb-3">
                {lang === 'bn' ? 'পণ্যের বিবরণ ও স্পেসিফিকেশন' : 'Specifications'}
              </h2>
              <dl className="divide-y divide-[#E6F0F6] border-y border-[#E6F0F6] text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#547287]">{k}</dt>
                    <dd className="font-medium text-[#041B2D] text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* LIVE FISH CARE & ACCLIMATION PANEL */}
      {product.isLiveFish && product.fishDetails && (
        <section className="bg-[#041B2D] text-white rounded-2xl p-6 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5EEAD4]">
                {t(lang, 'acclimationGuide')}
              </p>
              <h2 className="font-display text-2xl font-bold mt-1">
                {t(lang, 'fishCareSheet')}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#BAE0F2]">
              <span className="inline-flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-[#2DD4BF]" />
                {product.fishDetails.tempRange}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#2DD4BF]" />
                {product.fishDetails.careLevel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 border-t border-white/10 pt-6 text-sm">
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Fish Size</div>
              <div className="font-medium text-white">{product.fishDetails.size}</div>
            </div>
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Suitable Tank Size</div>
              <div className="font-medium text-white">{product.fishDetails.tankSize}</div>
            </div>
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Water Temperature</div>
              <div className="font-medium text-white">{product.fishDetails.tempRange}</div>
            </div>
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Tank Mate Compatibility</div>
              <div className="font-medium text-[#D8EDF7] leading-relaxed">
                {product.fishDetails.compatibility}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Feeding Information</div>
              <div className="font-medium text-[#D8EDF7] leading-relaxed">
                {product.fishDetails.feeding}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8AB4C9] mb-1">Acclimation Instructions</div>
              <div className="font-medium text-[#D8EDF7] leading-relaxed">
                {product.fishDetails.acclimationNotes}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS & SUBMISSION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-[#DCE9F1]">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#041B2D]">
            {t(lang, 'customerReviews')} ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#547287]">
              {lang === 'bn'
                ? 'এই পণ্যের জন্য এখনো কোনো রিভিউ নেই। আপনি প্রথম রিভিউ দিন!'
                : 'No reviews yet for this item. Be the first local aquarist to share your experience.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E6F0F6]">
              {productReviews.map((r) => (
                <div key={r.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-[#041B2D]">
                      {r.userName}{' '}
                      {r.userLocation && (
                        <span className="font-normal text-[#5D7B90]">· {r.userLocation}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 text-[#0EA5A4]">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#35546B] leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#041B2D]">
              {lang === 'bn' ? 'রিভিউ লিখুন' : 'Write a Customer Review'}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#547287]">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= reviewRating
                        ? 'fill-[#0EA5A4] text-[#0EA5A4]'
                        : 'text-[#CBDCE7]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reviewLocation}
              onChange={(e) => setReviewLocation(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার এলাকা (যেমন: সল্ট লেক)' : 'Your locality (e.g. Salt Lake)'}
              className="w-full h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
            />
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'মাছ বা পণ্যের মান এবং ডেলিভারি সম্পর্কে লিখুন...'
                  : 'Share fish health, packaging quality, or tank setup feedback...'
              }
              className="w-full p-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
            />
            {reviewMsg && <p className="text-xs font-medium text-[#0D9488]">{reviewMsg}</p>}
            <button
              type="submit"
              disabled={reviewSubmitting}
              className="w-full h-11 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer disabled:opacity-50"
            >
              {user
                ? reviewSubmitting
                  ? 'Submitting...'
                  : lang === 'bn'
                    ? 'রিভিউ জমা দিন'
                    : 'Submit Review'
                : lang === 'bn'
                  ? 'রিভিউ দিতে লগইন করুন'
                  : 'Sign In to Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="space-y-6 pt-4 border-t border-[#DCE9F1]">
          <h2 className="font-display text-2xl font-bold text-[#041B2D]">
            {lang === 'bn' ? 'সম্পর্কিত পণ্যসমূহ' : 'Related Aquarium Picks'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                lang={lang}
                settings={settings}
                isWishlisted={false}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onAddToCart={(p) => onAddToCart(p)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
