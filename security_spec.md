# Security Specification — AscendX+ Tech Home

## 1. Data Invariants
1. **Default Deny:** Unmatched paths deny all reads and writes.
2. **PII Isolation:** `/users/{userId}` holds email, phone, and street address. Only the owning verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read, create, or update their document. Listing `/users` is denied.
3. **Subcollection Ownership:** `/users/{userId}/bag/{itemId}` and `/users/{userId}/orders/{orderId}` verify both path ownership (`request.auth.uid == userId`), `isValidId()` on document IDs, and parent profile existence on writes (Master Gate).
4. **Strict Keys & Types:** Every `create` checks `hasAll` and `hasOnly`. Every `update` validates the complete entity via `isValid[Entity]()` and restricts `affectedKeys().hasOnly(...)` per action.
5. **Temporal Integrity:** `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on every write.
6. **Immutable Orders:** Orders are created strictly with `status == 'confirmed'`. Clients cannot update or delete order records once created.
7. **Bounded Arrays & Strings:** `wishlistIds` is capped at 50 entries and element-checked when non-empty. Every string field enforces strict `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Profile Read:** `GET /users/alice` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User PII Read:** `GET /users/alice` as `bob` (`email_verified: true`) -> `PERMISSION_DENIED`.
3. **Unverified Email Profile Write:** `SET /users/alice` as `alice` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Self-Assigned Role Ghost Field:** `SET /users/alice` including `role: "admin"` -> `PERMISSION_DENIED`.
5. **UID Spoofing on Create:** `SET /users/alice` with `uid: "bob"` -> `PERMISSION_DENIED`.
6. **ID Poisoning:** `SET /users/alice/bag/` + 200-char ID or invalid chars (`../`) -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery:** `SET /users/alice` with `createdAt` in 2020 instead of `request.time` -> `PERMISSION_DENIED`.
8. **Shadow Update on Profile:** `UPDATE /users/alice` altering `email` or `createdAt` or adding `isVip: true` -> `PERMISSION_DENIED`.
9. **Oversized Wishlist Array:** `UPDATE /users/alice` with `wishlistIds` length 51 -> `PERMISSION_DENIED`.
10. **Negative / Inflated Bag Qty:** `SET /users/alice/bag/item1` with `qty: 0` or `qty: 999` or `priceUsd: -5` -> `PERMISSION_DENIED`.
11. **Order Status Tampering:** `CREATE /users/alice/orders/ord1` with `status: "delivered"` -> `PERMISSION_DENIED`.
12. **Order Record Mutation / Deletion:** `UPDATE` or `DELETE /users/alice/orders/ord1` by `alice` -> `PERMISSION_DENIED`.
