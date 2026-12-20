# StreamChat Security Specification & Adversarial Test Matrix

## 1. Data Invariants
1. A non-admin user may only create `users/{uid}` for their own verified `request.auth.uid`, with `role == 'user'`, `status == 'active'`, `acceptedTerms == true`, and server timestamps (`request.time`).
2. A non-admin user can never escalate `role` to `'admin'`, alter their `status` (`active`/`restricted`/`blocked`) or `statusReason`, or mutate `uid`, `email`, or `createdAt`.
3. Only a verified admin (`xpressconsult.info@gmail.com` with `email_verified == true` or a UID present in `/admins/{uid}`) may read the full `/users` list, update user roles/statuses, delete other user accounts, edit `/landingConfig/main` or `/legalPages/{pageId}`, or create/edit/delete `/broadcastMessages`.
4. PII (`users/{uid}`) is strictly isolated (`isOwner(uid) || isAdmin()`). Public visitors can read only `/landingConfig/main` and `/legalPages/{slug}`.
5. Restricted or blocked users cannot mutate their `studioRooms/{uid}` configuration, and blocked users cannot update their own user profile or participate in chat threads.
6. All document IDs (`isValidId`) match `^[a-zA-Z0-9_-]+$` (`<= 128` chars) and all strings enforce strict `.size()` caps.
7. Chat threads (`/chatThreads/{threadId}`) and their messages (`/messages/{messageId}`) and member subcollections (`/members/{memberUid}`) are readable and writable ONLY by verified participants present in `memberUids` (`<= 2` for `direct`, `<= 50` for `group`).
8. Joining a chat thread requires presenting the exact matching `inviteCode` inside `/chatThreads/{threadId}/members/{uid}` (`joinedWithCode == existing().inviteCode`) in the same atomic batch while `inviteEnabled == true` and capacity is below `maxMembers`.
9. Invite lookup records (`/chatInvites/{code}`) forbid `list` queries completely (`allow list: if false`) so invite codes cannot be enumerated or scraped.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: `POST /users/{myUid}` with `{ role: "admin", status: "active", ... }` -> Denied.
2. **Unverified Email Spoof**: Request with `auth.token.email == "xpressconsult.info@gmail.com"` and `email_verified == false` attempting to write `/landingConfig/main` -> Denied.
3. **Shadow Ghost Field Injection**: `PATCH /users/{myUid}` adding `{ isVerified: true }` or `{ credits: 9999 }` -> Denied via `affectedKeys().hasOnly(...)` & `hasOnly(...)`.
4. **Cross-User PII Read**: Non-admin user reading `GET /users/{otherUid}` or `LIST /users` -> Denied.
5. **Status Self-Unblock**: Blocked user sending `PATCH /users/{myUid}` with `{ status: "active" }` -> Denied.
6. **Non-Admin Landing Page Tamper**: Regular user calling `UPDATE /landingConfig/main` -> Denied.
7. **Non-Admin Legal Page Tamper**: Regular user calling `UPDATE /legalPages/privacy` -> Denied.
8. **Non-Admin Broadcast Spoof**: Regular user creating `POST /broadcastMessages/fake` -> Denied.
9. **Timestamp Forgery**: Create/update with client-forged `createdAt` or `updatedAt != request.time` -> Denied.
10. **ID Poisoning / Oversized String**: Document ID > 128 chars or containing invalid symbols (`../`) or string > maxLength -> Denied.
11. **Admin Self-Delete**: Admin attempting `DELETE /users/{adminUid}` or `DELETE /admins/{adminUid}` -> Denied.
12. **Blocked User Studio Write**: Blocked/restricted user updating `/studioRooms/{uid}` -> Denied.
13. **Chat Invite Scraping**: Signed-in user calling `LIST /chatInvites` -> Denied (`allow list: if false`).
14. **Unauthorized Chat Thread Join**: Non-member attempting to add themselves to `chatThreads/{threadId}.memberUids` without a matching `joinedWithCode` in `/members/{uid}` -> Denied.
15. **Message Sender Impersonation**: Thread member creating `/chatThreads/{threadId}/messages/{id}` with `senderUid != request.auth.uid` -> Denied.
