# Security Specification — Hồng Nhịp Firestore Rules

## 1. Data Invariants & Master Source of Truth

- **Master Source of Truth**: Every user owns a private root document at `/users/{userId}` where `userId == request.auth.uid` and `ownerId == request.auth.uid`.
- **Verified Identity**: All read/write operations require an authenticated user (`request.auth != null`). Write operations additionally require `request.auth.token.email_verified == true`.
- **Strict Isolation**: No user may read, list, create, update, or delete another user's profile, daily logs, workouts, or meals.
- **No PII Storage**: Email, phone, and address are intentionally omitted from Firestore documents.
- **Orphan Prevention**: Creating a `dailyLog`, `workout`, or `meal` requires that the parent `/users/{userId}` document already exists.
- **Immutable Fields**: `ownerId`, `createdAt`, and `date` (on `dailyLogs`) cannot be changed after creation.
- **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
- **One-Way Sentinel**: `demoSeeded` on `/users/{userId}` may transition from `false` to `true`, never reverted back to `false`.
- **Boundary Enforcement**: Every string checks `.size()`; every numeric field checks finite bounds; every enum field checks an explicit allowlist; `date` matches `^\d{4}-\d{2}-\d{2}$`; `time` matches `^\d{2}:\d{2}$`; every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Identity Spoofing on Profile Create**: Authenticated as `userA`, attempt `setDoc('/users/userA', { ownerId: 'userB', ... })`.
2. **Cross-Tenant Read**: Authenticated as `userA`, attempt `getDoc('/users/userB/dailyLogs/2026-12-19')`.
3. **Cross-Tenant List Scraping**: Authenticated as `userA`, attempt `getDocs(collection(db, 'users/userB/workouts'))`.
4. **Shadow Field Injection (Ghost Field)**: Authenticated as `userA`, attempt `create` on `/users/userA/workouts/w1` with extra key `isAdmin: true`.
5. **Unverified Email Write**: Authenticated as `userA` with `email_verified: false`, attempt `create` on `/users/userA/meals/m1`.
6. **Immutable `ownerId` Tampering**: Authenticated as `userA`, attempt `update` on `/users/userA/workouts/w1` changing `ownerId` to `'userB'`.
7. **Timestamp Forgery**: Authenticated as `userA`, attempt `create` on `/users/userA/dailyLogs/2026-12-19` with client-supplied past `createdAt`.
8. **Invalid Document ID Poisoning**: Authenticated as `userA`, attempt `setDoc('/users/userA/workouts/' + 'a'.repeat(200), ...)`.
9. **Value Poisoning (Out-of-Bounds Steps)**: Authenticated as `userA`, attempt `update` on `/users/userA/dailyLogs/2026-12-19` with `steps: 9999999`.
10. **Invalid Enum Category**: Authenticated as `userA`, attempt `create` on `/users/userA/workouts/w2` with `category: 'flying'`.
11. **Orphaned Subcollection Write**: Authenticated as `userNew` (no `/users/userNew` doc), attempt `create` on `/users/userNew/meals/m1`.
12. **Date Key Mismatch**: Authenticated as `userA`, attempt `setDoc('/users/userA/dailyLogs/2026-12-19', { date: '2026-01-01', ... })`.
