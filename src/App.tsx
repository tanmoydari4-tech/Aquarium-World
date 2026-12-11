import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { MessageCircle } from 'lucide-react';
import { auth, logOut, signInWithGoogle } from './lib/firebase.ts';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_DELIVERY_AREAS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from './data/seedData.ts';
import {
  checkIsAdmin,
  listAddresses,
  listMyOrders,
  listWishlist,
  loadStoreData,
  syncUserProfile,
  toggleWishlistItem,
} from './services/storeService.ts';
import type {
  AppView,
  Banner,
  CartItem,
  Category,
  Coupon,
  DeliveryArea,
  Language,
  Order,
  Product,
  ProductVariant,
  Review,
  SavedAddress,
  StoreSettings,
  UserProfile,
} from './types.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { CatalogPage } from './components/CatalogPage.tsx';
import { ProductDetailPage } from './components/ProductDetailPage.tsx';
import { CartPage } from './components/CartPage.tsx';
import { CheckoutPage } from './components/CheckoutPage.tsx';
import { OrderSuccessPage } from './components/OrderSuccessPage.tsx';
import { CustomerAccountPage } from './components/CustomerAccountPage.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { InfoPages } from './components/InfoPages.tsx';

const CART_STORAGE_KEY = 'aquarium_world_cart_v1';

function loadSavedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<AppView>('home');
  const [catalogCategory, setCatalogCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  // Storefront Data (loaded from Firestore with rich starter fallback)
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>(SEED_DELIVERY_AREAS);
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [banners, setBanners] = useState<Banner[]>(SEED_BANNERS);
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [isSeededInFirestore, setIsSeededInFirestore] = useState(false);

  // Cart & Coupon State
  const [cart, setCart] = useState<CartItem[]>(loadSavedCart);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // Authenticated Customer & Admin State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [adminSession, setAdminSession] = useState<{ email: string; token: string } | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [toast, setToast] = useState('');

  const isAdmin = isFirebaseAdmin || Boolean(adminSession);

  const handleLocalStorePatch = useCallback(
    (patch: {
      products?: Product[];
      deliveryAreas?: DeliveryArea[];
      coupons?: Coupon[];
      banners?: Banner[];
      settings?: StoreSettings;
    }) => {
      if (patch.products) setProducts(patch.products);
      if (patch.deliveryAreas) setDeliveryAreas(patch.deliveryAreas);
      if (patch.coupons) setCoupons(patch.coupons);
      if (patch.banners) setBanners(patch.banners);
      if (patch.settings) setSettings(patch.settings);
    },
    [],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const refreshStore = useCallback(async () => {
    const data = await loadStoreData();
    setCategories(data.categories);
    setProducts(data.products);
    setDeliveryAreas(data.deliveryAreas);
    setCoupons(data.coupons);
    setReviews(data.reviews);
    setBanners(data.banners);
    setSettings(data.settings);
    setIsSeededInFirestore(data.isSeededInFirestore);
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUserProfile(null);
        setIsFirebaseAdmin(false);
        setWishlistIds([]);
        setSavedAddresses([]);
        setMyOrders([]);
        return;
      }

      try {
        const [profile, adminFlag, wish, addrs, orders] = await Promise.all([
          syncUserProfile(
            fbUser.uid,
            fbUser.displayName || 'Aquarist',
            fbUser.email || '',
          ),
          checkIsAdmin(fbUser.uid, fbUser.email),
          listWishlist(fbUser.uid),
          listAddresses(fbUser.uid),
          listMyOrders(fbUser.uid),
        ]);
        setUserProfile(profile);
        setIsFirebaseAdmin(adminFlag);
        setWishlistIds(wish);
        setSavedAddresses(addrs);
        setMyOrders(orders);
      } catch (err) {
        console.error('Auth state hydration error:', err);
      }
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast(lang === 'bn' ? 'সফলভাবে সাইন ইন হয়েছে' : 'Signed in to Aquarium World');
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    if (view === 'admin') setView('home');
    showToast(lang === 'bn' ? 'সাইন আউট সম্পন্ন' : 'Signed out');
  };

  const navigate = (nextView: AppView, opts?: { category?: string }) => {
    if (opts?.category !== undefined) {
      setCatalogCategory(opts.category);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    variant?: ProductVariant,
    qty = 1,
  ) => {
    const activeVariant = variant || product.variants[0];
    const unitPrice = product.discountPrice + (activeVariant?.priceDelta || 0);
    const maxStock = activeVariant ? activeVariant.stock : product.stock;
    if (maxStock <= 0) return;

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variantId === activeVariant?.id,
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          quantity: Math.min(maxStock, copy[idx].quantity + qty),
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: activeVariant?.id,
          variantLabel: activeVariant?.label,
          name: product.name,
          nameBn: product.nameBn,
          price: unitPrice,
          originalPrice: product.originalPrice + (activeVariant?.priceDelta || 0),
          image: product.images[0] || '',
          visualKey: product.visualKey,
          isLiveFish: product.isLiveFish,
          quantity: qty,
          maxStock,
        },
      ];
    });
    showToast(
      lang === 'bn'
        ? `${product.nameBn} কার্টে যোগ করা হয়েছে`
        : `Added ${product.name} to cart`,
    );
  };

  const handleBuyNow = (product: Product, variant?: ProductVariant, qty = 1) => {
    handleAddToCart(product, variant, qty);
    navigate('checkout');
  };

  const handleUpdateQty = (
    productId: string,
    variantId: string | undefined,
    qty: number,
  ) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: qty }
          : item,
      ),
    );
  };

  const handleRemoveItem = (productId: string, variantId: string | undefined) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    );
  };

  const handleToggleWishlist = async (productId: string) => {
    const currentlySaved = wishlistIds.includes(productId);
    if (!userProfile) {
      setWishlistIds((prev) =>
        currentlySaved ? prev.filter((id) => id !== productId) : [...prev, productId],
      );
      showToast(currentlySaved ? 'Removed from wishlist' : 'Saved to wishlist');
      return;
    }
    setWishlistIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
    await toggleWishlistItem(userProfile.uid, productId, currentlySaved);
  };

  const handleOrderCreated = (order: Order) => {
    setLastOrder(order);
    setMyOrders((prev) => [order, ...prev]);
    setCart([]);
    setAppliedCoupon(null);
    navigate('order-success');
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const waClean = settings.whatsappNumber.replace(/[^0-9]/g, '');

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F6FAFC] text-[#072034]">
        <Navbar
          lang={lang}
          onToggleLang={setLang}
          currentView={view}
          onNavigate={navigate}
          cartCount={cartCount}
          wishlistCount={wishlistIds.length}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => navigate('catalog', { category: 'all' })}
          userName={userProfile?.name || null}
          isAdmin={isAdmin}
          onOpenAuth={handleSignIn}
          settings={settings}
        />

        <main className="flex-1">
          {view === 'home' && (
            <HomePage
              lang={lang}
              settings={settings}
              banners={banners}
              categories={categories}
              products={products}
              deliveryAreas={deliveryAreas}
              reviews={reviews}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(p) => handleAddToCart(p)}
              onNavigate={navigate}
            />
          )}

          {view === 'catalog' && (
            <CatalogPage
              key={catalogCategory}
              lang={lang}
              settings={settings}
              categories={categories}
              products={products}
              initialCategory={catalogCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(p) => handleAddToCart(p)}
            />
          )}

          {view === 'product' && selectedProduct && (
            <ProductDetailPage
              key={selectedProduct.id}
              product={
                products.find((p) => p.id === selectedProduct.id) || selectedProduct
              }
              allProducts={products}
              reviews={reviews}
              deliveryAreas={deliveryAreas}
              lang={lang}
              settings={settings}
              isWishlisted={wishlistIds.includes(selectedProduct.id)}
              user={userProfile ? { uid: userProfile.uid, name: userProfile.name } : null}
              onOpenAuth={handleSignIn}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onSelectProduct={handleSelectProduct}
              onBack={() => navigate('catalog')}
              onReviewAdded={(rev) => setReviews((prev) => [rev, ...prev])}
            />
          )}

          {view === 'cart' && (
            <CartPage
              lang={lang}
              items={cart}
              coupons={coupons}
              appliedCoupon={appliedCoupon}
              settings={settings}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onApplyCoupon={setAppliedCoupon}
              onNavigate={navigate}
            />
          )}

          {view === 'checkout' && (
            <CheckoutPage
              lang={lang}
              items={cart}
              coupons={coupons}
              appliedCoupon={appliedCoupon}
              deliveryAreas={deliveryAreas}
              settings={settings}
              user={userProfile}
              savedAddresses={savedAddresses}
              onOpenAuth={handleSignIn}
              onOrderCreated={handleOrderCreated}
              onBackToCart={() => navigate('cart')}
            />
          )}

          {view === 'order-success' && lastOrder && (
            <OrderSuccessPage
              order={lastOrder}
              lang={lang}
              settings={settings}
              onNavigate={(v) => navigate(v)}
            />
          )}

          {view === 'account' && (
            <CustomerAccountPage
              lang={lang}
              user={userProfile}
              orders={myOrders}
              wishlistIds={wishlistIds}
              products={products}
              savedAddresses={savedAddresses}
              deliveryAreas={deliveryAreas}
              settings={settings}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onProfileUpdated={setUserProfile}
              onAddressesChanged={setSavedAddresses}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(p) => handleAddToCart(p)}
            />
          )}

          {view === 'admin' && (
            <AdminDashboard
              user={userProfile}
              isFirebaseAdmin={isFirebaseAdmin}
              adminSession={adminSession}
              onAdminSessionChange={setAdminSession}
              isSeededInFirestore={isSeededInFirestore}
              categories={categories}
              products={products}
              deliveryAreas={deliveryAreas}
              coupons={coupons}
              banners={banners}
              settings={settings}
              onSignIn={handleSignIn}
              onRefreshStore={refreshStore}
              onLocalStorePatch={handleLocalStorePatch}
            />
          )}

          {(view === 'track-order' ||
            view === 'care-guide' ||
            view === 'about' ||
            view === 'contact' ||
            view === 'privacy' ||
            view === 'terms' ||
            view === 'refund') && (
            <InfoPages
              view={view}
              lang={lang}
              settings={settings}
              deliveryAreas={deliveryAreas}
              myOrders={myOrders}
              isSignedIn={Boolean(userProfile)}
              onSignIn={handleSignIn}
            />
          )}
        </main>

        <Footer lang={lang} settings={settings} onNavigate={navigate} />

        {/* Subtle Floating Toast Feedback */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-20 right-5 z-50 bg-[#041B2D] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-white/15 no-print"
          >
            {toast}
          </div>
        )}

        {/* Compact WhatsApp Aquarist Support Button */}
        <a
          href={`https://wa.me/${waClean}?text=${encodeURIComponent(
            'Hi Aquarium World! I have a question about fish or local delivery.',
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Support"
          className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-[#0D9488] text-white shadow-lg flex items-center justify-center hover:bg-[#0F766E] transition-transform hover:scale-105 no-print"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      </div>
    </ErrorBoundary>
  );
}
