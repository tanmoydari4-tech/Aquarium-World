import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import type {
  AppView,
  CartItem,
  Coupon,
  Language,
  StoreSettings,
} from '../types.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface CartPageProps {
  lang: Language;
  items: CartItem[];
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  settings: StoreSettings;
  onUpdateQty: (productId: string, variantId: string | undefined, qty: number) => void;
  onRemoveItem: (productId: string, variantId: string | undefined) => void;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onNavigate: (view: AppView, opts?: { category?: string }) => void;
}

export function CartPage({
  lang,
  items,
  coupons,
  appliedCoupon,
  settings,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onNavigate,
}: CartPageProps) {
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponError, setCouponError] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const hasLiveFish = items.some((item) => item.isLiveFish);

  const discountAmount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.min(
          appliedCoupon.maxDiscount,
          Math.round((subtotal * appliedCoupon.discountValue) / 100),
        )
      : Math.min(subtotal, appliedCoupon.discountValue)
    : 0;

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.isActive && c.code.toUpperCase() === code);
    if (!found) {
      setCouponError(lang === 'bn' ? 'কুপন কোডটি সঠিক নয় বা মেয়াদ শেষ।' : 'Invalid or inactive coupon code.');
      return;
    }
    if (subtotal < found.minOrder) {
      setCouponError(
        lang === 'bn'
          ? `এই কুপনের জন্য ন্যূনতম অর্ডার ${formatINR(found.minOrder)} হতে হবে।`
          : `Minimum order of ${formatINR(found.minOrder)} required for ${found.code}.`,
      );
      return;
    }
    onApplyCoupon(found);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#EBF5FA] text-[#0284C7] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#041B2D]">
          {t(lang, 'emptyCartTitle')}
        </h1>
        <p className="text-sm text-[#547287] max-w-md mx-auto">
          {t(lang, 'emptyCartDesc')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('catalog', { category: 'all' })}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer"
        >
          {t(lang, 'continueShopping')}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DCE9F1]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">
            {t(lang, 'cart')}
          </h1>
          <p className="text-sm text-[#547287] mt-1 tabular-nums">
            {items.reduce((s, i) => s + i.quantity, 0)}{' '}
            {lang === 'bn' ? 'টি আইটেম আপনার কার্টে আছে' : 'items ready for local delivery'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog', { category: 'all' })}
          className="text-sm font-semibold text-[#0284C7] hover:underline cursor-pointer"
        >
          {t(lang, 'continueShopping')}
        </button>
      </div>

      {hasLiveFish && !settings.liveFishGlobalEnabled && (
        <div className="mt-6 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] p-4 flex items-start gap-3 text-sm text-[#9F1239]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{t(lang, 'liveFishPausedGlobal')}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
        {/* Cart Item List */}
        <div className="lg:col-span-8 bg-white border border-[#DCE9F1] rounded-xl divide-y divide-[#E6F0F6]">
          {items.map((item) => (
            <div
              key={`${item.productId}-${item.variantId || 'base'}`}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="w-24 h-20 rounded-lg overflow-hidden bg-[#EDF4F8] shrink-0">
                <ProductVisual
                  image={item.image}
                  visualKey={item.visualKey}
                  alt={item.name}
                  className="w-full h-full"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <h2 className="text-base font-semibold text-[#041B2D] truncate">
                  {lang === 'bn' ? item.nameBn : item.name}
                </h2>
                <div className="text-xs text-[#547287] flex flex-wrap items-center gap-2">
                  {item.variantLabel && <span>{item.variantLabel}</span>}
                  {item.isLiveFish && (
                    <span className="text-[#0D9488] font-medium">
                      · {lang === 'bn' ? 'জীবন্ত মাছ (অক্সিজেন প্যাকড)' : 'Live Fish · Oxygen Packed'}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-[#041B2D] tabular-nums">
                  {formatINR(item.price)}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center border border-[#D4E4EE] rounded-lg h-9">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQty(item.productId, item.variantId, Math.max(1, item.quantity - 1))
                    }
                    aria-label="Decrease quantity"
                    className="w-8 h-full flex items-center justify-center text-[#35546B] hover:text-[#041B2D] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQty(
                        item.productId,
                        item.variantId,
                        Math.min(item.maxStock, item.quantity + 1),
                      )
                    }
                    aria-label="Increase quantity"
                    className="w-8 h-full flex items-center justify-center text-[#35546B] hover:text-[#041B2D] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-20 text-right font-semibold text-sm text-[#041B2D] tabular-nums">
                  {formatINR(item.price * item.quantity)}
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId, item.variantId)}
                  aria-label="Remove item"
                  className="p-2 text-[#648296] hover:text-[#BE123C] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-4 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#041B2D]">
            {lang === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
          </h2>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#6B889C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="AQUA10 or WELCOME150"
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-xs font-mono uppercase focus:outline-none focus:border-[#0284C7]"
                />
              </div>
              <button
                type="submit"
                className="px-4 h-10 rounded-lg border border-[#041B2D] text-[#041B2D] text-xs font-semibold hover:bg-[#EDF5FA] cursor-pointer whitespace-nowrap"
              >
                {t(lang, 'applyCoupon')}
              </button>
            </div>
            {couponError && <p className="text-xs text-[#BE123C]">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#0F766E] font-medium">
                <span>
                  Coupon {appliedCoupon.code} applied (-{formatINR(discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onApplyCoupon(null);
                    setCouponInput('');
                  }}
                  className="underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <dl className="space-y-2.5 pt-4 border-t border-[#E6F0F6] text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-[#547287]">{t(lang, 'subtotal')}</dt>
              <dd className="font-semibold text-[#041B2D] tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex items-center justify-between text-[#0F766E]">
                <dt>{t(lang, 'discount')}</dt>
                <dd className="font-semibold tabular-nums">-{formatINR(discountAmount)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between">
              <dt className="text-[#547287]">{t(lang, 'deliveryCharge')}</dt>
              <dd className="text-xs text-[#547287]">
                {lang === 'bn' ? 'চেকআউটে এলাকা অনুযায়ী' : 'Calculated by local area'}
              </dd>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E6F0F6] text-base font-bold text-[#041B2D]">
              <dt>{t(lang, 'total')}</dt>
              <dd className="tabular-nums">{formatINR(estimatedTotal)}</dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={hasLiveFish && !settings.liveFishGlobalEnabled}
            onClick={() => onNavigate('checkout')}
            className="w-full h-12 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {t(lang, 'proceedToCheckout')}
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-[#5D7B90] leading-relaxed">
            {lang === 'bn'
              ? 'শুধুমাত্র অনুমোদিত লোকাল ডেলিভারি এলাকায় অর্ডার গ্রহণ করা হয়।'
              : 'Local Delivery Only. Your PIN code and local area will be verified during checkout.'}
          </p>
        </div>
      </div>
    </div>
  );
}
