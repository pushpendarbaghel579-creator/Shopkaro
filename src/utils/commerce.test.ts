import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  calculateCommission,
  canTransitionOrderStatus,
  filterAndSortProducts,
  formatCurrency,
  getDiscountedPrice,
  maskPaymentRef,
} from './commerce';
import { ProductItem } from '../types/shopnest';

const sampleProducts: ProductItem[] = [
  {
    productId: 'p1',
    sellerId: 's1',
    sellerUid: 'u1',
    productName: 'Coral Summer Dress',
    category: 'Fashion',
    brand: 'Aura',
    imageUrl: '',
    description: 'Breezy cotton midi dress',
    price: 3000,
    discount: 20,
    stock: 15,
    sizes: ['S', 'M', 'L'],
    colors: ['Coral'],
    rating: 4.8,
    reviewCount: 40,
    soldCount: 248,
    status: 'active',
    createdAt: '2026-04-01T10:00:00Z',
    updatedAt: '2026-04-01T10:00:00Z',
  },
  {
    productId: 'p2',
    sellerId: 's1',
    sellerUid: 'u1',
    productName: 'Wireless Headphones',
    category: 'Electronics',
    brand: 'Sonic',
    imageUrl: '',
    description: 'Noise cancelling over-ear audio',
    price: 5000,
    discount: 10,
    stock: 0,
    sizes: ['Standard'],
    colors: ['Black'],
    rating: 4.5,
    reviewCount: 20,
    soldCount: 196,
    status: 'out_of_stock',
    createdAt: '2026-04-05T10:00:00Z',
    updatedAt: '2026-04-05T10:00:00Z',
  },
];

test('discount and currency helpers format accurately', () => {
  assert.equal(getDiscountedPrice(3000, 20), 2400);
  assert.equal(getDiscountedPrice(1000, 99), 100);
  assert.equal(formatCurrency(248750), 'Rs. 2,48,750');
});

test('cart totals compute coupon and free delivery threshold properly', () => {
  const below = calculateCartTotals(
    [{ price: 500, discount: 0, quantity: 1 }],
    null,
    999,
    79,
  );
  assert.equal(below.subtotal, 500);
  assert.equal(below.deliveryCharge, 79);
  assert.equal(below.total, 579);

  const above = calculateCartTotals(
    [{ price: 3000, discount: 20, quantity: 1 }],
    { active: true, discountPercent: 10, minOrderAmount: 1000 },
    999,
    79,
  );
  assert.equal(above.subtotal, 2400);
  assert.equal(above.productDiscount, 600);
  assert.equal(above.couponDiscount, 240);
  assert.equal(above.deliveryCharge, 0);
  assert.equal(above.total, 2160);
});

test('commission split returns integer commission and seller earnings', () => {
  const split = calculateCommission(2500, 10);
  assert.equal(split.commission, 250);
  assert.equal(split.sellerEarnings, 2250);
});

test('filter and sort narrows by search, stock, and price ascending', () => {
  const bySearch = filterAndSortProducts(sampleProducts, { search: 'dress' });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].productId, 'p1');

  const inStock = filterAndSortProducts(sampleProducts, { inStockOnly: true });
  assert.equal(inStock.length, 1);
  assert.equal(inStock[0].productId, 'p1');

  const byPrice = filterAndSortProducts(sampleProducts, { sort: 'price_desc' });
  assert.equal(byPrice[0].productId, 'p2');
});

test('order status transition guards enforce role boundaries', () => {
  assert.equal(canTransitionOrderStatus('customer', 'Processing', 'Cancelled'), true);
  assert.equal(canTransitionOrderStatus('customer', 'Processing', 'Delivered'), false);
  assert.equal(canTransitionOrderStatus('customer', 'Delivered', 'Return Requested'), true);
  assert.equal(canTransitionOrderStatus('seller', 'Processing', 'Shipped'), true);
  assert.equal(canTransitionOrderStatus('seller', 'Delivered', 'Processing'), false);
  assert.equal(canTransitionOrderStatus('admin', 'Delivered', 'Processing'), true);
});

test('maskPaymentRef never retains full card numbers', () => {
  const masked = maskPaymentRef('Card', '4111 2222 3333 9876');
  assert.equal(masked, 'Card •••• 9876');
  assert.equal(masked.includes('4111'), false);
});
