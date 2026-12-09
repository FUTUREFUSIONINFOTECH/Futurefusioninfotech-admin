# Security Specification — Future Fusion Info Tech Platform

## 1. Data Invariants
1. **Role Integrity**: Non-admin users can only register themselves in `users/{uid}` with `role == 'customer'` and `status == 'active'`. Only verified Super Admins (`mnalinidevi@gmail.com` or `super_admin` role in `users`) may assign staff roles or mutate `role`/`status`.
2. **PII Isolation**: Enquiries, candidate applications, partner registrations, customer profiles, invoices, and payments are never publicly readable. Only verified staff/admin or the owning customer (`customerUid == request.auth.uid`) may read their own records.
3. **Quotation & Payment State Integrity**: Customers may only approve or reject quotations belonging to them (`status: 'Sent' -> 'Approved' | 'Rejected'`). Once terminal (`Approved` / `Rejected` for quotations, `Paid` / `Refunded` for payments, `Selected` / `Rejected` for applications), non-admins cannot alter status.
4. **Server Timestamp Enforcement**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.
5. **Query Security (Zero Client Delegation)**: All `allow list` rules strictly evaluate `resource.data` against `request.auth.uid` or verified admin identity without `get()`/`exists()` lookups inside list queries.
6. **Strict Payload Boundaries**: Every `create` uses `keys().hasAll(...) && keys().hasOnly(...)`; every `update` uses `isValidEntity(incoming())` + `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Role Escalation on Signup**: `POST /users/{uid}` with `{ role: 'super_admin', ... }` by non-admin -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: `POST /enquiries/{id}` with `{ name, ..., isAdminApproved: true }` -> `PERMISSION_DENIED`.
3. **Oversized ID Poisoning**: `PUT /projects/{'a'*200}` -> `PERMISSION_DENIED` (`isValidId` rejects `>128`).
4. **Unverified Email Admin Spoof**: Token has `email: 'mnalinidevi@gmail.com', email_verified: false` -> `PERMISSION_DENIED`.
5. **Cross-Tenant Quotation Approval**: Customer B tries to approve Customer A's quotation -> `PERMISSION_DENIED`.
6. **Terminal State Replay**: Customer tries to mutate an already `Approved` quotation back to `Draft` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Payload with `createdAt: '2020-01-01T00:00:00Z'` -> `PERMISSION_DENIED`.
8. **Blanket PII Scrape**: Customer queries `list /enquiries` or `list /applications` -> `PERMISSION_DENIED`.
9. **Immutable Ownership Hijack**: Customer updates `project` changing `customerUid` -> `PERMISSION_DENIED`.
10. **Invalid Rating Out-of-Bounds**: Feedback submitted with `communicationRating: 99` -> `PERMISSION_DENIED`.
11. **Public Pipeline Skip**: Public visitor submits enquiry with `stage: 'Won'` -> `PERMISSION_DENIED`.
12. **Audit Log Spoofing**: User A creates audit log with `actorUid: 'user_B'` -> `PERMISSION_DENIED`.
