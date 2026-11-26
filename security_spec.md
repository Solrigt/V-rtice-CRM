# Firestore Security Specification — V-rtice CRM

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` stores personal data (`email`, `displayName`, `companyName`, `jobTitle`). Only the authenticated owner (`request.auth.uid == userId`) may `get`, `create`, `update`, or `delete` their own document.
2. **No Directory Enumeration**: `list` is explicitly denied on `/users/{userId}` so no user can query or scrape other users' profiles or emails.
3. **Identity Integrity**: `incoming().uid` must equal `request.auth.uid` and the path `{userId}`, and `incoming().email` must match `request.auth.token.email`.
4. **Immutable Audit & Identity Fields**: `uid`, `authProvider`, and `createdAt` can never be changed after document creation.
5. **Temporal Integrity**: `createdAt`, `updatedAt`, and `lastLoginAt` must equal `request.time` (server timestamps only).
6. **Strict Schema & Bounds**: Every string field enforces exact `maxLength` bounds matching `firebase-blueprint.json`, `photoUrl` permits only `""` or `https://...`, and shadow fields (e.g., `role`, `isAdmin`, `isVerified`) are rejected via `hasOnly()`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/user_123` with `auth == null`.
2. **Cross-user PII read**: `GET /users/victim_uid` authenticated as `attacker_uid`.
3. **Collection scraping**: `LIST /users` authenticated as `attacker_uid`.
4. **UID spoofing on create**: `CREATE /users/attacker_uid` with `{ uid: "victim_uid", ... }`.
5. **Email spoofing on create**: `CREATE /users/attacker_uid` with `{ email: "other@corp.com", ... }` when token email is `attacker@corp.com`.
6. **Shadow field privilege escalation**: `CREATE /users/attacker_uid` including `{ isAdmin: true, role: "admin" }`.
7. **Invalid authProvider enum**: `CREATE /users/attacker_uid` with `{ authProvider: "custom_admin" }`.
8. **XSS/javascript URI in photoUrl**: `CREATE /users/attacker_uid` with `{ photoUrl: "javascript:alert(1)" }`.
9. **Client-forged timestamp**: `CREATE /users/attacker_uid` with `{ createdAt: "2020-01-01T00:00:00Z" }` instead of server timestamp.
10. **Immutable field tampering on update**: `UPDATE /users/attacker_uid` attempting to modify `createdAt`, `uid`, or `authProvider`.
11. **Value poisoning / Resource exhaustion**: `UPDATE /users/attacker_uid` with `displayName` exceeding 120 characters (e.g., 5000 chars) or non-string type.
12. **Arbitrary collection write**: `CREATE /admins/attacker_uid` or `/test/connection` (blocked by default-deny catch-all).
