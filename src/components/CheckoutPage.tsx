import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatINR, t } from '../i18n.ts';
import { createOrder } from '../services/storeService.ts';
import type {
  CartItem,
  Coupon,
  DeliveryArea,
  Language,
  Order,
  PaymentMethod,
  SavedAddress,
  StoreSettings,
  UserProfile,
} from '../types.ts';

interface CheckoutPageProps {
  lang: Language;
  items: CartItem[];
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  deliveryAreas: DeliveryArea[];
  settings: StoreSettings;
  user: UserProfile | null;
  savedAddresses: SavedAddress[];
  onOpenAuth: () => void;
  onOrderCreated: (order: Order) => void;
  onBackToCart: () => void;
}

interface OnlineSession {
  sessionId: string;
  gatewayOrderId: string;
  amount: number;
  challengeToken: string;
  mode: string;
}

export function CheckoutPage({
  lang,
  items,
  appliedCoupon,
  deliveryAreas,
  settings,
  user,
  savedAddresses,
  onOpenAuth,
  onOrderCreated,
  onBackToCart,
}: CheckoutPageProps) {
  const enabledAreas = useMemo(
    () => deliveryAreas.filter((a) => a.isEnabled),
    [deliveryAreas],
  );

  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

  const [customerName, setCustomerName] = useState(defaultAddr?.fullName || user?.name || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || user?.phone || '');
  const [addressLine, setAddressLine] = useState(defaultAddr?.addressLine || '');
  const [selectedAreaId, setSelectedAreaId] = useState(enabledAreas[0]?.id || '');
  const [pincode, setPincode] = useState(
    defaultAddr?.pincode || enabledAreas[0]?.pincodes[0] || '',
  );
  const [instructions, setInstructions] = useState(defaultAddr?.instructions || '');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiReference, setUpiReference] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Server-backed Online Payment Gateway Modal state
  const [gatewayModal, setGatewayModal] = useState<OnlineSession | null>(null);
  const [gatewayInstrument, setGatewayInstrument] = useState<'card' | 'netbanking' | 'upi_intent'>('card');
  const [cardLast4, setCardLast4] = useState('4242');
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const hasLiveFish = items.some((i) => i.isLiveFish);

  const discountAmount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? Math.min(
          appliedCoupon.maxDiscount,
          Math.round((subtotal * appliedCoupon.discountValue) / 100),
        )
      : Math.min(subtotal, appliedCoupon.discountValue)
    : 0;

  // Local Delivery Validation strictly by enabled PIN code & Area
  const matchedAreaByPin = useMemo(() => {
    const cleanPin = pincode.trim();
    if (!cleanPin) return null;
    return enabledAreas.find((a) => a.pincodes.includes(cleanPin)) || null;
  }, [enabledAreas, pincode]);

  const activeArea = matchedAreaByPin;

  const isAreaServiceable = Boolean(activeArea);
  const liveFishBlockedGlobally = hasLiveFish && !settings.liveFishGlobalEnabled;
  const liveFishBlockedInArea = hasLiveFish && activeArea ? !activeArea.liveFishAllowed : false;
  const belowMinOrder = activeArea ? subtotal < activeArea.minOrderValue : false;

  const baseDeliveryCharge = activeArea
    ? subtotal >= activeArea.freeDeliveryThreshold
      ? 0
      : activeArea.deliveryCharge
    : 0;
  const liveFishDeliveryCharge =
    hasLiveFish && activeArea && activeArea.liveFishAllowed ? activeArea.liveFishCharge : 0;
  const deliveryCharge = baseDeliveryCharge + liveFishDeliveryCharge;
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryCharge);

  const codAllowed =
    settings.codEnabled &&
    totalAmount <= settings.codMaxOrder &&
    (!hasLiveFish || settings.codLiveFishAllowed);

  const canPlaceOrder =
    Boolean(user) &&
    items.length > 0 &&
    isAreaServiceable &&
    !liveFishBlockedGlobally &&
    !liveFishBlockedInArea &&
    !belowMinOrder;

  const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(
    settings.upiMerchantName || 'Aquarium World',
  )}&am=${totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Aquarium World Order')}`;

  const applySavedAddress = (addr: SavedAddress) => {
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setAddressLine(addr.addressLine);
    setPincode(addr.pincode);
    setInstructions(addr.instructions);
    const match = enabledAreas.find((a) => a.pincodes.includes(addr.pincode));
    if (match) setSelectedAreaId(match.id);
  };

  const handleAreaDropdownChange = (areaId: string) => {
    setSelectedAreaId(areaId);
    const area = enabledAreas.find((a) => a.id === areaId);
    if (area && area.pincodes.length > 0 && !area.pincodes.includes(pincode.trim())) {
      setPincode(area.pincodes[0]);
    }
  };

  const finalizeFirestoreOrder = async (opts: {
    method: PaymentMethod;
    paymentStatus: Order['paymentStatus'];
    orderStatus: Order['orderStatus'];
    paymentReference?: string;
    gatewayPaymentId?: string;
    serverVerificationHash?: string;
  }) => {
    if (!user || !activeArea) return;
    const orderNumber = `AW-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const created = await createOrder({
      orderNumber,
      userId: user.uid,
      customerName,
      customerEmail: user.email,
      phone,
      addressLine,
      areaId: activeArea.id,
      areaName: activeArea.name,
      pincode: pincode.trim(),
      instructions,
      items: items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId || '',
        variantLabel: i.variantLabel || '',
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        image: i.image,
        isLiveFish: i.isLiveFish,
      })),
      hasLiveFish,
      subtotal,
      discountAmount,
      couponCode: appliedCoupon?.code || '',
      deliveryCharge,
      totalAmount,
      paymentMethod: opts.method,
      paymentStatus: opts.paymentStatus,
      paymentReference: opts.paymentReference || '',
      gatewayPaymentId: opts.gatewayPaymentId || '',
      serverVerificationHash: opts.serverVerificationHash || '',
      orderStatus: opts.orderStatus,
      statusHistory: [
        {
          status: opts.orderStatus,
          note:
            opts.method === 'online'
              ? 'Online payment verified by server gateway.'
              : opts.method === 'upi'
                ? `UPI reference ${opts.paymentReference} submitted for admin verification.`
                : 'Cash on Delivery order placed for local dispatch.',
          timestamp: new Date().toISOString(),
        },
      ],
    });
    onOrderCreated(created);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      onOpenAuth();
      return;
    }
    if (!customerName.trim() || !phone.trim() || !addressLine.trim() || !pincode.trim()) {
      setErrorMsg('Please complete all required local delivery fields.');
      return;
    }
    if (!isAreaServiceable || !activeArea) {
      setErrorMsg(t(lang, 'localDeliveryNotServiceable'));
      return;
    }
    if (liveFishBlockedGlobally) {
      setErrorMsg(t(lang, 'liveFishPausedGlobal'));
      return;
    }
    if (liveFishBlockedInArea) {
      setErrorMsg(t(lang, 'liveFishUnavailableZone'));
      return;
    }
    if (belowMinOrder) {
      setErrorMsg(
        `Minimum order for ${activeArea.name} is ${formatINR(activeArea.minOrderValue)}.`,
      );
      return;
    }

    if (paymentMethod === 'cod' && !codAllowed) {
      setErrorMsg('Cash on Delivery is not eligible for this order.');
      return;
    }

    if (paymentMethod === 'upi') {
      if (upiReference.trim().length < 6) {
        setErrorMsg('Please enter your 12-digit UPI UTR / payment reference number after paying.');
        return;
      }
      setSubmitting(true);
      try {
        await finalizeFirestoreOrder({
          method: 'upi',
          paymentStatus: 'pending_verification',
          orderStatus: 'payment_pending',
          paymentReference: upiReference.trim(),
        });
      } catch {
        setErrorMsg('Unable to submit order. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (paymentMethod === 'cod') {
      setSubmitting(true);
      try {
        await finalizeFirestoreOrder({
          method: 'cod',
          paymentStatus: 'pending',
          orderStatus: 'order_placed',
        });
      } catch {
        setErrorMsg('Unable to place Cash on Delivery order.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // ONLINE PAYMENT: Create cryptographic server payment session first
    if (paymentMethod === 'online') {
      setSubmitting(true);
      try {
        const res = await fetch('/api/payments/create-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: totalAmount,
            customerEmail: user.email,
            customerName,
            itemsSummary: items.map((i) => `${i.name} x${i.quantity}`).join(', '),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.sessionId) {
          throw new Error(data.error || 'Could not start payment gateway session.');
        }
        setGatewayModal(data as OnlineSession);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Payment gateway unavailable.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleVerifyGatewayPayment = async () => {
    if (!gatewayModal) return;
    setVerifyingPayment(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: gatewayModal.sessionId,
          gatewayOrderId: gatewayModal.gatewayOrderId,
          challengeToken: gatewayModal.challengeToken,
          amount: gatewayModal.amount,
          paymentInstrument: `${gatewayInstrument}_${cardLast4.replace(/[^0-9]/g, '').slice(-4) || '0000'}`,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.verified) {
        throw new Error(result.error || 'Payment verification failed on server.');
      }

      await finalizeFirestoreOrder({
        method: 'online',
        paymentStatus: 'verified_online',
        orderStatus: 'payment_confirmed',
        gatewayPaymentId: result.gatewayPaymentId,
        serverVerificationHash: result.verificationHash,
      });
      setGatewayModal(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Online payment verification failed.');
      setGatewayModal(null);
    } finally {
      setVerifyingPayment(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between pb-6 border-b border-[#DCE9F1]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">
            {t(lang, 'checkoutTitle')}
          </h1>
          <p className="text-sm text-[#547287] mt-1">
            {lang === 'bn'
              ? 'অ্যাকোয়ারিয়াম ওয়ার্ল্ড শুধুমাত্র অনুমোদিত লোকাল এলাকায় ডেলিভারি করে।'
              : 'Aquarium World provides local delivery only. No national shipping is offered.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCart}
          className="text-sm font-semibold text-[#0284C7] hover:underline cursor-pointer"
        >
          {lang === 'bn' ? 'কার্টে ফিরে যান' : 'Back to Cart'}
        </button>
      </div>

      {!user && (
        <div className="mt-6 bg-[#EBF5FA] border border-[#BBDCEB] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#041B2D]">
              {lang === 'bn'
                ? 'অর্ডার করতে আপনার অ্যাকাউন্টে সাইন ইন করুন'
                : 'Sign in to place and track your local order'}
            </h2>
            <p className="text-xs text-[#43647A] mt-0.5">
              {lang === 'bn'
                ? 'লগইন করলে আপনার অর্ডার ট্র্যাকিং, সেভ করা ঠিকানা এবং পেমেন্ট হিস্ট্রি সুরক্ষিত থাকবে।'
                : 'Signing in securely links your order history, live tracking timeline, and saved local addresses.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t(lang, 'signIn')}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
        {/* Left Column: Local Delivery Form & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Address Quick-Fill */}
          {savedAddresses.length > 0 && (
            <div className="bg-white border border-[#DCE9F1] rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#041B2D]">
                {lang === 'bn' ? 'সংরক্ষিত ঠিকানা থেকে বেছে নিন' : 'Use a Saved Local Address'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="text-left p-3 rounded-lg border border-[#D4E4EE] hover:border-[#0284C7] transition-colors text-xs space-y-0.5 cursor-pointer"
                  >
                    <div className="font-semibold text-[#041B2D]">{addr.fullName}</div>
                    <div className="text-[#4F6D82] truncate">{addr.addressLine}</div>
                    <div className="font-mono text-[#0284C7]">
                      {addr.area} · {addr.pincode}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer Delivery Details */}
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#041B2D]">
              <MapPin className="w-5 h-5 text-[#0284C7]" />
              <h2 className="font-display text-lg font-semibold">
                {lang === 'bn' ? 'লোকাল ডেলিভারি তথ্য' : 'Local Delivery Details'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#456478]">
                  {lang === 'bn' ? 'গ্রাহকের নাম *' : 'Customer Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#456478]">
                  {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#456478]">
                {lang === 'bn' ? 'সম্পূর্ণ ঠিকানা *' : 'Full Street Address *'}
              </label>
              <textarea
                rows={2}
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Flat / House No., Street, Landmark"
                className="w-full p-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#456478]">
                  {lang === 'bn' ? 'এলাকা / লোকালিটি *' : 'Serviceable Area / Locality *'}
                </label>
                <select
                  value={selectedAreaId}
                  onChange={(e) => handleAreaDropdownChange(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
                >
                  {enabledAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {lang === 'bn' ? a.nameBn : a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#456478]">
                  {lang === 'bn' ? 'পিন কোড (PIN Code) *' : 'PIN Code *'}
                </label>
                <input
                  type="text"
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 700091"
                  maxLength={10}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>

            {/* REAL-TIME LOCAL DELIVERY VALIDATION FEEDBACK */}
            {pincode.trim().length >= 4 && (
              <div
                className={`rounded-lg p-3.5 text-xs leading-relaxed ${
                  !isAreaServiceable
                    ? 'bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239]'
                    : liveFishBlockedInArea || belowMinOrder
                      ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]'
                      : 'bg-[#F0FDFA] border border-[#99F6E4] text-[#115E59]'
                }`}
              >
                {!isAreaServiceable ? (
                  <p className="font-semibold flex items-center gap-2">
                    <XCircle className="w-4 h-4 shrink-0" />
                    Sorry! We currently do not provide delivery in your area.
                  </p>
                ) : liveFishBlockedInArea ? (
                  <p className="font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {t(lang, 'liveFishUnavailableZone')} {activeArea?.liveFishNotes}
                  </p>
                ) : belowMinOrder ? (
                  <p className="font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Minimum order value for {activeArea?.name} is{' '}
                    {formatINR(activeArea!.minOrderValue)}.
                  </p>
                ) : (
                  <div className="space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Local Delivery Verified: {activeArea?.name} ({activeArea?.estimatedTime})
                    </p>
                    {hasLiveFish && activeArea?.liveFishNotes && (
                      <p>{activeArea.liveFishNotes}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#456478]">
                {lang === 'bn' ? 'অতিরিক্ত নির্দেশনা (ঐচ্ছিক)' : 'Additional Delivery Instructions'}
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Call upon arrival, preferred time window..."
                className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>

          {/* PAYMENT METHOD SELECTION */}
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#041B2D]">
              {lang === 'bn' ? 'পেমেন্ট পদ্ধতি নির্বাচন করুন' : 'Select Payment Method'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                  paymentMethod === 'upi'
                    ? 'border-[#0284C7] bg-[#F0F9FF]'
                    : 'border-[#DCE9F1] hover:border-[#9EC6DC]'
                }`}
              >
                <QrCode className="w-5 h-5 text-[#0284C7]" />
                <div className="text-sm font-semibold text-[#041B2D]">{t(lang, 'upiPayment')}</div>
                <div className="text-[11px] text-[#547287]">Scan QR & submit UTR</div>
              </button>

              {settings.onlinePaymentEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('online')}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                    paymentMethod === 'online'
                      ? 'border-[#0284C7] bg-[#F0F9FF]'
                      : 'border-[#DCE9F1] hover:border-[#9EC6DC]'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-[#0284C7]" />
                  <div className="text-sm font-semibold text-[#041B2D]">
                    {t(lang, 'onlinePayment')}
                  </div>
                  <div className="text-[11px] text-[#547287]">Server-verified gateway</div>
                </button>
              )}

              <button
                type="button"
                disabled={!codAllowed}
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                  paymentMethod === 'cod'
                    ? 'border-[#0284C7] bg-[#F0F9FF]'
                    : 'border-[#DCE9F1] hover:border-[#9EC6DC]'
                }`}
              >
                <Banknote className="w-5 h-5 text-[#0D9488]" />
                <div className="text-sm font-semibold text-[#041B2D]">{t(lang, 'codPayment')}</div>
                <div className="text-[11px] text-[#547287]">
                  {codAllowed
                    ? `Up to ${formatINR(settings.codMaxOrder)}`
                    : !settings.codEnabled
                      ? 'Disabled by store'
                      : hasLiveFish && !settings.codLiveFishAllowed
                        ? 'Prepaid required for live fish'
                        : `Limit ${formatINR(settings.codMaxOrder)}`}
                </div>
              </button>
            </div>

            {/* UPI Details & Dynamic QR */}
            {paymentMethod === 'upi' && (
              <div className="rounded-xl bg-[#F8FBFD] border border-[#DCE9F1] p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-[#E1EEF5]">
                  {settings.upiQrUrl ? (
                    <img
                      src={settings.upiQrUrl}
                      alt="Aquarium World UPI QR"
                      referrerPolicy="no-referrer"
                      className="w-40 h-40 object-contain"
                    />
                  ) : (
                    <QRCodeSVG value={upiUri} size={156} fgColor="#041B2D" />
                  )}
                  <span className="mt-2 text-[11px] font-mono text-[#4F6D82]">
                    {settings.upiId}
                  </span>
                </div>
                <div className="sm:col-span-7 space-y-3">
                  <div className="text-sm font-semibold text-[#041B2D]">
                    Pay exact amount:{' '}
                    <span className="font-mono text-[#0284C7] tabular-nums">
                      {formatINR(totalAmount)}
                    </span>
                  </div>
                  <p className="text-xs text-[#547287] leading-relaxed">
                    Scan the QR code with GPay, PhonePe, Paytm, or BHIM UPI, or transfer to{' '}
                    <strong className="font-mono text-[#041B2D]">{settings.upiId}</strong>. Enter
                    your UTR / Transaction Reference below for admin verification.
                  </p>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#35546B]">
                      UPI Payment Reference / UTR Number *
                    </label>
                    <input
                      type="text"
                      value={upiReference}
                      onChange={(e) => setUpiReference(e.target.value)}
                      placeholder="e.g. 434512987654"
                      className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9DCE8] text-sm font-mono focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'online' && (
              <div className="rounded-xl bg-[#F8FBFD] border border-[#DCE9F1] p-4 flex items-start gap-3 text-xs text-[#35546B]">
                <ShieldCheck className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
                <p>
                  Payments are initialized and cryptographically verified on our server before your
                  order is marked confirmed. Supports Visa/Mastercard/RuPay Cards, NetBanking, and
                  Instant UPI.
                </p>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="rounded-xl bg-[#F8FBFD] border border-[#DCE9F1] p-4 text-xs text-[#35546B]">
                Pay <strong className="tabular-nums">{formatINR(totalAmount)}</strong> in cash or
                UPI directly to our local Aquarium World delivery rider at your doorstep.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Order Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#041B2D]">
            {lang === 'bn' ? 'অর্ডার বিবরণ' : 'Final Order Summary'}
          </h2>

          <ul className="divide-y divide-[#EDF4F8] max-h-64 overflow-y-auto">
            {items.map((item) => (
              <li
                key={`${item.productId}-${item.variantId || 'base'}`}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#041B2D] truncate">
                    {lang === 'bn' ? item.nameBn : item.name}
                  </div>
                  <div className="text-xs text-[#547287]">
                    Qty {item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ''}
                  </div>
                </div>
                <span className="font-semibold text-[#041B2D] tabular-nums shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 pt-4 border-t border-[#E6F0F6] text-sm">
            <div className="flex justify-between">
              <dt className="text-[#547287]">{t(lang, 'subtotal')}</dt>
              <dd className="font-medium text-[#041B2D] tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#0F766E]">
                <dt>
                  {t(lang, 'discount')} ({appliedCoupon?.code})
                </dt>
                <dd className="font-medium tabular-nums">-{formatINR(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#547287]">
                {t(lang, 'deliveryCharge')}
                {hasLiveFish && activeArea?.liveFishAllowed ? ' (+ Oxygen Live Transport)' : ''}
              </dt>
              <dd className="font-medium text-[#041B2D] tabular-nums">
                {deliveryCharge === 0 ? t(lang, 'freeDelivery') : formatINR(deliveryCharge)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6F0F6] text-lg font-bold text-[#041B2D]">
              <dt>{t(lang, 'total')}</dt>
              <dd className="tabular-nums">{formatINR(totalAmount)}</dd>
            </div>
          </dl>

          {errorMsg && (
            <div className="rounded-lg bg-[#FFF1F2] border border-[#FECDD3] p-3 text-xs font-medium text-[#9F1239]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!canPlaceOrder || submitting}
            className="w-full h-12 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {submitting
              ? 'Processing...'
              : paymentMethod === 'online'
                ? `${t(lang, 'payOnline')} · ${formatINR(totalAmount)}`
                : `${t(lang, 'placeOrder')} · ${formatINR(totalAmount)}`}
          </button>
        </div>
      </form>

      {/* SECURE SERVER-VERIFIED ONLINE PAYMENT GATEWAY MODAL */}
      {gatewayModal && (
        <div className="fixed inset-0 z-50 bg-[#041B2D]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#DCE9F1] overflow-hidden shadow-2xl">
            <div className="bg-[#041B2D] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#2DD4BF]" />
                <span className="font-display font-semibold text-base">
                  Aquarium World Secure Pay
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGatewayModal(null)}
                aria-label="Close payment modal"
                className="text-[#94BBD0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-baseline justify-between pb-4 border-b border-[#E6F0F6]">
                <div>
                  <div className="text-xs text-[#547287]">Gateway Order</div>
                  <div className="text-xs font-mono text-[#041B2D]">
                    {gatewayModal.gatewayOrderId}
                  </div>
                </div>
                <div className="text-2xl font-bold text-[#041B2D] tabular-nums">
                  {formatINR(gatewayModal.amount)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['card', 'Card'],
                    ['netbanking', 'NetBanking'],
                    ['upi_intent', 'Instant UPI'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGatewayInstrument(key)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                      gatewayInstrument === key
                        ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0284C7]'
                        : 'border-[#DCE9F1] text-[#456478]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#456478]">
                  {gatewayInstrument === 'card'
                    ? 'Test Card Last 4 Digits'
                    : gatewayInstrument === 'netbanking'
                      ? 'Bank Reference Code'
                      : 'UPI App Handle'}
                </label>
                <input
                  type="text"
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono"
                />
              </div>

              <button
                type="button"
                disabled={verifyingPayment}
                onClick={handleVerifyGatewayPayment}
                className="w-full h-11 rounded-lg bg-[#0EA5A4] text-white text-sm font-semibold hover:bg-[#0D9488] transition-colors cursor-pointer disabled:opacity-50"
              >
                {verifyingPayment
                  ? 'Verifying Signature on Server...'
                  : `Authorize & Verify ${formatINR(gatewayModal.amount)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
