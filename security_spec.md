# Aquarium World Firestore Security Specification

## Data Invariants
1. Every customer profile (`/users/{uid}`), saved address (`/users/{uid}/addresses/{addressId}`), and wishlist item (`/users/{uid}/wishlist/{productId}`) belongs strictly to `request.auth.uid` and is readable/writable only by its verified owner or an authorized store administrator.
2. Customers cannot self-assign admin roles; `/admins/{uid}` is writable only by verified existing admins, and `isAdmin()` validates both `request.auth.token.email_verified == true` for the bootstrap owner and `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`.
3. Every order (`/orders/{orderId}`) must bind `userId == request.auth.uid`, enforce bounded `items` (1..50) and `statusHistory` (1..20), use server timestamps (`request.time`), and restrict order status updates and payment confirmations strictly to admins.
4. Catalog entities (`categories`, `products`, `delivery_areas`, `coupons`, `banners`, `store_settings`) are readable by storefront shoppers and writable strictly by verified admins.
5. Public write collections (`newsletter_subscribers`, `contact_messages`) enforce strict schema keys, size caps, and server timestamps, and are readable only by admins.

## Dirty Dozen Adversarial Test Payloads
1. **Shadow Field Injection on Profile**: Creating `/users/{uid}` with extra field `isAdmin: true`.
2. **Email Spoofing**: Request with `email: 'tanmoydari4@gmail.com'` and `email_verified: false` attempting admin write to `/products/p1`.
3. **PII Cross-User Read**: Authenticated user B attempting `get` on `/users/userA`.
4. **Unscoped Order List Scraping**: Authenticated user B attempting `list` on `/orders` without matching `userId == request.auth.uid`.
5. **Order Identity Spoofing**: User A creating `/orders/o1` with `userId: 'userB'`.
6. **Payment Confirmation Forgery**: Customer creating COD order with `paymentStatus: 'confirmed'`.
7. **Customer Status Escalation**: Customer updating `/orders/{id}` to `orderStatus: 'delivered'`.
8. **ID Poisoning**: Creating `/users/{1500_char_id}` or `/products/{invalid$id}`.
9. **Timestamp Forgery**: Creating `/orders/{id}` with client-backdated `createdAt`.
10. **Array Exhaustion**: Submitting `/orders/{id}` with 100 items exceeding the 50-item cap.
11. **Product Catalog Tampering**: Non-admin authenticated customer updating `/products/prod_betta_halfmoon` price to `1`.
12. **Contact Inbox Scraping**: Non-admin attempting `list` on `/contact_messages` or `/newsletter_subscribers`.
