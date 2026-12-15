# Nanban Atho Kadai – Firestore Security Specification

## 1. Data Invariants
1. **Menu Integrity**: Only verified Admins can create, update, or delete `/menuItems/{itemId}`. Public visitors may read menu items.
2. **Shop Config Integrity**: Only verified Admins can update `/shopConfig/main`. Customers cannot change the shop open override, minimum order, or flat discount rules.
3. **Customer PII Isolation**: `/customers/{uid}` and `/customers/{uid}/addresses/{addressId}` contain phone numbers, emails, and street addresses; reads and writes are strictly limited to `request.auth.uid == uid` or `isAdmin()`.
4. **Order Ownership & State Integrity**: Customers can create `/orders/{orderId}` only for themselves (`customerId == request.auth.uid`), with `subtotalInr >= 200`, `distanceKm <= 5`, `paymentMethod == 'upi_qr'`, a valid 6–40 character `upiTransactionId`, `paymentPhone == '8825507957'`, initial `paymentStatus == 'pending'`, and `orderStatus == 'Order placed'`.
5. **Payment Verification Guard**: Customers cannot self-confirm `paymentStatus == 'paid'` or jump to `'Payment confirmed'`. Only Admins verify the submitted UPI QR payment / UTR reference and advance fulfillment states (`Payment confirmed` through `Delivered`).
6. **Delivery Rider Tracking Isolation**: `/riderTracking/{orderId}` is writable only by Admins and readable only by Admins or the owning customer of `/orders/{orderId}`.
7. **Admin Privilege Protection**: Non-admin users cannot write to `/admins/{uid}` to escalate privileges.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/customers/user123`.
2. Authenticated User A reading User B's order `/orders/order-b` or listing `/orders` without `customerId == uid`.
3. Spoofed admin email claim (`email == 'yoge262007@gmail.com'`, `email_verified == false`) attempting to write `/shopConfig/main`.
4. Customer creating `/customers/userA/addresses/addr1` without parent ownership or with mismatched `uid`.
5. Customer creating an order with `customerId: "victim_uid"` (identity spoofing).
6. Customer creating an order with `subtotalInr: 120` (below ₹200 minimum order bypass).
7. Customer creating an order with `distanceKm: 7.4` (exceeding 5 km delivery boundary).
8. Customer creating an order with extra shadow field `{ ..., isAdminDiscountBypassed: true }`.
9. Customer updating their own order to `orderStatus: "Delivered"` or jumping to `orderStatus: "Order accepted"`.
10. Customer updating an already `'Delivered'` or `'Cancelled'` terminal order.
11. Customer sending a 2 KB string in `specialInstructions` or a >128 char document ID (`resource poisoning`).
12. Regular customer creating `/admins/selfUid` to grant themselves Admin role.
