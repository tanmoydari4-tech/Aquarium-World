import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Fish,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { formatINR, ORDER_STATUS_LABELS } from '../i18n.ts';
import {
  deleteCouponByAdmin,
  deleteDeliveryAreaByAdmin,
  deleteProductByAdmin,
  deleteReviewByAdmin,
  listAllOrders,
  listAllReviewsByAdmin,
  listCustomersByAdmin,
  saveBannerByAdmin,
  saveCouponByAdmin,
  saveDeliveryAreaByAdmin,
  saveProductByAdmin,
  saveStoreSettingsByAdmin,
  seedStoreToFirestore,
  updateOrderByAdmin,
} from '../services/storeService.ts';
import type {
  Banner,
  Category,
  Coupon,
  DeliveryArea,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
  UserProfile,
} from '../types.ts';

interface AdminDashboardProps {
  user: UserProfile | null;
  isFirebaseAdmin: boolean;
  adminSession: { email: string; token: string } | null;
  onAdminSessionChange: (session: { email: string; token: string } | null) => void;
  isSeededInFirestore: boolean;
  categories: Category[];
  products: Product[];
  deliveryAreas: DeliveryArea[];
  coupons: Coupon[];
  banners: Banner[];
  settings: StoreSettings;
  onSignIn: () => void;
  onRefreshStore: () => Promise<void>;
  onLocalStorePatch: (patch: {
    products?: Product[];
    deliveryAreas?: DeliveryArea[];
    coupons?: Coupon[];
    banners?: Banner[];
    settings?: StoreSettings;
  }) => void;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'delivery'
  | 'customers'
  | 'coupons'
  | 'content'
  | 'settings';

export function AdminDashboard({
  user,
  isFirebaseAdmin,
  adminSession,
  onAdminSessionChange,
  isSeededInFirestore,
  categories,
  products,
  deliveryAreas,
  coupons,
  banners,
  settings,
  onSignIn,
  onRefreshStore,
  onLocalStorePatch,
}: AdminDashboardProps) {
  const isAuthorizedAdmin = isFirebaseAdmin || Boolean(adminSession);
  const activeAdminEmail = adminSession?.email || user?.email || 'tanmoydari4@gmail.com';

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [statusToast, setStatusToast] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Server-backed Admin Email + Password Login / First-Run Claim State
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [isPasswordConfigured, setIsPasswordConfigured] = useState(false);
  const [loginEmail, setLoginEmail] = useState('tanmoydari4@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Order filter & selected invoice
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Product Form Modal/Drawer state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Delivery Area editor
  const [editingArea, setEditingArea] = useState<DeliveryArea | null>(null);
  const [areaPincodesText, setAreaPincodesText] = useState('');

  // Coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponVal, setNewCouponVal] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(500);
  const [newCouponMax, setNewCouponMax] = useState(400);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [bannerDraft, setBannerDraft] = useState<Banner | null>(banners[0] || null);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (banners[0]) setBannerDraft(banners[0]);
  }, [banners]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setIsPasswordConfigured(Boolean(data?.configured));
        if (data?.adminEmail) setLoginEmail(data.adminEmail);
      })
      .catch(() => {
        if (active) setIsPasswordConfigured(false);
      })
      .finally(() => {
        if (active) setAuthStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const notify = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3200);
  };

  const loadAdminRecords = async () => {
    if (!isFirebaseAdmin) return;
    setLoadingAdminData(true);
    try {
      const [ord, cust, revs] = await Promise.all([
        listAllOrders(),
        listCustomersByAdmin(),
        listAllReviewsByAdmin(),
      ]);
      setOrders(ord);
      setCustomers(cust);
      setAllReviews(revs);
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (isFirebaseAdmin) {
      loadAdminRecords();
    }
  }, [isFirebaseAdmin]);

  const handleAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!isPasswordConfigured) {
      if (loginPassword.length < 8) {
        setLoginError('Password must be at least 8 characters long.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setLoginError('Passwords do not match.');
        return;
      }
    }

    setLoginSubmitting(true);
    try {
      const endpoint = isPasswordConfigured ? '/api/admin/login' : '/api/admin/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Authentication failed.');
        return;
      }
      setIsPasswordConfigured(true);
      setLoginPassword('');
      setConfirmPassword('');
      onAdminSessionChange({ email: data.email, token: data.token });
    } catch {
      setLoginError('Could not reach admin authentication server.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleAdminLogout = async () => {
    if (adminSession?.token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminSession.token}` },
      }).catch(() => {});
    }
    onAdminSessionChange(null);
  };

  // Separate Secure Admin Login Gate
  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DCE9F1] rounded-2xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#041B2D] text-[#5EEAD4] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#041B2D]">
              {authStatusLoading
                ? 'Aquarium World Admin'
                : isPasswordConfigured
                  ? 'Aquarium World Admin Login'
                  : 'First-Run Admin Password Setup'}
            </h1>
            <p className="text-xs text-[#547287] leading-relaxed">
              {isPasswordConfigured
                ? 'Sign in with your store administrator User ID and Password.'
                : 'Claim your store administrator password once below to lock the Admin Panel (or set ADMIN_PASSWORD in Settings → Secrets).'}
            </p>
          </div>

          <form onSubmit={handleAdminPasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#456478]">Admin User ID (Email)</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="tanmoydari4@gmail.com"
                className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#456478]">
                {isPasswordConfigured ? 'Admin Password' : 'Choose Admin Password (min 8 chars)'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            {!isPasswordConfigured && !authStatusLoading && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#456478]">
                  Confirm Admin Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter admin password"
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            )}

            {loginError && (
              <div className="rounded-lg bg-[#FFF1F2] border border-[#FECDD3] p-3 text-xs font-medium text-[#9F1239]">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginSubmitting || authStatusLoading}
              className="w-full h-11 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] transition-colors cursor-pointer disabled:opacity-50"
            >
              {loginSubmitting
                ? 'Verifying...'
                : isPasswordConfigured
                  ? 'Sign In to Admin Panel'
                  : 'Save Password & Enter Admin Panel'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E6F0F6] space-y-2.5 text-center">
            <p className="text-[11px] text-[#5D7B90]">
              Or authenticate directly with your store owner Google account for cloud database sync
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="w-full h-10 rounded-lg border border-[#D4E4EE] text-[#041B2D] text-xs font-semibold hover:bg-[#F0F6FA] transition-colors cursor-pointer"
            >
              Continue with Google ({user ? 'Switch Account' : 'tanmoydari4@gmail.com'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Metrics
  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter(
    (o) =>
      o.orderStatus === 'order_placed' ||
      o.orderStatus === 'payment_pending' ||
      o.orderStatus === 'processing',
  ).length;
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'delivered').length;
  const lowStockProducts = products.filter((p) => p.stock <= 5);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.orderStatus === orderFilter);
  }, [orders, orderFilter]);

  const handleSeedDatabase = async () => {
    if (!isFirebaseAdmin) {
      onSignIn();
      return;
    }
    setSeeding(true);
    try {
      await seedStoreToFirestore();
      await onRefreshStore();
      await loadAdminRecords();
      notify('Starter catalog, local delivery zones, coupons, and settings synced to Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const openNewProductEditor = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: `prod_${Date.now().toString(36)}`,
      name: '',
      nameBn: '',
      categoryId: categories[0]?.id || 'live-fish',
      subcategory: categories[0]?.subcategories[0] || 'Betta Fish',
      isLiveFish: true,
      originalPrice: 500,
      discountPrice: 400,
      description: '',
      descriptionBn: '',
      stock: 10,
      isActive: true,
      fishAvailable: true,
      featured: false,
      bestSeller: false,
      newArrival: true,
      specialOffer: false,
      images: [],
      specs: {},
      variants: [],
      fishDetails: {
        size: '5 cm',
        careLevel: 'Beginner',
        tankSize: 'Minimum 20 Litres',
        tempRange: '24°C – 28°C',
        compatibility: 'Peaceful community',
        feeding: 'High-protein pellets twice daily',
        acclimationNotes: 'Float bag 20 mins and drip acclimate.',
      },
      ratingAvg: 5,
      reviewCount: 0,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    if (isFirebaseAdmin) {
      await saveProductByAdmin(editingProduct, isNewProduct);
      await onRefreshStore();
    } else {
      const next = isNewProduct
        ? [editingProduct, ...products]
        : products.map((p) => (p.id === editingProduct.id ? editingProduct : p));
      onLocalStorePatch({ products: next });
    }
    setEditingProduct(null);
    notify('Product saved successfully.');
  };

  const handleDeleteProduct = async (id: string) => {
    if (isFirebaseAdmin) {
      await deleteProductByAdmin(id);
      await onRefreshStore();
    } else {
      onLocalStorePatch({ products: products.filter((p) => p.id !== id) });
    }
    notify('Product deleted.');
  };

  const handleQuickToggleProduct = async (prod: Product, field: 'isActive' | 'fishAvailable') => {
    const updated = { ...prod, [field]: !prod[field] };
    if (isFirebaseAdmin) {
      await saveProductByAdmin(updated, false);
      await onRefreshStore();
    } else {
      onLocalStorePatch({
        products: products.map((p) => (p.id === prod.id ? updated : p)),
      });
    }
    notify('Product availability updated.');
  };

  const handleUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    const history = [
      ...order.statusHistory,
      {
        status: nextStatus,
        note: `Updated to ${ORDER_STATUS_LABELS[nextStatus].en} by Admin.`,
        timestamp: new Date().toISOString(),
      },
    ];
    await updateOrderByAdmin(order.id, { orderStatus: nextStatus, statusHistory: history });
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, orderStatus: nextStatus, statusHistory: history } : o,
      ),
    );
    if (selectedOrder?.id === order.id) {
      setSelectedOrder({ ...order, orderStatus: nextStatus, statusHistory: history });
    }
    notify(`Order #${order.orderNumber} updated to ${ORDER_STATUS_LABELS[nextStatus].en}.`);
  };

  const handleConfirmPayment = async (order: Order) => {
    const history = [
      ...order.statusHistory,
      {
        status: 'payment_confirmed' as OrderStatus,
        note: 'Payment verified and confirmed by store admin.',
        timestamp: new Date().toISOString(),
      },
    ];
    await updateOrderByAdmin(order.id, {
      paymentStatus: 'confirmed',
      orderStatus: order.orderStatus === 'payment_pending' ? 'payment_confirmed' : order.orderStatus,
      statusHistory: history,
    });
    await loadAdminRecords();
    notify(`Payment confirmed for #${order.orderNumber}.`);
  };

  const openAreaEditor = (area?: DeliveryArea) => {
    if (area) {
      setEditingArea(area);
      setAreaPincodesText(area.pincodes.join(', '));
    } else {
      setEditingArea({
        id: `area_${Date.now().toString(36)}`,
        name: '',
        nameBn: '',
        pincodes: [],
        deliveryCharge: 60,
        minOrderValue: 300,
        freeDeliveryThreshold: 1500,
        liveFishAllowed: true,
        liveFishCharge: 75,
        liveFishNotes: 'Oxygen-packed doorstep delivery within 4 hours.',
        estimatedTime: '3–5 hours',
        isEnabled: true,
      });
      setAreaPincodesText('');
    }
  };

  const handleSaveArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArea || !editingArea.name.trim()) return;
    const pincodes = areaPincodesText
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^[0-9]{4,10}$/.test(s))
      .slice(0, 50);
    const updatedArea = { ...editingArea, pincodes };
    if (isFirebaseAdmin) {
      await saveDeliveryAreaByAdmin(updatedArea);
      await onRefreshStore();
    } else {
      const exists = deliveryAreas.some((a) => a.id === updatedArea.id);
      onLocalStorePatch({
        deliveryAreas: exists
          ? deliveryAreas.map((a) => (a.id === updatedArea.id ? updatedArea : a))
          : [...deliveryAreas, updatedArea],
      });
    }
    setEditingArea(null);
    notify('Local delivery zone saved.');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    const id = `coupon_${newCouponCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const newCoupon: Coupon = {
      id,
      code: newCouponCode.trim().toUpperCase(),
      discountType: newCouponType,
      discountValue: Number(newCouponVal),
      minOrder: Number(newCouponMin),
      maxDiscount: Number(newCouponMax),
      isActive: true,
      expiresAt: '2027-12-31',
    };
    if (isFirebaseAdmin) {
      await saveCouponByAdmin(newCoupon);
      await onRefreshStore();
    } else {
      onLocalStorePatch({ coupons: [...coupons, newCoupon] });
    }
    setNewCouponCode('');
    notify('Coupon created.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFirebaseAdmin) {
      await saveStoreSettingsByAdmin(settingsDraft);
      await onRefreshStore();
    } else {
      onLocalStorePatch({ settings: settingsDraft });
    }
    notify('Store & payment settings updated.');
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerDraft) return;
    if (isFirebaseAdmin) {
      await saveBannerByAdmin(bannerDraft);
      await onRefreshStore();
    } else {
      onLocalStorePatch({
        banners: banners.map((b) => (b.id === bannerDraft.id ? bannerDraft : b)),
      });
    }
    notify('Homepage hero banner updated.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DCE9F1] no-print">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488]">
            Aquarium World Control Center
          </p>
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">Admin Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!isFirebaseAdmin && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#0284C7] text-[#0284C7] text-xs font-semibold hover:bg-[#F0F9FF] cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Connect Cloud Sync (Google)
            </button>
          )}
          {isFirebaseAdmin && !isSeededInFirestore && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDatabase}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0EA5A4] text-white text-xs font-semibold hover:bg-[#0D9488] cursor-pointer disabled:opacity-50"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Syncing to Firestore...' : 'Initialize Store Data in Database'}
            </button>
          )}
          <span className="text-xs text-[#547287] font-mono">{activeAdminEmail}</span>
          {adminSession && (
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-3 py-1.5 rounded-lg border border-[#D4E4EE] text-xs font-semibold text-[#35546B] hover:text-[#BE123C] hover:border-[#FECDD3] cursor-pointer"
            >
              Lock Admin
            </button>
          )}
        </div>
      </div>

      {statusToast && (
        <div className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 text-sm font-medium text-[#115E59] flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusToast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#EBF3F8] rounded-xl overflow-x-auto no-print">
        {(
          [
            ['overview', BarChart3, 'Overview'],
            ['products', Package, `Products (${products.length})`],
            ['orders', ShoppingBag, `Orders (${orders.length})`],
            ['delivery', MapPin, `Local Delivery (${deliveryAreas.length})`],
            ['customers', Users, `Customers (${customers.length})`],
            ['coupons', Tag, `Coupons (${coupons.length})`],
            ['content', ImageIcon, 'Banners & Reviews'],
            ['settings', Settings, 'Store & Payments'],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === key
                ? 'bg-white text-[#041B2D] shadow-xs'
                : 'text-[#446378] hover:text-[#041B2D]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {[
              { label: 'Total Revenue', val: formatINR(totalRevenue) },
              { label: 'Total Orders', val: String(orders.length) },
              { label: 'Customers', val: String(customers.length) },
              { label: 'Products', val: String(products.length) },
              { label: 'Pending Orders', val: String(pendingOrders) },
              { label: 'Delivered', val: String(deliveredOrders) },
              { label: 'Low Stock', val: String(lowStockProducts.length) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-[#DCE9F1] rounded-xl p-4 space-y-1"
              >
                <div className="text-[11px] font-medium text-[#547287]">{kpi.label}</div>
                <div className="font-display text-xl font-bold text-[#041B2D] tabular-nums">
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Live Fish Quick Control */}
            <div className="lg:col-span-5 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#041B2D]">
                <Fish className="w-5 h-5 text-[#0284C7]" />
                <h2 className="font-display text-lg font-semibold">Live Fish Safety Switch</h2>
              </div>
              <p className="text-xs text-[#547287] leading-relaxed">
                Pause all live fish ordering store-wide during extreme summer heatwaves or local
                transport disruptions. Tanks and dry goods remain available.
              </p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-semibold text-[#041B2D]">
                  Live Fish Sales:{' '}
                  <span
                    className={
                      settingsDraft.liveFishGlobalEnabled ? 'text-[#0D9488]' : 'text-[#BE123C]'
                    }
                  >
                    {settingsDraft.liveFishGlobalEnabled ? 'Active' : 'Paused'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const updated = {
                      ...settingsDraft,
                      liveFishGlobalEnabled: !settingsDraft.liveFishGlobalEnabled,
                    };
                    setSettingsDraft(updated);
                    if (isFirebaseAdmin) {
                      await saveStoreSettingsByAdmin(updated);
                      await onRefreshStore();
                    } else {
                      onLocalStorePatch({ settings: updated });
                    }
                    notify(
                      updated.liveFishGlobalEnabled
                        ? 'Live fish sales re-enabled.'
                        : 'Live fish sales temporarily paused.',
                    );
                  }}
                  className="px-4 py-2 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
                >
                  {settingsDraft.liveFishGlobalEnabled
                    ? 'Pause Live Fish Sales'
                    : 'Enable Live Fish Sales'}
                </button>
              </div>
            </div>

            {/* Low Stock Alert Table */}
            <div className="lg:col-span-7 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#041B2D]">
                <AlertTriangle className="w-5 h-5 text-[#D97706]" />
                <h2 className="font-display text-lg font-semibold">
                  Low Stock Products ({lowStockProducts.length})
                </h2>
              </div>
              {lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#547287]">All aquarium products have healthy stock levels.</p>
              ) : (
                <div className="divide-y divide-[#EDF4F8] text-sm">
                  {lowStockProducts.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="font-medium text-[#041B2D] truncate">{p.name}</span>
                      <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums shrink-0">
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#041B2D]">
              Catalog & Live Fish Inventory
            </h2>
            <button
              type="button"
              onClick={openNewProductEditor}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Product
            </button>
          </div>

          {editingProduct && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-[#0284C7] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#041B2D]">
                  {isNewProduct ? 'Add New Aquarium Product' : `Edit: ${editingProduct.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="text-xs text-[#547287] hover:text-[#041B2D] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Product Name (EN) *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Product Name (Bengali) *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.nameBn}
                    onChange={(e) => setEditingProduct({ ...editingProduct, nameBn: e.target.value })}
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Category</label>
                  <select
                    value={editingProduct.categoryId}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setEditingProduct({
                        ...editingProduct,
                        categoryId: e.target.value,
                        subcategory: cat?.subcategories[0] || '',
                        isLiveFish: e.target.value === 'live-fish',
                      });
                    }}
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Subcategory</label>
                  <input
                    type="text"
                    value={editingProduct.subcategory}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, subcategory: e.target.value })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Original Price (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProduct.originalPrice}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Discount Price (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProduct.discountPrice}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        discountPrice: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#547287]">
                    Image URLs (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.images.join(', ')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        images: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 6),
                      })
                    }
                    placeholder="/src/assets/images/..."
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Description (EN)</label>
                  <textarea
                    rows={2}
                    value={editingProduct.description}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full p-2.5 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Description (Bengali)</label>
                  <textarea
                    rows={2}
                    value={editingProduct.descriptionBn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, descriptionBn: e.target.value })
                    }
                    className="w-full p-2.5 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
              </div>

              {editingProduct.isLiveFish && editingProduct.fishDetails && (
                <div className="p-4 rounded-xl bg-[#F4F9FC] border border-[#DCE9F1] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-[#456478]">Fish Size</label>
                    <input
                      type="text"
                      value={editingProduct.fishDetails.size}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          fishDetails: { ...editingProduct.fishDetails!, size: e.target.value },
                        })
                      }
                      className="w-full h-9 px-2.5 mt-1 rounded bg-white border border-[#D4E4EE]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#456478]">Tank Size</label>
                    <input
                      type="text"
                      value={editingProduct.fishDetails.tankSize}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          fishDetails: { ...editingProduct.fishDetails!, tankSize: e.target.value },
                        })
                      }
                      className="w-full h-9 px-2.5 mt-1 rounded bg-white border border-[#D4E4EE]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#456478]">Water Temperature</label>
                    <input
                      type="text"
                      value={editingProduct.fishDetails.tempRange}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          fishDetails: {
                            ...editingProduct.fishDetails!,
                            tempRange: e.target.value,
                          },
                        })
                      }
                      className="w-full h-9 px-2.5 mt-1 rounded bg-white border border-[#D4E4EE]"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-5 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.isActive}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isActive: e.target.checked })
                    }
                  />
                  Enabled on Storefront
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.fishAvailable}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, fishAvailable: e.target.checked })
                    }
                  />
                  Live Fish Available
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.bestSeller}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, bestSeller: e.target.checked })
                    }
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.specialOffer}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, specialOffer: e.target.checked })
                    }
                  />
                  Special Offer
                </label>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
              >
                Save Product
              </button>
            </form>
          )}

          <div className="bg-white border border-[#DCE9F1] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F9FC] text-xs text-[#547287] border-b border-[#DCE9F1]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF4F8]">
                {products.map((prod) => (
                  <tr key={prod.id}>
                    <td className="px-4 py-3 font-medium text-[#041B2D]">{prod.name}</td>
                    <td className="px-4 py-3 text-xs text-[#547287]">{prod.subcategory}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {formatINR(prod.discountPrice)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{prod.stock}</td>
                    <td className="px-4 py-3 text-xs space-x-2">
                      <button
                        type="button"
                        onClick={() => handleQuickToggleProduct(prod, 'isActive')}
                        className={`font-semibold cursor-pointer ${
                          prod.isActive ? 'text-[#0D9488]' : 'text-[#BE123C]'
                        }`}
                      >
                        {prod.isActive ? 'Active' : 'Disabled'}
                      </button>
                      {prod.isLiveFish && (
                        <button
                          type="button"
                          onClick={() => handleQuickToggleProduct(prod, 'fishAvailable')}
                          className={`font-semibold cursor-pointer ${
                            prod.fishAvailable ? 'text-[#0284C7]' : 'text-[#B45309]'
                          }`}
                        >
                          · {prod.fishAvailable ? 'Fish Ready' : 'Fish Paused'}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewProduct(false);
                          setEditingProduct(prod);
                        }}
                        className="font-semibold text-[#0284C7] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="font-semibold text-[#BE123C] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <h2 className="font-display text-xl font-semibold text-[#041B2D]">
              Local Order Dispatch & Payment Verification
            </h2>
            <select
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white border border-[#D4E4EE] text-xs font-medium"
            >
              <option value="all">All Order Statuses</option>
              {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_LABELS[st].en}
                </option>
              ))}
            </select>
          </div>

          {loadingAdminData ? (
            <div className="bg-white border border-[#DCE9F1] rounded-xl p-8 text-center text-sm text-[#547287]">
              Loading live orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#DCE9F1] rounded-xl p-10 text-center text-sm text-[#547287]">
              No customer orders match this filter yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#DCE9F1] rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono font-bold text-[#041B2D]">
                          #{order.orderNumber}
                        </span>
                        <span className="text-xs font-semibold text-[#0284C7]">
                          {ORDER_STATUS_LABELS[order.orderStatus].en}
                        </span>
                        <span className="text-xs text-[#547287] uppercase">
                          · {order.paymentMethod} ({order.paymentStatus.replace('_', ' ')})
                        </span>
                      </div>
                      <div className="text-xs text-[#35546B]">
                        {order.customerName} ({order.phone}) · {order.addressLine}, {order.areaName}{' '}
                        <span className="font-mono">{order.pincode}</span>
                      </div>
                      {order.paymentReference && (
                        <div className="text-xs font-mono text-[#0D9488]">
                          UPI UTR: {order.paymentReference}
                        </div>
                      )}
                      {order.gatewayPaymentId && (
                        <div className="text-xs font-mono text-[#0F766E]">
                          Server-Verified Gateway ID: {order.gatewayPaymentId}
                        </div>
                      )}
                    </div>

                    <div className="text-right space-y-2">
                      <div className="text-lg font-bold text-[#041B2D] tabular-nums">
                        {formatINR(order.totalAmount)}
                      </div>
                      <div className="flex flex-wrap justify-end gap-2 no-print">
                        {order.paymentStatus !== 'confirmed' &&
                          order.paymentStatus !== 'verified_online' && (
                            <button
                              type="button"
                              onClick={() => handleConfirmPayment(order)}
                              className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] cursor-pointer"
                            >
                              Confirm Payment
                            </button>
                          )}
                        <select
                          value={order.orderStatus}
                          onChange={(e) =>
                            handleUpdateOrderStatus(order, e.target.value as OrderStatus)
                          }
                          className="h-8 px-2.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-xs font-medium"
                        >
                          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st].en}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(order);
                            setTimeout(() => window.print(), 100);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4E4EE] text-xs font-semibold text-[#041B2D] hover:border-[#0284C7] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Invoice
                        </button>
                        <a
                          href={`https://wa.me/${order.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                            `Aquarium World Update: Your order #${order.orderNumber} is now ${ORDER_STATUS_LABELS[order.orderStatus].en}.`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#99F6E4] text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Notify
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EDF4F8] text-xs text-[#547287] flex flex-wrap gap-x-5 gap-y-1">
                    {order.items.map((it, idx) => (
                      <span key={idx}>
                        {it.name} × {it.quantity} ({formatINR(it.price * it.quantity)})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LOCAL DELIVERY AREAS TAB */}
      {tab === 'delivery' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#041B2D]">
                Local Delivery Zones & PIN Codes
              </h2>
              <p className="text-xs text-[#547287]">
                Only customers in enabled zones can place orders. Live fish rules can be controlled
                per zone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAreaEditor()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Delivery Area
            </button>
          </div>

          {editingArea && (
            <form
              onSubmit={handleSaveArea}
              className="bg-white border border-[#0284C7] rounded-xl p-6 space-y-4 text-sm"
            >
              <h3 className="font-display text-base font-semibold text-[#041B2D]">
                Configure Local Delivery Area
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Area Name (EN) *</label>
                  <input
                    type="text"
                    required
                    value={editingArea.name}
                    onChange={(e) => setEditingArea({ ...editingArea, name: e.target.value })}
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Area Name (Bengali)</label>
                  <input
                    type="text"
                    value={editingArea.nameBn}
                    onChange={(e) => setEditingArea({ ...editingArea, nameBn: e.target.value })}
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">
                  Serviceable PIN Codes (comma separated) *
                </label>
                <input
                  type="text"
                  required
                  value={areaPincodesText}
                  onChange={(e) => setAreaPincodesText(e.target.value)}
                  placeholder="700091, 700064, 700156"
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Delivery Charge (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingArea.deliveryCharge}
                    onChange={(e) =>
                      setEditingArea({ ...editingArea, deliveryCharge: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Min Order (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingArea.minOrderValue}
                    onChange={(e) =>
                      setEditingArea({ ...editingArea, minOrderValue: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Free Delivery Above (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingArea.freeDeliveryThreshold}
                    onChange={(e) =>
                      setEditingArea({
                        ...editingArea,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#547287]">Live Fish Surcharge (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingArea.liveFishCharge}
                    onChange={(e) =>
                      setEditingArea({ ...editingArea, liveFishCharge: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingArea.isEnabled}
                    onChange={(e) =>
                      setEditingArea({ ...editingArea, isEnabled: e.target.checked })
                    }
                  />
                  Enable Local Delivery Zone
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingArea.liveFishAllowed}
                    onChange={(e) =>
                      setEditingArea({ ...editingArea, liveFishAllowed: e.target.checked })
                    }
                  />
                  Allow Live Fish Transport in this Zone
                </label>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
                >
                  Save Zone
                </button>
                <button
                  type="button"
                  onClick={() => setEditingArea(null)}
                  className="px-4 py-2 rounded-lg border border-[#D4E4EE] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deliveryAreas.map((area) => (
              <div
                key={area.id}
                className="bg-white border border-[#DCE9F1] rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[#041B2D]">{area.name}</h3>
                    <div className="text-xs text-[#547287] mt-0.5">
                      {area.isEnabled ? 'Enabled' : 'Disabled'} ·{' '}
                      {area.liveFishAllowed ? 'Live Fish Allowed' : 'No Live Fish'} ·{' '}
                      {area.estimatedTime}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => openAreaEditor(area)}
                      className="font-semibold text-[#0284C7] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (isFirebaseAdmin) {
                          await deleteDeliveryAreaByAdmin(area.id);
                          await onRefreshStore();
                        } else {
                          onLocalStorePatch({
                            deliveryAreas: deliveryAreas.filter((a) => a.id !== area.id),
                          });
                        }
                        notify('Delivery area removed.');
                      }}
                      className="text-[#BE123C] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="text-xs text-[#35546B] tabular-nums">
                  Charge: {formatINR(area.deliveryCharge)} · Min Order:{' '}
                  {formatINR(area.minOrderValue)} · Free Above:{' '}
                  {formatINR(area.freeDeliveryThreshold)} · Live Fish:{' '}
                  {area.liveFishAllowed ? `+${formatINR(area.liveFishCharge)}` : 'Restricted'}
                </div>
                <div className="text-[11px] font-mono text-[#547287] break-words">
                  PINs: {area.pincodes.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="bg-white border border-[#DCE9F1] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F9FC] text-xs text-[#547287] border-b border-[#DCE9F1]">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold text-right">Orders</th>
                <th className="px-4 py-3 font-semibold text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF4F8]">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#547287]">
                    No registered customers yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const cOrders = orders.filter((o) => o.userId === c.uid);
                  const spend = cOrders.reduce((s, o) => s + o.totalAmount, 0);
                  return (
                    <tr key={c.uid}>
                      <td className="px-4 py-3 font-medium text-[#041B2D]">{c.name}</td>
                      <td className="px-4 py-3 text-xs text-[#547287]">{c.email}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#547287]">
                        {c.phone || '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {cOrders.length}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatINR(spend)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* COUPONS TAB */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-5 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4 text-sm"
          >
            <h2 className="font-display text-lg font-semibold text-[#041B2D]">Create Coupon</h2>
            <div>
              <label className="text-xs font-semibold text-[#547287]">Coupon Code *</label>
              <input
                type="text"
                required
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                placeholder="FESTIVE20"
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#547287]">Type</label>
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat')}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Value</label>
                <input
                  type="number"
                  min={1}
                  value={newCouponVal}
                  onChange={(e) => setNewCouponVal(Number(e.target.value))}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#547287]">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(Number(e.target.value))}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Max Discount (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={newCouponMax}
                  onChange={(e) => setNewCouponMax(Number(e.target.value))}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
            >
              Add Coupon
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#DCE9F1] rounded-xl divide-y divide-[#EDF4F8]">
            {coupons.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono font-bold text-[#041B2D]">{c.code}</div>
                  <div className="text-xs text-[#547287]">
                    {c.discountType === 'percent'
                      ? `${c.discountValue}% off (max ${formatINR(c.maxDiscount)})`
                      : `${formatINR(c.discountValue)} flat off`}{' '}
                    · Min order {formatINR(c.minOrder)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (isFirebaseAdmin) {
                      await deleteCouponByAdmin(c.id);
                      await onRefreshStore();
                    } else {
                      onLocalStorePatch({
                        coupons: coupons.filter((item) => item.id !== c.id),
                      });
                    }
                    notify('Coupon deleted.');
                  }}
                  className="p-2 text-[#648296] hover:text-[#BE123C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BANNERS & REVIEWS TAB */}
      {tab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {bannerDraft && (
            <form
              onSubmit={handleSaveBanner}
              className="lg:col-span-6 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4 text-sm"
            >
              <h2 className="font-display text-lg font-semibold text-[#041B2D]">
                Homepage Hero Banner Management
              </h2>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Hero Headline (EN)</label>
                <input
                  type="text"
                  value={bannerDraft.title}
                  onChange={(e) => setBannerDraft({ ...bannerDraft, title: e.target.value })}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Hero Headline (Bengali)</label>
                <input
                  type="text"
                  value={bannerDraft.titleBn}
                  onChange={(e) => setBannerDraft({ ...bannerDraft, titleBn: e.target.value })}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Subtitle (EN)</label>
                <textarea
                  rows={2}
                  value={bannerDraft.subtitle}
                  onChange={(e) => setBannerDraft({ ...bannerDraft, subtitle: e.target.value })}
                  className="w-full p-2.5 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#547287]">Banner Image Path / URL</label>
                <input
                  type="text"
                  value={bannerDraft.imageUrl}
                  onChange={(e) => setBannerDraft({ ...bannerDraft, imageUrl: e.target.value })}
                  className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
              >
                Update Homepage Banner
              </button>
            </form>
          )}

          <div className="lg:col-span-6 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#041B2D]">
              Customer Reviews ({allReviews.length})
            </h2>
            <div className="divide-y divide-[#EDF4F8] max-h-[420px] overflow-y-auto">
              {allReviews.map((r) => (
                <div key={r.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-[#041B2D] flex items-center gap-1.5">
                      <span>{r.userName}</span>
                      <span className="inline-flex items-center text-[#0EA5A4]">
                        <Star className="w-3 h-3 fill-current" /> {r.rating}
                      </span>
                    </div>
                    <p className="text-[#456478]">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteReviewByAdmin(r.id);
                      await loadAdminRecords();
                      await onRefreshStore();
                      notify('Review removed.');
                    }}
                    className="p-1.5 text-[#648296] hover:text-[#BE123C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STORE & PAYMENT SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-6 text-sm"
        >
          <h2 className="font-display text-xl font-semibold text-[#041B2D]">
            Payment, UPI QR, WhatsApp & Store Settings
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#547287]">UPI ID *</label>
              <input
                type="text"
                required
                value={settingsDraft.upiId}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, upiId: e.target.value })}
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">
                Custom UPI QR Image URL (optional; dynamic QR auto-generates if blank)
              </label>
              <input
                type="text"
                value={settingsDraft.upiQrUrl}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, upiQrUrl: e.target.value })}
                placeholder="https://..."
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">WhatsApp Support Number</label>
              <input
                type="text"
                value={settingsDraft.whatsappNumber}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">Support Email</label>
              <input
                type="email"
                value={settingsDraft.supportEmail}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">Store Address</label>
              <input
                type="text"
                value={settingsDraft.storeAddress}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, storeAddress: e.target.value })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">COD Maximum Order (₹)</label>
              <input
                type="number"
                min={0}
                value={settingsDraft.codMaxOrder}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, codMaxOrder: Number(e.target.value) })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">Top Announcement (EN)</label>
              <input
                type="text"
                value={settingsDraft.announcementText}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#547287]">Default Website Language</label>
              <select
                value={settingsDraft.defaultLanguage}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    defaultLanguage: e.target.value as 'en' | 'bn',
                  })
                }
                className="w-full h-10 px-3 mt-1 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE]"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা (Bengali)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs pt-2 border-t border-[#EDF4F8]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsDraft.onlinePaymentEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, onlinePaymentEnabled: e.target.checked })
                }
              />
              Enable Online Payment Gateway
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsDraft.codEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })
                }
              />
              Enable Cash on Delivery (COD)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsDraft.codLiveFishAllowed}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, codLiveFishAllowed: e.target.checked })
                }
              />
              Allow COD on Live Fish Orders
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsDraft.liveFishGlobalEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, liveFishGlobalEnabled: e.target.checked })
                }
              />
              Enable Live Fish Sales Globally
            </label>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#041B2D] text-white text-xs font-semibold hover:bg-[#0284C7] cursor-pointer"
          >
            Save Store & Payment Settings
          </button>
        </form>
      )}
    </div>
  );
}
