import { CheckCircle2, Droplets, MessageCircle, Printer } from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import type { AppView, Language, Order, StoreSettings } from '../types.ts';
import { OrderTimeline } from './OrderTimeline.tsx';

interface OrderSuccessPageProps {
  order: Order;
  lang: Language;
  settings: StoreSettings;
  onNavigate: (view: AppView) => void;
}

export function OrderSuccessPage({
  order,
  lang,
  settings,
  onNavigate,
}: OrderSuccessPageProps) {
  const waPhone = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `Hello Aquarium World! I just placed order ${order.orderNumber} (${formatINR(
      order.totalAmount,
    )}) for local delivery to ${order.areaName} (${order.pincode}).`,
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white border border-[#DCE9F1] rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6F0F6]">
          <div className="flex items-start gap-3.5">
            <CheckCircle2 className="w-9 h-9 text-[#0D9488] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-mono font-semibold text-[#0D9488]">
                ORDER #{order.orderNumber}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#041B2D]">
                {t(lang, 'orderSuccessTitle')}
              </h1>
              <p className="text-sm text-[#547287] mt-1">
                {lang === 'bn'
                  ? `ধন্যবাদ ${order.customerName}! আপনার লোকাল অর্ডার সফলভাবে গৃহীত হয়েছে।`
                  : `Thank you, ${order.customerName}. Your local delivery order is confirmed in our dispatch queue.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D4E4EE] text-xs font-semibold text-[#041B2D] hover:border-[#0284C7] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>

        <OrderTimeline
          currentStatus={order.orderStatus}
          history={order.statusHistory}
          lang={lang}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E6F0F6] text-sm">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#547287]">Local Delivery Address</div>
            <div className="font-semibold text-[#041B2D]">{order.customerName}</div>
            <div className="text-[#35546B]">{order.addressLine}</div>
            <div className="text-[#35546B]">
              {order.areaName} — <span className="font-mono">{order.pincode}</span>
            </div>
            <div className="font-mono text-xs text-[#547287]">{order.phone}</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#547287]">Payment Verification</div>
            <div className="font-semibold text-[#041B2D] uppercase">{order.paymentMethod}</div>
            <div className="text-[#35546B] capitalize">
              Status: {order.paymentStatus.replace('_', ' ')}
            </div>
            {order.paymentReference && (
              <div className="font-mono text-xs text-[#547287]">
                UTR Ref: {order.paymentReference}
              </div>
            )}
            {order.gatewayPaymentId && (
              <div className="font-mono text-xs text-[#0F766E]">
                Verified ID: {order.gatewayPaymentId}
              </div>
            )}
            <div className="text-base font-bold text-[#041B2D] pt-1 tabular-nums">
              Total: {formatINR(order.totalAmount)}
            </div>
          </div>
        </div>

        {order.hasLiveFish && (
          <div className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex items-start gap-3 text-xs text-[#115E59]">
            <Droplets className="w-5 h-5 shrink-0 mt-0.5 text-[#0D9488]" />
            <div className="space-y-1">
              <div className="font-semibold">Live Fish Acclimation Checklist</div>
              <p>
                Keep your tank lights off for 3 hours on arrival. Float the sealed oxygen bag for 20
                minutes to match temperature, drip-acclimate water for 15 minutes, and gently net
                the fish into the aquarium without pouring shipping bag water into your tank.
              </p>
            </div>
          </div>
        )}

        <div className="no-print flex flex-wrap items-center gap-3 pt-2">
          <a
            href={`https://wa.me/${waPhone}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Send WhatsApp Confirmation
          </a>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer"
          >
            View My Orders
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 rounded-lg border border-[#D4E4EE] text-[#041B2D] text-sm font-semibold hover:bg-[#F1F7FA] transition-colors cursor-pointer"
          >
            {t(lang, 'continueShopping')}
          </button>
        </div>
      </div>
    </div>
  );
}
