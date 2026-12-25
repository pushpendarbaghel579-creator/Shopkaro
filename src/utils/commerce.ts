import {
  CategoryItem,
  OrderRecord,
  OrderStatus,
  ProductItem,
  PromotionItem,
} from '../types/shopnest';

export type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'rating' | 'newest';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

export function getDiscountedPrice(price: number, discountPercent: number): number {
  const safePrice = Math.max(0, Number.isFinite(price) ? price : 0);
  const safeDiscount = Math.min(90, Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0));
  return Math.round(safePrice * (1 - safeDiscount / 100));
}

export function calculateDeliveryCharge(
  subtotal: number,
  freeThreshold: number,
  standardCharge: number,
): number {
  if (subtotal <= 0) return 0;
  return subtotal >= freeThreshold ? 0 : Math.max(0, standardCharge);
}

export function calculateCouponDiscount(
  subtotal: number,
  promo: Pick<PromotionItem, 'active' | 'discountPercent' | 'minOrderAmount'> | null,
): number {
  if (!promo || !promo.active || subtotal < promo.minOrderAmount) return 0;
  return Math.round((subtotal * Math.min(80, Math.max(0, promo.discountPercent))) / 100);
}

export function calculateCartTotals(
  items: { price: number; discount: number; quantity: number }[],
  promo: Pick<PromotionItem, 'active' | 'discountPercent' | 'minOrderAmount'> | null,
  freeThreshold: number,
  standardCharge: number,
): {
  subtotal: number;
  productDiscount: number;
  couponDiscount: number;
  deliveryCharge: number;
  total: number;
} {
  let gross = 0;
  let subtotal = 0;
  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity));
    const unitFinal = getDiscountedPrice(item.price, item.discount);
    gross += Math.max(0, item.price) * qty;
    subtotal += unitFinal * qty;
  }
  const productDiscount = Math.max(0, gross - subtotal);
  const couponDiscount = calculateCouponDiscount(subtotal, promo);
  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const deliveryCharge = calculateDeliveryCharge(afterCoupon, freeThreshold, standardCharge);
  return {
    subtotal,
    productDiscount,
    couponDiscount,
    deliveryCharge,
    total: afterCoupon + deliveryCharge,
  };
}

export function calculateCommission(saleAmount: number, commissionRatePercent: number): {
  commission: number;
  sellerEarnings: number;
} {
  const safeSale = Math.max(0, saleAmount);
  const safeRate = Math.min(50, Math.max(0, commissionRatePercent));
  const commission = Math.round((safeSale * safeRate) / 100);
  return {
    commission,
    sellerEarnings: Math.max(0, safeSale - commission),
  };
}

export function filterAndSortProducts(
  products: ProductItem[],
  options: {
    search?: string;
    category?: string;
    maxPrice?: number;
    minRating?: number;
    inStockOnly?: boolean;
    sort?: SortOption;
  },
): ProductItem[] {
  const q = (options.search || '').trim().toLowerCase();
  const cat = (options.category || 'All').trim();
  const maxPrice = options.maxPrice ?? Infinity;
  const minRating = options.minRating ?? 0;

  const filtered = products.filter((p) => {
    if (cat && cat !== 'All' && p.category !== cat) return false;
    if (options.inStockOnly && p.stock <= 0) return false;
    const finalPrice = getDiscountedPrice(p.price, p.discount);
    if (finalPrice > maxPrice) return false;
    if ((p.rating || 0) < minRating) return false;
    if (q) {
      const hay = `${p.productName} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sort) {
    case 'price_asc':
      sorted.sort((a, b) => getDiscountedPrice(a.price, a.discount) - getDiscountedPrice(b.price, b.discount));
      break;
    case 'price_desc':
      sorted.sort((a, b) => getDiscountedPrice(b.price, b.discount) - getDiscountedPrice(a.price, a.discount));
      break;
    case 'rating':
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'popular':
    default:
      sorted.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
      break;
  }
  return sorted;
}

export function canTransitionOrderStatus(
  role: 'customer' | 'seller' | 'admin',
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  if (role === 'admin') return true;
  if (current === next) return false;
  if (role === 'seller') {
    if (current === 'Processing') return next === 'Shipped' || next === 'Cancelled';
    if (current === 'Shipped') return next === 'Delivered';
    if (current === 'Return Requested') return next === 'Cancelled';
    return false;
  }
  if (role === 'customer') {
    if (current === 'Processing') return next === 'Cancelled';
    if (current === 'Delivered') return next === 'Return Requested';
    return false;
  }
  return false;
}

export function computeCategoryStats(
  categories: CategoryItem[],
  products: ProductItem[],
  orders: OrderRecord[],
): Array<{
  categoryId: string;
  name: string;
  tint: string;
  accent: string;
  sold: number;
  revenue: number;
  sharePercent: number;
  productCount: number;
}> {
  const soldByCat = new Map<string, number>();
  const revByCat = new Map<string, number>();
  const prodByCat = new Map<string, number>();

  for (const p of products) {
    soldByCat.set(p.category, (soldByCat.get(p.category) || 0) + (p.soldCount || 0));
    revByCat.set(
      p.category,
      (revByCat.get(p.category) || 0) + getDiscountedPrice(p.price, p.discount) * (p.soldCount || 0),
    );
    prodByCat.set(p.category, (prodByCat.get(p.category) || 0) + 1);
  }
  for (const o of orders) {
    if (o.orderStatus !== 'Cancelled') {
      soldByCat.set(o.category, (soldByCat.get(o.category) || 0) + o.quantity);
      revByCat.set(o.category, (revByCat.get(o.category) || 0) + o.totalAmount);
    }
  }

  const totalSold = Array.from(soldByCat.values()).reduce((a, b) => a + b, 0) || 1;
  return categories.map((c) => {
    const sold = soldByCat.get(c.name) || 0;
    return {
      categoryId: c.categoryId,
      name: c.name,
      tint: c.tint,
      accent: c.accent,
      sold,
      revenue: revByCat.get(c.name) || 0,
      sharePercent: Math.round((sold / totalSold) * 100),
      productCount: prodByCat.get(c.name) || 0,
    };
  });
}

export function sanitizeId(input: string, prefix = 'sn'): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${cleaned || 'item'}-${rand}`.slice(0, 120);
}

export function maskPaymentRef(method: string, rawInput: string): string {
  const trimmed = rawInput.trim();
  if (method === 'Card') {
    const digits = trimmed.replace(/\D/g, '');
    const last4 = digits.slice(-4) || '4242';
    return `Card •••• ${last4}`;
  }
  if (method === 'UPI') {
    return trimmed ? `UPI ${trimmed.slice(0, 32)}` : 'UPI Verified';
  }
  if (method === 'Net Banking') {
    return trimmed ? `NetBank ${trimmed.slice(0, 32)}` : 'Net Banking';
  }
  return 'Cash on Delivery';
}
