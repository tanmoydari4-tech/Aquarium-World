import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_DELIVERY_AREAS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from '../data/seedData.ts';
import type {
  Banner,
  Category,
  Coupon,
  DeliveryArea,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
  SavedAddress,
  StoreSettings,
  UserProfile,
} from '../types.ts';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export interface StoreBootstrapData {
  categories: Category[];
  products: Product[];
  deliveryAreas: DeliveryArea[];
  coupons: Coupon[];
  reviews: Review[];
  banners: Banner[];
  settings: StoreSettings;
  isSeededInFirestore: boolean;
}

export async function loadStoreData(): Promise<StoreBootstrapData> {
  try {
    const settingsSnap = await getDoc(doc(db, 'store_settings', 'main'));
    if (!settingsSnap.exists()) {
      return {
        categories: SEED_CATEGORIES,
        products: SEED_PRODUCTS,
        deliveryAreas: SEED_DELIVERY_AREAS,
        coupons: SEED_COUPONS,
        reviews: SEED_REVIEWS,
        banners: SEED_BANNERS,
        settings: SEED_SETTINGS,
        isSeededInFirestore: false,
      };
    }

    const [catSnap, prodSnap, areaSnap, couponSnap, revSnap, bannerSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), orderBy('displayOrder', 'asc'), limit(30))),
      getDocs(query(collection(db, 'products'), limit(120))),
      getDocs(query(collection(db, 'delivery_areas'), limit(50))),
      getDocs(query(collection(db, 'coupons'), limit(40))),
      getDocs(query(collection(db, 'reviews'), where('isApproved', '==', true), limit(100))),
      getDocs(query(collection(db, 'banners'), orderBy('displayOrder', 'asc'), limit(10))),
    ]);

    const settingsRaw = settingsSnap.data();
    const settings: StoreSettings = {
      ...SEED_SETTINGS,
      ...settingsRaw,
      updatedAt: tsToIso(settingsRaw.updatedAt),
    } as StoreSettings;

    const categories: Category[] = catSnap.empty
      ? SEED_CATEGORIES
      : catSnap.docs.map((d) => ({ ...(d.data() as Category), id: d.id }));

    const products: Product[] = prodSnap.empty
      ? SEED_PRODUCTS
      : prodSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as Product),
            id: d.id,
            createdAt: tsToIso(data.createdAt),
            updatedAt: tsToIso(data.updatedAt),
          };
        });

    const deliveryAreas: DeliveryArea[] = areaSnap.empty
      ? SEED_DELIVERY_AREAS
      : areaSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as DeliveryArea),
            id: d.id,
            updatedAt: tsToIso(data.updatedAt),
          };
        });

    const coupons: Coupon[] = couponSnap.empty
      ? SEED_COUPONS
      : couponSnap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }));

    const reviews: Review[] = revSnap.empty
      ? SEED_REVIEWS
      : revSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as Review),
            id: d.id,
            createdAt: tsToIso(data.createdAt),
          };
        });

    const banners: Banner[] = bannerSnap.empty
      ? SEED_BANNERS
      : bannerSnap.docs.map((d) => ({ ...(d.data() as Banner), id: d.id }));

    return {
      categories,
      products,
      deliveryAreas,
      coupons,
      reviews,
      banners,
      settings,
      isSeededInFirestore: true,
    };
  } catch (error) {
    console.warn('Falling back to local catalog due to Firestore read error:', error);
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      deliveryAreas: SEED_DELIVERY_AREAS,
      coupons: SEED_COUPONS,
      reviews: SEED_REVIEWS,
      banners: SEED_BANNERS,
      settings: SEED_SETTINGS,
      isSeededInFirestore: false,
    };
  }
}

export async function seedStoreToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    const { updatedAt: _su, ...settingsBody } = SEED_SETTINGS;
    batch.set(doc(db, 'store_settings', 'main'), {
      ...settingsBody,
      updatedAt: serverTimestamp(),
    });

    for (const cat of SEED_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), cat);
    }
    for (const prod of SEED_PRODUCTS) {
      const { createdAt: _c, updatedAt: _u, ...prodBody } = prod;
      batch.set(doc(db, 'products', prod.id), {
        ...prodBody,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const area of SEED_DELIVERY_AREAS) {
      const { updatedAt: _au, ...areaBody } = area;
      batch.set(doc(db, 'delivery_areas', area.id), {
        ...areaBody,
        updatedAt: serverTimestamp(),
      });
    }
    for (const coupon of SEED_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.id), coupon);
    }
    for (const banner of SEED_BANNERS) {
      batch.set(doc(db, 'banners', banner.id), banner);
    }
    for (const rev of SEED_REVIEWS) {
      const { createdAt: _rc, id: revId, ...revBody } = rev;
      batch.set(doc(db, 'reviews', revId), {
        ...revBody,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store_settings/main');
  }
}

export async function checkIsAdmin(uid: string, email: string | null | undefined): Promise<boolean> {
  if (email && email.toLowerCase() === 'tanmoydari4@gmail.com') {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfile(
  uid: string,
  name: string,
  email: string,
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  try {
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      const payload = {
        uid,
        name: name.slice(0, 120) || 'Aquarist',
        email: email.slice(0, 160),
        phone: '',
        preferredLanguage: 'en' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      return {
        uid,
        name: payload.name,
        email: payload.email,
        phone: '',
        preferredLanguage: 'en',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    const data = existing.data();
    return {
      uid,
      name: (data.name as string) || name,
      email: (data.email as string) || email,
      phone: (data.phone as string) || '',
      preferredLanguage: (data.preferredLanguage as 'en' | 'bn') || 'en',
      createdAt: tsToIso(data.createdAt),
      updatedAt: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { name: string; phone: string; preferredLanguage: 'en' | 'bn' },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: updates.name.trim().slice(0, 120),
      phone: updates.phone.trim().slice(0, 24),
      preferredLanguage: updates.preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function listAddresses(uid: string): Promise<SavedAddress[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as SavedAddress),
        id: d.id,
        createdAt: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/addresses`);
  }
}

export async function saveAddress(
  uid: string,
  address: Omit<SavedAddress, 'id' | 'userId' | 'createdAt'>,
): Promise<SavedAddress> {
  try {
    const payload = {
      userId: uid,
      fullName: address.fullName.trim().slice(0, 120),
      phone: address.phone.trim().slice(0, 24),
      addressLine: address.addressLine.trim().slice(0, 300),
      area: address.area.trim().slice(0, 120),
      pincode: address.pincode.trim().slice(0, 12),
      instructions: address.instructions.trim().slice(0, 300),
      isDefault: Boolean(address.isDefault),
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', uid, 'addresses'), payload);
    return {
      ...payload,
      id: ref.id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/addresses`);
  }
}

export async function deleteAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

export async function listWishlist(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'wishlist'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/wishlist`);
  }
}

export async function toggleWishlistItem(
  uid: string,
  productId: string,
  currentlySaved: boolean,
): Promise<void> {
  const ref = doc(db, 'users', uid, 'wishlist', productId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        userId: uid,
        productId,
        addedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/wishlist/${productId}`);
  }
}

export async function createOrder(
  orderInput: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Order> {
  try {
    const payload = {
      ...orderInput,
      customerName: orderInput.customerName.trim().slice(0, 120),
      customerEmail: orderInput.customerEmail.trim().slice(0, 160),
      phone: orderInput.phone.trim().slice(0, 24),
      addressLine: orderInput.addressLine.trim().slice(0, 300),
      areaName: orderInput.areaName.trim().slice(0, 120),
      pincode: orderInput.pincode.trim().slice(0, 12),
      instructions: orderInput.instructions.trim().slice(0, 400),
      paymentReference: orderInput.paymentReference.trim().slice(0, 120),
      gatewayPaymentId: orderInput.gatewayPaymentId.trim().slice(0, 120),
      serverVerificationHash: orderInput.serverVerificationHash.trim().slice(0, 120),
      couponCode: orderInput.couponCode.trim().slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'orders'), payload);
    return {
      ...orderInput,
      id: ref.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'orders');
  }
}

export async function listMyOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...(data as Order),
          id: d.id,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function listAllOrders(): Promise<Order[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), limit(150)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...(data as Order),
          id: d.id,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderByAdmin(
  orderId: string,
  updates: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
    statusHistory?: Order['statusHistory'];
  },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function submitReview(
  review: Omit<Review, 'id' | 'createdAt' | 'isApproved'>,
): Promise<Review> {
  try {
    const payload = {
      productId: review.productId,
      userId: review.userId,
      userName: review.userName.trim().slice(0, 120),
      userLocation: review.userLocation.trim().slice(0, 100),
      rating: Math.min(5, Math.max(1, Math.round(review.rating))),
      comment: review.comment.trim().slice(0, 1000),
      isApproved: true,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'reviews'), payload);
    return {
      ...payload,
      id: ref.id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}

export async function saveProductByAdmin(product: Product, isNew: boolean): Promise<void> {
  const { createdAt: _c, updatedAt: _u, ...body } = product;
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), {
        ...body,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        doc(db, 'products', product.id),
        {
          ...body,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function deleteProductByAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveDeliveryAreaByAdmin(area: DeliveryArea): Promise<void> {
  const { updatedAt: _u, ...body } = area;
  try {
    await setDoc(doc(db, 'delivery_areas', area.id), {
      ...body,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `delivery_areas/${area.id}`);
  }
}

export async function deleteDeliveryAreaByAdmin(areaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'delivery_areas', areaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `delivery_areas/${areaId}`);
  }
}

export async function saveCouponByAdmin(coupon: Coupon): Promise<void> {
  try {
    await setDoc(doc(db, 'coupons', coupon.id), {
      ...coupon,
      code: coupon.code.trim().toUpperCase().slice(0, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${coupon.id}`);
  }
}

export async function deleteCouponByAdmin(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
  }
}

export async function saveStoreSettingsByAdmin(settings: StoreSettings): Promise<void> {
  const { updatedAt: _u, ...body } = settings;
  try {
    await setDoc(doc(db, 'store_settings', 'main'), {
      ...body,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store_settings/main');
  }
}

export async function saveBannerByAdmin(banner: Banner): Promise<void> {
  try {
    await setDoc(doc(db, 'banners', banner.id), banner);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banners/${banner.id}`);
  }
}

export async function listCustomersByAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        name: (data.name as string) || 'Customer',
        email: (data.email as string) || '',
        phone: (data.phone as string) || '',
        preferredLanguage: (data.preferredLanguage as 'en' | 'bn') || 'en',
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function listAllReviewsByAdmin(): Promise<Review[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(150)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Review),
        id: d.id,
        createdAt: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function deleteReviewByAdmin(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  try {
    await addDoc(collection(db, 'newsletter_subscribers'), {
      email: email.trim().toLowerCase().slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'newsletter_subscribers');
  }
}

export async function submitContactMessage(msg: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'contact_messages'), {
      name: msg.name.trim().slice(0, 120),
      email: msg.email.trim().slice(0, 160),
      phone: msg.phone.trim().slice(0, 24),
      message: msg.message.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contact_messages');
  }
}
