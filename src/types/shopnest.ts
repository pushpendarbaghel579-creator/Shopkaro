export type UserRole = 'customer' | 'seller' | 'admin';

export type OrderStatus =
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Return Requested';

export type PaymentMethod = 'UPI' | 'Card' | 'Net Banking' | 'COD';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'cod_due';

export type WorkspaceSection =
  | 'dashboard'
  | 'storefront'
  | 'products'
  | 'orders'
  | 'customers'
  | 'sellers'
  | 'promotions'
  | 'analytics'
  | 'finance'
  | 'complaints'
  | 'wishlist'
  | 'notifications'
  | 'settings';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  profilePhoto: string;
  address: string;
  city: string;
  pincode: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface SellerProfile {
  sellerId: string;
  ownerUid: string;
  shopName: string;
  contact: string;
  address: string;
  commissionRate: number;
  totalSales: number;
  earnings: number;
  payoutStatus: 'pending' | 'paid' | 'on_hold';
  verificationStatus: 'pending' | 'verified' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  categoryId: string;
  name: string;
  tint: string;
  accent: string;
  active: boolean;
  updatedAt: string;
}

export interface ProductReview {
  reviewId: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ProductItem {
  productId: string;
  sellerId: string;
  sellerUid: string;
  productName: string;
  category: string;
  brand: string;
  imageUrl: string;
  description: string;
  price: number;
  discount: number;
  stock: number;
  sizes: string[];
  colors: string[];
  rating: number;
  reviewCount: number;
  soldCount: number;
  status: 'active' | 'draft' | 'out_of_stock';
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}

export interface OrderRecord {
  orderId: string;
  userId: string;
  customerName: string;
  sellerId: string;
  sellerUid: string;
  productId: string;
  productName: string;
  productImage: string;
  category: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  deliveryAddress: string;
  deliveryPartner: string;
  trackingId: string;
  invoiceNumber: string;
  selectedSize: string;
  selectedColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRecord {
  txId: string;
  orderId: string;
  userId: string;
  sellerUid: string;
  amount: number;
  method: PaymentMethod;
  maskedRef: string;
  type: 'payment' | 'refund' | 'payout';
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  createdAt: string;
}

export interface PromotionItem {
  promoId: string;
  code: string;
  title: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
  ownerUid: string;
  expiresAt: string;
  createdAt: string;
}

export interface NotificationItem {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  kind: 'order' | 'payment' | 'shipping' | 'delivery' | 'offer' | 'alert';
  read: boolean;
  createdAt: string;
}

export interface ComplaintItem {
  complaintId: string;
  userId: string;
  customerName: string;
  orderId: string;
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  platformName: string;
  supportEmail: string;
  defaultCommissionRate: number;
  freeDeliveryThreshold: number;
  standardDeliveryCharge: number;
  codEnabled: boolean;
  upiEnabled: boolean;
  updatedAt: string;
}
