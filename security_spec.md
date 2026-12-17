# Nepali Candy Firestore Security Specification

## 1. Data Invariants
1. A `/users/{userId}` document belongs strictly to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`), and `uid`, `email`, `createdAt` are immutable after creation.
2. `coins >= 0`, `currentLevel >= 1`, `levelsCompleted >= 0`, and `bestScore >= 0` are enforced on every write.
3. No unauthenticated or cross-user reads/writes are permitted on `/users/{userId}` or `/users/{userId}/transactions/{txId}`.
4. `createdAt` and `updatedAt` must equal `request.time` on creation and update respectively.
5. `activeWithdrawal` fields and sizes are strictly bounded, and `transactions` require parent user existence (`exists(...)`).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Authenticated `userB` reading `/users/userA` (PII leak test).
3. `userA` creating `/users/userA` with a ghost field `{ isAdmin: true }` (Shadow Field test).
4. `userA` creating `/users/userA` with `uid: "userB"` (Identity spoofing test).
5. `userA` creating `/users/userA` with `coins: -50` (Negative balance test).
6. `userA` creating `/users/userA` with `currentLevel: 0` (Invalid level test).
7. `userA` updating `/users/userA` to alter immutable `uid` or `createdAt`.
8. `userA` updating `/users/userA` with client-forged `updatedAt` != `request.time`.
9. `userA` updating `/users/userA` with `email_verified == false` (Email spoofing test).
10. `userA` listing `/users` collection (Blanket list scraping test).
11. `userA` creating a transaction in `/users/userB/transactions/tx1`.
12. `userA` creating a transaction with a 500-char `detail` string or negative `amount`.
