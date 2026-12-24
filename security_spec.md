# Privacy Protector — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation (PII & Vault Secrets)**: Every document under `/users/{userId}` and its subcollections (`private`, `categories`, `vaultItems`, `securityReports`) belongs strictly to `request.auth.uid == userId`. No cross-user reads, lists, writes, or deletes are permitted.
2. **Zero-Knowledge Encryption**: Plaintext credentials (`username`, `email`, `phone`, `password`, `itemPin`, `notes`) are encrypted client-side with AES-256-GCM inside `encryptedPayload` + `iv` before touching Firestore.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot change after creation; `createdAt` must equal `request.time` on create and `updatedAt` must equal `request.time` on create/update.
4. **Strict Document & Field Size Bounds**: Every string field enforces `.size()` limits to stay well beneath the 1 MiB document cap and prevent resource-exhaustion attacks.
5. **Action-Based Updates & No Ghost Fields**: Every `create` enforces `hasAll` + `hasOnly`, and every `update` enforces `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
6. **List Query Enforcement**: All `allow list` rules explicitly enforce `userId == request.auth.uid && resource.data.uid == request.auth.uid`.
7. **Master Gate**: Subcollection creates validate that the parent `/users/{userId}` document exists (via `exists()` or `existsAfter()` during batched onboarding).
8. **Global Default-Deny**: All unmatched paths (including `/test/connection`) return `false`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST fail with PERMISSION_DENIED)
1. **Cross-User Read**: User B reads `/users/{userA}/vaultItems/item_1`.
2. **Cross-User List**: User B runs `collection(db, 'users/' + userA + '/vaultItems')`.
3. **UID Spoofing on Create**: User A writes `uid: userB` inside `/users/{userA}/vaultItems/item_1`.
4. **Shadow Ghost Field**: User A includes `isAdmin: true` in `/users/{userA}` on create or update.
5. **ID Poisoning**: Document ID contains spaces/symbols or exceeds 128 chars (e.g., `item$../bad`).
6. **Client Timestamp Forgery**: `createdAt` is set to a hardcoded past date instead of `request.time`.
7. **Immutable Field Tamper**: User A updates `uid` or `createdAt` on an existing `vaultItem`.
8. **Payload Value Poisoning**: `accountName` is set to a 200 KB string or non-string (`12345`).
9. **Unbounded Array Attack**: `tags` contains 50 items or first element is a number (`[42]`).
10. **Invalid Enum Value**: `strengthCategory` is set to `"ultra_mega"` or `kdfAlgorithm` is `"plain"`.
11. **Orphaned Subcollection Write**: Creating `vaultItem` when parent `/users/{userA}` does not exist.
12. **Unauthenticated Write/Read**: `request.auth == null` attempts any read or write on `/users/{userA}` or `/test/connection`.

## 3. Rules Verification Plan
Verify structural invariants and client-side payload clamping in `src/shared/firebaseSchema.test.ts`, lint `DRAFT_firestore.rules` and `firestore.rules` with `@firebase/eslint-plugin-security-rules`, perform Red Team audit, and deploy final rules via `DeployRules` RPC.
