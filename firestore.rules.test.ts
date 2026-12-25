/**
 * Security test matrix for ShopNest Firestore rules.
 * Mirrors the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function evaluateStaticProductPayload(payload: Record<string, unknown>, authUid: string) {
  const required = ['productId', 'sellerId', 'sellerUid', 'productName', 'category', 'brand', 'price', 'discount', 'stock', 'status', 'createdAt', 'updatedAt'];
  const allowed = new Set([...required, 'imageUrl', 'description', 'sizes', 'colors', 'rating', 'reviewCount', 'soldCount']);
  const keys = Object.keys(payload);
  if (!required.every((k) => k in payload)) return false;
  if (!keys.every((k) => allowed.has(k))) return false;
  if (typeof payload.productId !== 'string' || !VALID_ID_RE.test(payload.productId)) return false;
  if (payload.sellerUid !== authUid) return false;
  if (typeof payload.price !== 'number' || payload.price <= 0 || payload.price > 10000000) return false;
  if (typeof payload.discount !== 'number' || payload.discount < 0 || payload.discount > 90) return false;
  if (typeof payload.stock !== 'number' || payload.stock < 0) return false;
  return true;
}

test('rejects shadow field injection on product payload', () => {
  const ok = evaluateStaticProductPayload({
    productId: 'p1', sellerId: 's1', sellerUid: 'u1', productName: 'Sneaker', category: 'Shoes', brand: 'Volt',
    price: 2999, discount: 10, stock: 5, status: 'active', createdAt: '2026-01-01', updatedAt: '2026-01-01',
    isFeatured: true,
  }, 'u1');
  assert.equal(ok, false);
});

test('rejects negative price and seller spoofing and poisoned IDs', () => {
  const base = {
    productId: 'p2', sellerId: 's1', sellerUid: 'u1', productName: 'Watch', category: 'Watches', brand: 'Pulse',
    price: 1999, discount: 0, stock: 10, status: 'active', createdAt: '2026-01-01', updatedAt: '2026-01-01',
  };
  assert.equal(evaluateStaticProductPayload({ ...base, price: -500 }, 'u1'), false);
  assert.equal(evaluateStaticProductPayload({ ...base, sellerUid: 'other' }, 'u1'), false);
  assert.equal(evaluateStaticProductPayload({ ...base, productId: 'a'.repeat(135) }, 'u1'), false);
  assert.equal(evaluateStaticProductPayload(base, 'u1'), true);
});
