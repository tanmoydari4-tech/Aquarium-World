export type Language = 'en' | 'bn';

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'order-success'
  | 'account'
  | 'track-order'
  | 'admin'
  | 'care-guide'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'refund';

export type OrderStatus =
  | 'order_placed'
  | 'payment_pending'
  | 'payment_confirmed'
  | 'processing'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'upi' | 'online' | 'cod';

export type PaymentStatus =
  | 'pending'
  | 'pending_verification'
  | 'verified_online'
  | 'confirmed'
  | 'failed'
  | 'refunded';

export interface ProductVariant {
  id: string;
  label: string;
  priceDelta: number;
  stock: number;
}

export interface FishDetails {
  size: string;
  careLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  tankSize: string;
  tempRange: string;
  compatibility: string;
  feeding: string;
  acclimationNotes: string;
}

export interface Product {
  id: string;
  name: string;
  nameBn: string;
  categoryId: string;
  subcategory: string;
  isLiveFish: boolean;
  originalPrice: number;
  discountPrice: number;
  description: string;
  descriptionBn: string;
  stock: number;
  isActive: boolean;
  fishAvailable: boolean;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  specialOffer: boolean;
  images: string[];
  visualKey?: string;
  specs: Record<string, string>;
  variants: ProductVariant[];
  fishDetails?: FishDetails;
  ratingAvg: number;
  reviewCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  imageUrl: string;
  subcategories: string[];
  displayOrder: number;
  isActive: boolean;
}

export interface DeliveryArea {
  id: string;
  name: string;
  nameBn: string;
  pincodes: string[];
  deliveryCharge: number;
  minOrderValue: number;
  freeDeliveryThreshold: number;
  liveFishAllowed: boolean;
  liveFishCharge: number;
  liveFishNotes: string;
  estimatedTime: string;
  isEnabled: boolean;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrder: number;
  maxDiscount: number;
  isActive: boolean;
  expiresAt: string;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  variantLabel?: string;
  name: string;
  nameBn: string;
  price: number;
  originalPrice: number;
  image: string;
  visualKey?: string;
  isLiveFish: boolean;
  quantity: number;
  maxStock: number;
}

export interface OrderItem {
  productId: string;
  variantId?: string;
  variantLabel?: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  isLiveFish: boolean;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  addressLine: string;
  areaId: string;
  areaName: string;
  pincode: string;
  instructions: string;
  items: OrderItem[];
  hasLiveFish: boolean;
  subtotal: number;
  discountAmount: number;
  couponCode: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  gatewayPaymentId: string;
  serverVerificationHash: string;
  orderStatus: OrderStatus;
  statusHistory: OrderStatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userLocation: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  ctaText: string;
  ctaTextBn: string;
  imageUrl: string;
  targetCategory: string;
  isActive: boolean;
  displayOrder: number;
}

export interface StoreSettings {
  shopName: string;
  tagline: string;
  taglineBn: string;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  storeAddress: string;
  announcementText: string;
  announcementTextBn: string;
  liveFishGlobalEnabled: boolean;
  liveFishGlobalNotice: string;
  liveFishGlobalNoticeBn: string;
  upiId: string;
  upiMerchantName: string;
  upiQrUrl: string;
  onlinePaymentEnabled: boolean;
  codEnabled: boolean;
  codMaxOrder: number;
  codLiveFishAllowed: boolean;
  defaultLanguage: Language;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  preferredLanguage: Language;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedAddress {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  addressLine: string;
  area: string;
  pincode: string;
  instructions: string;
  isDefault: boolean;
  createdAt?: string;
}
