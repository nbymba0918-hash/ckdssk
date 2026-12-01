# Security Specification: Sangkhlaburi Hospital Nursing Productivity (`ckdssk`)

## 1. Data Invariants
1. **Identity & Email Verification**: All Firestore operations require an authenticated Google account with `request.auth.token.email_verified == true`.
2. **3-Tier Hierarchical RBAC & Admin Approval Gate**:
   - **Tier 1 (`admin`)**: Bootstrapped admin (`nbymba0918@gmail.com`) or users with a trusted `/admins/{uid}` marker. Can manage all users (`approvalStatus`, `role`, `department`, `position`), approve/reject access, and access all records and dashboards.
   - **Tier 2 (`supervisor`)**: Approved users with a trusted `/supervisors/{uid}` marker. Can read/export/delete team `workload_records` and manage their own workload/templates, but **cannot** list `/users`, **cannot** read other users' PII, and **cannot** approve users or assign roles.
   - **Tier 3 (`user`)**: Approved standard users. Can only create/read/update/delete their own `workload_records` and `activity_templates` (dashboard + calculator access only).
   - **Unapproved (`pending` / `rejected`)**: Newly registered users default to `role: 'user'`, `approvalStatus: 'pending'`, `approvedBy: ''` and are blocked by Firestore rules from writing or querying `workload_records` or `activity_templates` until explicitly approved by an `admin`.
3. **Self-Assigned Role & Approval Prevention**: Non-bootstrapped users cannot register with `role != 'user'` or `approvalStatus != 'pending'`, and cannot update their own `role`, `approvalStatus`, or `approvedBy`.
4. **PII Isolation**: User email addresses are isolated in `/users/{userId}/private/info`, strictly readable only by the profile owner or verified `admin` users (supervisors and standard users cannot read other users' emails).
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain equal to `existing().createdAt` on update; `updatedAt` must equal `request.time` on every create and update.
6. **Strict Bounds & Regex**: All document IDs (`userId`, `adminUid`, `supervisorUid`, `recordId`, `templateId`) must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), `workDate` must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, and every string and numeric metric enforces upper/lower boundaries.

## 2. The "Dirty Dozen" Attack Payloads
1. **Privilege Escalation on Profile Create**: Non-admin user creates `/users/{uid}` with `role: 'admin'` or `approvalStatus: 'approved'`. -> Expect `PERMISSION_DENIED`.
2. **Self-Approval / Self-Promotion via Profile Update**: Pending or approved user updates their own `/users/{uid}` changing `approvalStatus` to `'approved'` or `role` to `'supervisor'` / `'admin'`. -> Expect `PERMISSION_DENIED`.
3. **Supervisor Escalation to User Management**: A `supervisor` attempts to list `/users` or update another user's `role` or `approvalStatus`. -> Expect `PERMISSION_DENIED`.
4. **Marker Forgery**: Non-admin (including a `supervisor`) writes `/admins/{uid}` or `/supervisors/{uid}` to grant elevated rights. -> Expect `PERMISSION_DENIED`.
5. **Unapproved User Record Write**: A user with `approvalStatus: 'pending'` or `'rejected'` attempts to create a `WorkloadRecord` or `ActivityTemplate`. -> Expect `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Approved user sends a valid `WorkloadRecord` create payload plus extra ghost field `isVerified: true`. -> Expect `PERMISSION_DENIED`.
7. **Identity Spoofing in Workload Record**: Approved User A creates a `WorkloadRecord` with `ownerUid: "user_b_uid"`. -> Expect `PERMISSION_DENIED`.
8. **Cross-User Record Tampering**: Approved User A attempts to `update` or `delete` User B's `WorkloadRecord`. -> Expect `PERMISSION_DENIED`.
9. **Unverified Email Bypass**: User with `email_verified: false` (even with matching admin email string) attempts read or write. -> Expect `PERMISSION_DENIED`.
10. **PII Cross-Read by Supervisor or User**: A `supervisor` or `user` attempts `get` on another user's `/users/{otherUid}/private/info`. -> Expect `PERMISSION_DENIED`.
11. **Blanket List Query Scraping**: Standard `user` runs an unfiltered collection query `collection(db, 'workload_records')` without `where('ownerUid', '==', uid)`. -> Expect `PERMISSION_DENIED`.
12. **Value Poisoning & ID Poisoning**: User attempts to write `/workload_records/bad$id!chars` or update `productivityPercent: "999%"` (wrong type) or alter `createdAt`. -> Expect `PERMISSION_DENIED`.
