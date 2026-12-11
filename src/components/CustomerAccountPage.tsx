import { useState } from 'react';
import {
  CreditCard,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Printer,
  Trash2,
  User,
} from 'lucide-react';
import { formatINR, ORDER_STATUS_LABELS, t } from '../i18n.ts';
import {
  deleteAddress,
  saveAddress,
  updateUserProfile,
} from '../services/storeService.ts';
import type {
  DeliveryArea,
  Language,
  Order,
  Product,
  SavedAddress,
  StoreSettings,
  UserProfile,
} from '../types.ts';
import { OrderTimeline } from './OrderTimeline.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CustomerAccountPageProps {
  lang: Language;
  user: UserProfile | null;
  orders: Order[];
  wishlistIds: string[];
  products: Product[];
  savedAddresses: SavedAddress[];
  deliveryAreas: DeliveryArea[];
  settings: StoreSettings;
  onSignIn: () => void;
  onSignOut: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
  onAddressesChanged: (addresses: SavedAddress[]) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

type AccountTab = 'orders' | 'profile' | 'wishlist' | 'addresses' | 'payments' | 'security';

export function CustomerAccountPage({
  lang,
  user,
  orders,
  wishlistIds,
  products,
  savedAddresses,
  deliveryAreas,
  settings,
  onSignIn,
  onSignOut,
  onProfileUpdated,
  onAddressesChanged,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
}: CustomerAccountPageProps) {
  const [tab, setTab] = useState<AccountTab>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(orders[0]?.id || null);

  // Profile Form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefLang, setPrefLang] = useState<Language>(user?.preferredLanguage || lang);
  const [profileSaved, setProfileSaved] = useState('');

  // Address Form
  const [addrName, setAddrName] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrLine, setAddrLine] = useState('');
  const [addrArea, setAddrArea] = useState(deliveryAreas[0]?.name || '');
  const [addrPin, setAddrPin] = useState(deliveryAreas[0]?.pincodes[0] || '');
  const [addrInst, setAddrInst] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#EBF5FA] text-[#0284C7] flex items-center justify-center mx-auto">
          <User className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#041B2D]">
          {lang === 'bn' ? 'আপনার অ্যাকোয়ারিয়াম অ্যাকাউন্ট' : 'Customer Account & Order Tracking'}
        </h1>
        <p className="text-sm text-[#547287]">
          {lang === 'bn'
            ? 'আপনার অর্ডার, পছন্দের তালিকা, সেভ করা ঠিকানা এবং পেমেন্ট হিস্ট্রি দেখতে Google দিয়ে সাইন ইন করুন।'
            : 'Sign in securely with Google to manage your profile, track local deliveries, save addresses, and view payment history.'}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer"
        >
          {lang === 'bn' ? 'Google দিয়ে সাইন ইন করুন' : 'Continue with Google'}
        </button>
      </div>
    );
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved('');
    await updateUserProfile(user.uid, { name, phone, preferredLanguage: prefLang });
    onProfileUpdated({ ...user, name, phone, preferredLanguage: prefLang });
    setProfileSaved(lang === 'bn' ? 'প্রোফাইল আপডেট হয়েছে।' : 'Profile updated successfully.');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLine.trim() || !addrPin.trim()) return;
    setSavingAddr(true);
    try {
      const created = await saveAddress(user.uid, {
        fullName: addrName || user.name,
        phone: addrPhone || user.phone || '0000000000',
        addressLine: addrLine,
        area: addrArea,
        pincode: addrPin,
        instructions: addrInst,
        isDefault: savedAddresses.length === 0,
      });
      onAddressesChanged([...savedAddresses, created]);
      setAddrLine('');
      setAddrInst('');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleRemoveAddress = async (id: string) => {
    await deleteAddress(user.uid, id);
    onAddressesChanged(savedAddresses.filter((a) => a.id !== id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE9F1]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">{user.name}</h1>
          <p className="text-sm text-[#547287]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D4E4EE] text-xs font-semibold text-[#35546B] hover:text-[#BE123C] hover:border-[#FECDD3] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {lang === 'bn' ? 'লগ আউট' : 'Sign Out'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3">
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-2 space-y-1">
            {(
              [
                ['orders', Package, lang === 'bn' ? 'আমার অর্ডার' : `My Orders (${orders.length})`],
                ['profile', User, lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile'],
                ['wishlist', Heart, lang === 'bn' ? 'পছন্দের তালিকা' : `Wishlist (${wishlistProducts.length})`],
                ['addresses', MapPin, lang === 'bn' ? 'সংরক্ষিত ঠিকানা' : 'Saved Addresses'],
                ['payments', CreditCard, lang === 'bn' ? 'পেমেন্ট হিস্ট্রি' : 'Payment History'],
                ['security', KeyRound, lang === 'bn' ? 'অ্যাকাউন্ট নিরাপত্তা' : 'Password & Security'],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  tab === key
                    ? 'bg-[#041B2D] text-white'
                    : 'text-[#35546B] hover:bg-[#F0F6FA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Tab Panel */}
        <div className="lg:col-span-9">
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="bg-white border border-[#DCE9F1] rounded-xl p-10 text-center text-sm text-[#547287]">
                  {lang === 'bn'
                    ? 'আপনার এখনো কোনো অর্ডার নেই।'
                    : 'You have not placed any local orders yet.'}
                </div>
              ) : (
                orders.map((order) => {
                  const isOpen = expandedOrderId === order.id;
                  return (
                    <div
                      key={order.id}
                      className="bg-white border border-[#DCE9F1] rounded-xl overflow-hidden"
                    >
                      <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3 text-sm">
                            <span className="font-mono font-bold text-[#041B2D]">
                              #{order.orderNumber}
                            </span>
                            <span className="text-xs font-semibold text-[#0284C7]">
                              {ORDER_STATUS_LABELS[order.orderStatus][lang]}
                            </span>
                          </div>
                          <div className="text-xs text-[#547287] tabular-nums">
                            {new Date(order.createdAt).toLocaleDateString()} · {order.items.length}{' '}
                            items · {order.areaName} ({order.pincode})
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-base font-bold text-[#041B2D] tabular-nums">
                            {formatINR(order.totalAmount)}
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isOpen ? null : order.id)}
                            className="px-3.5 py-2 rounded-lg border border-[#D4E4EE] text-xs font-semibold text-[#041B2D] hover:border-[#0284C7] cursor-pointer"
                          >
                            {isOpen ? 'Hide Details' : 'Track & Details'}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="px-5 pb-6 pt-4 border-t border-[#E6F0F6] space-y-5 bg-[#FAFDFE]">
                          <OrderTimeline
                            currentStatus={order.orderStatus}
                            history={order.statusHistory}
                            lang={lang}
                          />

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <div className="font-semibold text-[#041B2D]">Items</div>
                              {order.items.map((it, idx) => (
                                <div key={idx} className="flex justify-between text-[#35546B]">
                                  <span>
                                    {it.name} × {it.quantity}
                                  </span>
                                  <span className="tabular-nums">
                                    {formatINR(it.price * it.quantity)}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-1">
                              <div className="font-semibold text-[#041B2D]">Delivery & Payment</div>
                              <div className="text-[#35546B]">{order.addressLine}</div>
                              <div className="text-[#35546B] uppercase">
                                {order.paymentMethod} · {order.paymentStatus.replace('_', ' ')}
                              </div>
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="no-print mt-2 inline-flex items-center gap-1.5 text-[#0284C7] font-semibold hover:underline cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Print Invoice
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4 max-w-xl"
            >
              <h2 className="font-display text-lg font-semibold text-[#041B2D]">My Profile</h2>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#547287]">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#547287]">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#EDF4F8] border border-[#DCE9F1] text-sm text-[#5D7B90]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#547287]">Mobile Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#547287]">Preferred Language</label>
                <select
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as Language)}
                  className="w-full h-11 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা (Bengali)</option>
                </select>
              </div>
              {profileSaved && <p className="text-xs font-medium text-[#0D9488]">{profileSaved}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}

          {tab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div className="bg-white border border-[#DCE9F1] rounded-xl p-10 text-center text-sm text-[#547287]">
                  Your wishlist is empty. Tap the heart icon on any aquarium fish or tank to save it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {wishlistProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      lang={lang}
                      settings={settings}
                      isWishlisted
                      onToggleWishlist={onToggleWishlist}
                      onSelectProduct={onSelectProduct}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white border border-[#DCE9F1] rounded-xl p-5 flex items-start justify-between gap-3"
                  >
                    <div className="text-sm space-y-1">
                      <div className="font-semibold text-[#041B2D]">{addr.fullName}</div>
                      <div className="text-xs text-[#35546B]">{addr.addressLine}</div>
                      <div className="text-xs text-[#547287]">
                        {addr.area} · <span className="font-mono">{addr.pincode}</span>
                      </div>
                      <div className="text-xs font-mono text-[#547287]">{addr.phone}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAddress(addr.id)}
                      aria-label="Delete address"
                      className="p-2 text-[#648296] hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4"
              >
                <h3 className="font-display text-base font-semibold text-[#041B2D]">
                  Add Local Delivery Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    placeholder="Recipient Name"
                    className="h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={addrLine}
                  onChange={(e) => setAddrLine(e.target.value)}
                  placeholder="House / Flat, Street, Landmark"
                  className="w-full h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <select
                    value={addrArea}
                    onChange={(e) => setAddrArea(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
                  >
                    {deliveryAreas.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={addrPin}
                    onChange={(e) => setAddrPin(e.target.value)}
                    placeholder="PIN Code (e.g. 700091)"
                    className="h-10 px-3 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
                >
                  {savingAddr ? 'Saving...' : 'Save Local Address'}
                </button>
              </form>
            </div>
          )}

          {tab === 'payments' && (
            <div className="bg-white border border-[#DCE9F1] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F4F9FC] text-xs text-[#547287] border-b border-[#DCE9F1]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order #</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4F8]">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#547287]">
                        No payment records yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono font-medium text-[#041B2D]">
                          #{o.orderNumber}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#547287] tabular-nums">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 uppercase text-xs font-semibold">
                          {o.paymentMethod}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#547287]">
                          {o.gatewayPaymentId || o.paymentReference || '—'}
                        </td>
                        <td className="px-4 py-3 capitalize text-xs font-medium text-[#0F766E]">
                          {o.paymentStatus.replace('_', ' ')}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatINR(o.totalAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'security' && (
            <div className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-3 max-w-xl">
              <h2 className="font-display text-lg font-semibold text-[#041B2D]">
                Account Authentication & Password Security
              </h2>
              <p className="text-sm text-[#35546B] leading-relaxed">
                Your Aquarium World customer account is protected by Google OAuth Sign-In via
                Firebase Authentication ({user.email}). Passwords and two-factor verification are
                managed directly through your Google Account security settings.
              </p>
              <a
                href="https://myaccount.google.com/security"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7]"
              >
                Manage Google Account Security
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
