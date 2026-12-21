# Security Specification (Phase 0 TDD) — ศูนย์เครื่องมือแพทย์ โรงพยาบาลสุรินทร์

## 1. Data Invariants
1. **Identity & Verification**: Every read/write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation**: User email and phone are isolated inside `/users/{userId}/private/{docId}` and readable/writable only by `userId == request.auth.uid` or verified admin (`mecsurin2025@gmail.com` or `/admins/{uid}`).
3. **No Self-Assigned Admin**: Users creating `/users/{userId}` can only assign `role: 'staff'` (unless already verified admin). Role upgrades require admin override.
4. **Relational Integrity**: Every `calibrations`, `borrows`, and `repairs` document MUST reference an existing `equipment/{equipmentId}` document on `create`.
5. **Immutable Audit Fields**: `ownerId` and `createdAt` can never change on `update`. `createdAt == request.time` on `create` and `updatedAt == request.time` on `update`.
6. **Terminal State Locking**: Once a `calibration` is `passed`/`failed`, a `borrow` is `returned`, or a `repair` is `closed`, non-admin users cannot alter the record.
7. **Scoped List Queries**: Every `allow list` enforces `isAdmin() || resource.data.ownerId == request.auth.uid` on the rule side.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** of `/equipment` (no `auth`).
2. **Unverified email admin spoof**: `auth.token.email = "mecsurin2025@gmail.com"`, `email_verified = false`.
3. **Self-assigned admin role**: `create /users/u1` with `{ role: "admin" }`.
4. **Shadow field injection**: `create /equipment/eq1` adding `{ isVerified: true }`.
5. **ID poisoning**: `create /equipment/<150-char string with spaces/symbols>`.
6. **Cross-user ownerId spoofing**: `create /equipment/eq2` by `u1` with `{ ownerId: "u2" }`.
7. **Orphan calibration record**: `create /calibrations/cal1` pointing to nonexistent `equipmentId: "does_not_exist"`.
8. **Client timestamp forgery**: `create /repairs/rep1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Value poisoning on update**: `update /repairs/rep1` changing `symptom` to a 5,000-character string.
10. **Terminal state reopen**: non-admin `update /repairs/rep1` when existing `status == "closed"` to `status: "open"`.
11. **PII cross-read**: `u2` attempting `get /users/u1/private/info`.
12. **Blanket list scraping**: `u2` querying `/equipment` without `where('ownerId', '==', 'u2')`.
