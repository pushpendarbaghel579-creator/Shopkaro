# ShopNest Firestore Security Specification

## 1. Data Invariants
1. A public `users/{userId}` document cannot assign `role: "admin"` or modify `role`/`accountStatus` unless the requester is a verified Admin.
2. Personal contact details (`email`, `mobile`, `address`, `city`, `pincode`) live strictly under `users/{userId}/private/{infoId}` and are readable only by the owning user or an Admin.
3. A `products/{productId}` document must have a valid `sellerUid == request.auth.uid` (or Admin override), bounded string lengths, non-negative `price`/`stock`, and `discount` in `[0, 90]`.
4. Only the owning customer (`userId`), the assigned seller (`sellerUid`), or an Admin can read or list an `orders/{orderId}` or `transactions/{txId}` record.
5. Transactions never store raw card numbers, CVVs, or bank passwords—only `maskedRef` (up to 64 chars).
6. Terminal order statuses (`Delivered`, `Cancelled`) cannot be mutated by non-Admin users.
7. Every `create` verifies exact allowed keys (`hasAll` + `hasOnly`), and every `update` uses action-based `affectedKeys().hasOnly(...)` wrapped by the entity's `isValid*` helper.
8. Every `list` query on private/user-scoped collections validates `resource.data` against `request.auth.uid` (or `isAdmin()`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Registration**: User creates `/users/{uid}` with `role: "admin"`.
2. **Unverified Admin Spoof**: Token has `email: "pushpendarbaghel579@gmail.com"` with `email_verified: false` reading `/admins`.
3. **Cross-User PII Read**: Authenticated Customer B tries `get /users/{uidA}/private/info`.
4. **Shadow Field Injection on Product**: Seller creates `/products/p1` with extra key `isFeatured: true`.
5. **Negative Price Attack**: Seller creates `/products/p2` with `price: -500`.
6. **Seller Spoofing on Product**: Seller A creates `/products/p3` with `sellerUid: "sellerB"`.
7. **ID Poisoning**: Attacker writes `/products/<130-char-invalid-id>` or spaces/symbols.
8. **Cross-Customer Order Read**: Customer B reads `/orders/orderA` belonging to Customer A.
9. **Terminal Order Mutation**: Customer attempts to revert a `Delivered` order back to `Processing`.
10. **Raw Card Data / Shadow Field in Transaction**: Creating `/transactions/t1` with extra field `cvv: "123"`.
11. **Unscoped Notification List**: Customer A queries `/notifications` without scoping to `userId == uidA`.
12. **Client-Side Role Escalation**: User updates `/users/{uid}` changing `role` from `"customer"` to `"seller"` directly.
