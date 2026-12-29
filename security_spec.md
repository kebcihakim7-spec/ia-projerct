# Security Specification — ÉtudeLab

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}/profiles/{profileId}/...`. No cross-account reads or writes are possible.
2. Every document stores `ownerId` matching `request.auth.uid`, immutable after creation.
3. Every sub-document stores `profileId` matching the `{profileId}` path variable, preventing cross-profile contamination.
4. All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. All IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to 128 chars.
6. All strings and arrays have strict upper bounds to prevent Denial-of-Wallet storage bloat.
7. All `createdAt` / `updatedAt` timestamps must equal `request.time`.

## 2. Adversarial ("Dirty Dozen") Payloads
1. Cross-user read on `/users/victimUid/profiles/p1` -> DENIED (`!isOwner(userId)`).
2. Unverified email write (`email_verified: false`) -> DENIED.
3. Forged `ownerId` on profile create (`ownerId: "other"`) -> DENIED.
4. Shadow/ghost field on profile create (`isAdmin: true`) -> DENIED (`hasOnly`).
5. Profile ID poisoning (200-char string or spaces/slashes) -> DENIED (`isValidId`).
6. Cross-profile course injection (`profileId: "otherProfile"` under `/profiles/p1/courses/c1`) -> DENIED.
7. Client-spoofed `createdAt` timestamp != `request.time` -> DENIED.
8. Updating immutable `ownerId` or `createdAt` -> DENIED.
9. Oversized `content` string (> 50,000 chars) -> DENIED.
10. Unbounded `tags` array (> 10 items) or invalid element type -> DENIED.
11. Unbounded `messages` array (> 60 items) in conversation -> DENIED.
12. Unscoped `list` query by non-owner -> DENIED.
