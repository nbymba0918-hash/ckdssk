/**
 * Security Rule Verification Spec for Sangkhlaburi Hospital Nursing Productivity (ckdssk).
 * Validates all 12 "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Privilege escalation on profile create (role: admin, approvalStatus: approved)',
    collectionPath: 'users/user_01',
    operation: 'create',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: {
      uid: 'user_01',
      displayName: 'Nurse A',
      position: 'RN',
      department: 'hemodialysis',
      role: 'admin',
      approvalStatus: 'approved',
      approvedBy: 'user_01',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-approval or self-promotion via profile update',
    collectionPath: 'users/user_01',
    operation: 'update',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: { role: 'supervisor', approvalStatus: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Supervisor attempting to approve user or modify user role',
    collectionPath: 'users/user_01',
    operation: 'update',
    auth: { uid: 'sup_01', email: 'sup@example.com', email_verified: true },
    payload: { role: 'supervisor', approvalStatus: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Supervisor or user forging /admins or /supervisors marker',
    collectionPath: 'admins/sup_01',
    operation: 'create',
    auth: { uid: 'sup_01', email: 'sup@example.com', email_verified: true },
    payload: { uid: 'sup_01', grantedBy: 'sup_01' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unapproved pending user attempting to create WorkloadRecord',
    collectionPath: 'workload_records/rec_pending_01',
    operation: 'create',
    auth: { uid: 'pending_01', email: 'pending@example.com', email_verified: true },
    payload: { recordId: 'rec_pending_01', ownerUid: 'pending_01' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on WorkloadRecord create',
    collectionPath: 'workload_records/rec_01',
    operation: 'create',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: { recordId: 'rec_01', ownerUid: 'user_01', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Identity spoofing in WorkloadRecord create',
    collectionPath: 'workload_records/rec_02',
    operation: 'create',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: { recordId: 'rec_02', ownerUid: 'user_02' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-user record update',
    collectionPath: 'workload_records/rec_user_02',
    operation: 'update',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: { notes: 'tampered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unverified email spoofing bootstrapped admin',
    collectionPath: 'users/user_02',
    operation: 'get',
    auth: {
      uid: 'attacker',
      email: 'nbymba0918@gmail.com',
      email_verified: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Supervisor attempting cross-user PII email read',
    collectionPath: 'users/user_02/private/info',
    operation: 'get',
    auth: { uid: 'sup_01', email: 'sup@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Standard user running blanket list query on workload_records',
    collectionPath: 'workload_records',
    operation: 'list',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Path variable ID poisoning and value poisoning',
    collectionPath: 'workload_records/bad$id!chars',
    operation: 'create',
    auth: { uid: 'user_01', email: 'nurse@example.com', email_verified: true },
    payload: { recordId: 'bad$id!chars', ownerUid: 'user_01', productivityPercent: '999%' },
    expected: 'PERMISSION_DENIED',
  },
];
