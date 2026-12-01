import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_AUTH_EMAIL,
  ADMIN_USERNAME,
  BOOTSTRAP_ADMIN_EMAIL,
} from '../constants/standards';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  ActivityTemplateItem,
  ActivityType,
  ApprovalStatus,
  ClinicalUnit,
  StaffPosition,
  UserProfile,
  UserRole,
  WorkloadRecord,
} from '../types/nursing';
import { sanitizeId } from '../utils/calculations';

function timestampToIso(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return undefined;
}

function normalizeRole(rawRole: unknown): UserRole {
  if (rawRole === 'admin') return 'admin';
  if (rawRole === 'supervisor') return 'supervisor';
  return 'user';
}

function normalizeApprovalStatus(
  rawStatus: unknown,
  role: UserRole,
): ApprovalStatus {
  if (rawStatus === 'approved') return 'approved';
  if (rawStatus === 'rejected') return 'rejected';
  if (rawStatus === 'pending') return 'pending';
  return role === 'admin' ? 'approved' : 'pending';
}

function isCurrentUserBootstrappedAdmin(): boolean {
  const email = auth.currentUser?.email || '';
  return (
    Boolean(auth.currentUser?.emailVerified) &&
    email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );
}

function mapDocToUserProfile(
  uid: string,
  data: Record<string, unknown>,
  email?: string,
): UserProfile {
  const role = normalizeRole(data.role);
  const approvalStatus = normalizeApprovalStatus(data.approvalStatus, role);
  return {
    uid: String(data.uid || uid),
    displayName: String(data.displayName || ''),
    email,
    position: (data.position as StaffPosition) || 'RN',
    department: (data.department as ClinicalUnit | 'all') || 'hemodialysis',
    role,
    approvalStatus,
    approvedBy: typeof data.approvedBy === 'string' ? data.approvedBy : '',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export function resolveLoginIdentifierToEmail(identifier: string): string {
  const cleaned = identifier.trim();
  if (cleaned.toLowerCase() === ADMIN_USERNAME) {
    return ADMIN_AUTH_EMAIL;
  }
  return cleaned;
}

async function applySessionPersistence(): Promise<void> {
  try {
    await setPersistence(auth, browserSessionPersistence);
  } catch {
    // fallback if session persistence is restricted in iframe
  }
}

export async function signInWithGoogle(): Promise<void> {
  await applySessionPersistence();
  await signInWithPopup(auth, googleProvider);
}

export async function signInWithEmailOrUsername(
  identifier: string,
  password: string,
): Promise<void> {
  const email = resolveLoginIdentifierToEmail(identifier);
  await applySessionPersistence();
  const cred = await signInWithEmailAndPassword(auth, email, password);

  // If signing in as the dedicated admin username account and profile/claim wasn't finalized yet
  if (email.toLowerCase() === ADMIN_AUTH_EMAIL.toLowerCase()) {
    const safeUid = sanitizeId(cred.user.uid);
    const claimRef = doc(db, 'system_config', 'admin_claim');
    const userRef = doc(db, 'users', safeUid);
    try {
      const [claimSnap, userSnap] = await Promise.all([
        getDoc(claimRef),
        getDoc(userRef),
      ]);
      if (!claimSnap.exists() && !userSnap.exists()) {
        const batch = writeBatch(db);
        batch.set(claimRef, {
          configId: 'admin_claim',
          claimed: true,
          claimedByUid: safeUid,
          claimedAt: serverTimestamp(),
        });
        batch.set(userRef, {
          uid: safeUid,
          displayName: 'ผู้ดูแลระบบ (Admin)',
          position: 'หัวหน้าหอผู้ป่วย',
          department: 'all',
          role: 'admin',
          approvalStatus: 'approved',
          approvedBy: safeUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', safeUid, 'private', 'info'), {
          uid: safeUid,
          email: ADMIN_AUTH_EMAIL,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'admins', safeUid), {
          uid: safeUid,
          grantedBy: safeUid,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      }
    } catch {
      // handled gracefully by onAuthStateChanged if already claimed
    }
  }
}

export async function claimAdminAccount(password: string): Promise<UserProfile> {
  await applySessionPersistence();
  const cred = await createUserWithEmailAndPassword(
    auth,
    ADMIN_AUTH_EMAIL,
    password,
  );
  try {
    await updateProfile(cred.user, { displayName: 'ผู้ดูแลระบบ (Admin)' });
  } catch {
    // non-fatal
  }

  const safeUid = sanitizeId(cred.user.uid);
  const claimRef = doc(db, 'system_config', 'admin_claim');
  const userRef = doc(db, 'users', safeUid);
  const privateRef = doc(db, 'users', safeUid, 'private', 'info');
  const adminRef = doc(db, 'admins', safeUid);

  try {
    const batch = writeBatch(db);
    batch.set(claimRef, {
      configId: 'admin_claim',
      claimed: true,
      claimedByUid: safeUid,
      claimedAt: serverTimestamp(),
    });
    batch.set(userRef, {
      uid: safeUid,
      displayName: 'ผู้ดูแลระบบ (Admin)',
      position: 'หัวหน้าหอผู้ป่วย',
      department: 'all',
      role: 'admin',
      approvalStatus: 'approved',
      approvedBy: safeUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid: safeUid,
      email: ADMIN_AUTH_EMAIL,
      updatedAt: serverTimestamp(),
    });
    batch.set(adminRef, {
      uid: safeUid,
      grantedBy: safeUid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      uid: safeUid,
      displayName: 'ผู้ดูแลระบบ (Admin)',
      email: ADMIN_AUTH_EMAIL,
      position: 'หัวหน้าหอผู้ป่วย',
      department: 'all',
      role: 'admin',
      approvalStatus: 'approved',
      approvedBy: safeUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
  }
}

export async function registerWithEmailPassword(params: {
  email: string;
  password: string;
  displayName: string;
  position: StaffPosition;
  department: ClinicalUnit | 'all';
}): Promise<UserProfile> {
  const cleanEmail = params.email.trim();
  const lower = cleanEmail.toLowerCase();
  if (lower === ADMIN_USERNAME || lower === ADMIN_AUTH_EMAIL.toLowerCase()) {
    throw new Error('ไม่สามารถลงทะเบียนด้วยชื่อหรืออีเมลผู้ดูแลระบบได้');
  }

  await applySessionPersistence();
  const cred = await createUserWithEmailAndPassword(
    auth,
    cleanEmail,
    params.password,
  );
  const safeName = params.displayName.trim().slice(0, 100) || 'บุคลากรพยาบาล';

  try {
    await updateProfile(cred.user, { displayName: safeName });
  } catch {
    // non-fatal
  }

  try {
    await sendEmailVerification(cred.user);
  } catch {
    // verification email is best-effort; admin approval gates access
  }

  return saveUserProfile({
    uid: cred.user.uid,
    email: cleanEmail,
    displayName: safeName,
    position: params.position,
    department: params.department,
  });
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const userRef = doc(db, 'users', safeUid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;

    const data = snap.data() as Record<string, unknown>;
    const isSelf = auth.currentUser?.uid === safeUid;
    const isBootstrapped = isSelf && isCurrentUserBootstrappedAdmin();

    // Auto-upgrade legacy bootstrapped admin doc if needed
    if (
      isBootstrapped &&
      (data.role !== 'admin' ||
        data.approvalStatus !== 'approved' ||
        !data.approvedBy)
    ) {
      await updateDoc(userRef, {
        role: 'admin',
        approvalStatus: 'approved',
        approvedBy: safeUid,
        updatedAt: serverTimestamp(),
      });
      return {
        ...mapDocToUserProfile(
          safeUid,
          data,
          auth.currentUser?.email || '',
        ),
        role: 'admin',
        approvalStatus: 'approved',
        approvedBy: safeUid,
      };
    }

    return mapDocToUserProfile(
      safeUid,
      data,
      isSelf ? auth.currentUser?.email || '' : undefined,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeCurrentUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;

  return onSnapshot(
    doc(db, 'users', safeUid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const isSelf = auth.currentUser?.uid === safeUid;
      const isBootstrapped = isSelf && isCurrentUserBootstrappedAdmin();

      if (isBootstrapped) {
        onData({
          ...mapDocToUserProfile(
            safeUid,
            data,
            auth.currentUser?.email || '',
          ),
          role: 'admin',
          approvalStatus: 'approved',
        });
        return;
      }

      onData(
        mapDocToUserProfile(
          safeUid,
          data,
          isSelf ? auth.currentUser?.email || '' : undefined,
        ),
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  position: StaffPosition;
  department: ClinicalUnit | 'all';
}): Promise<UserProfile> {
  const safeUid = sanitizeId(params.uid);
  const safeName = params.displayName.trim().slice(0, 100) || 'บุคลากรพยาบาล';
  const safeEmail = params.email.trim().slice(0, 150);
  const userPath = `users/${safeUid}`;
  const privatePath = `users/${safeUid}/private/info`;

  const userRef = doc(db, 'users', safeUid);
  const privateRef = doc(db, 'users', safeUid, 'private', 'info');

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let existingPrivateSnap;
  try {
    existingPrivateSnap = await getDoc(privateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const isBootstrappedAdmin =
    Boolean(auth.currentUser?.emailVerified) &&
    safeEmail.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  try {
    const batch = writeBatch(db);
    let finalRole: UserRole = 'user';
    let finalApproval: ApprovalStatus = 'pending';
    let finalApprovedBy = '';

    if (!existingSnap.exists()) {
      finalRole = isBootstrappedAdmin ? 'admin' : 'user';
      finalApproval = isBootstrappedAdmin ? 'approved' : 'pending';
      finalApprovedBy = isBootstrappedAdmin ? safeUid : '';

      batch.set(userRef, {
        uid: safeUid,
        displayName: safeName,
        position: params.position,
        department: params.department,
        role: finalRole,
        approvalStatus: finalApproval,
        approvedBy: finalApprovedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      if (isBootstrappedAdmin) {
        finalRole = 'admin';
        finalApproval = 'approved';
        finalApprovedBy = safeUid;
        batch.update(userRef, {
          displayName: safeName,
          position: params.position,
          department: params.department,
          role: 'admin',
          approvalStatus: 'approved',
          approvedBy: safeUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        finalRole = normalizeRole(existingData.role);
        finalApproval = normalizeApprovalStatus(
          existingData.approvalStatus,
          finalRole,
        );
        finalApprovedBy =
          typeof existingData.approvedBy === 'string'
            ? existingData.approvedBy
            : '';
        batch.update(userRef, {
          displayName: safeName,
          position: params.position,
          department: params.department,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (safeEmail.length >= 3) {
      if (!existingPrivateSnap.exists()) {
        batch.set(privateRef, {
          uid: safeUid,
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(privateRef, {
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    return {
      uid: safeUid,
      displayName: safeName,
      email: safeEmail,
      position: params.position,
      department: params.department,
      role: finalRole,
      approvalStatus: finalApproval,
      approvedBy: finalApprovedBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeWorkloadRecords(
  user: UserProfile,
  onData: (records: WorkloadRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const colRef = collection(db, 'workload_records');
  const canViewAll = user.role === 'admin' || user.role === 'supervisor';
  const q = canViewAll
    ? query(colRef, orderBy('workDate', 'desc'), limit(500))
    : query(colRef, where('ownerUid', '==', user.uid), limit(300));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: WorkloadRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          recordId: String(data.recordId || d.id),
          ownerUid: String(data.ownerUid || ''),
          staffName: String(data.staffName || ''),
          staffPosition: (data.staffPosition as StaffPosition) || 'RN',
          recordScope:
            data.recordScope === 'unit_shift' ? 'unit_shift' : 'individual',
          unit: (data.unit as ClinicalUnit) || 'hemodialysis',
          workDate: String(data.workDate || ''),
          shift: data.shift || 'morning',
          shiftHours: Number(data.shiftHours ?? 8),
          staffCount: Number(data.staffCount ?? 1),
          rnCount: Number(data.rnCount ?? 1),
          naCount: Number(data.naCount ?? 0),
          otHours: Number(data.otHours ?? 0),
          patientsCat1: Number(data.patientsCat1 ?? 0),
          stdHoursCat1: Number(data.stdHoursCat1 ?? 0),
          patientsCat2: Number(data.patientsCat2 ?? 0),
          stdHoursCat2: Number(data.stdHoursCat2 ?? 0),
          patientsCat3: Number(data.patientsCat3 ?? 0),
          stdHoursCat3: Number(data.stdHoursCat3 ?? 0),
          patientsCat4: Number(data.patientsCat4 ?? 0),
          stdHoursCat4: Number(data.stdHoursCat4 ?? 0),
          totalPatients: Number(data.totalPatients ?? 0),
          directHours: Number(data.directHours ?? 0),
          indirectHours: Number(data.indirectHours ?? 0),
          supportHours: Number(data.supportHours ?? 0),
          indirectSummary: String(data.indirectSummary || '-'),
          supportSummary: String(data.supportSummary || '-'),
          requiredHours: Number(data.requiredHours ?? 0),
          actualHours: Number(data.actualHours ?? 0),
          productivityPercent: Number(data.productivityPercent ?? 0),
          status: data.status || 'optimal',
          thresholdMode: data.thresholdMode || 'standard_110',
          notes: String(data.notes || ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });

      items.sort((a, b) => b.workDate.localeCompare(a.workDate));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'workload_records');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeActivityTemplates(
  ownerUid: string,
  onData: (templates: ActivityTemplateItem[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const safeUid = sanitizeId(ownerUid);
  const q = query(
    collection(db, 'activity_templates'),
    where('ownerUid', '==', safeUid),
    limit(200),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ActivityTemplateItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          templateId: String(data.templateId || d.id),
          ownerUid: String(data.ownerUid || safeUid),
          activityType:
            data.activityType === 'support' ? 'support' : 'indirect',
          title: String(data.title || ''),
          description: String(data.description || ''),
          category: String(data.category || ''),
          stdMinutes: Number(data.stdMinutes ?? 15),
          unitLabel: String(data.unitLabel || 'ครั้ง'),
          frequency: data.frequency || 'daily',
          defaultQty: Number(data.defaultQty ?? 0),
          sortOrder: Number(data.sortOrder ?? 0),
          isPersisted: true,
        };
      });
      items.sort((a, b) => a.sortOrder - b.sortOrder);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'activity_templates');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeAdminUsersList(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'users'), limit(250)),
    (snapshot) => {
      void (async () => {
        const rawList = snapshot.docs.map((d) =>
          mapDocToUserProfile(d.id, d.data() as Record<string, unknown>),
        );

        // Admin-only best-effort fetch of private email PII for user management console
        const withEmails = await Promise.all(
          rawList.map(async (u) => {
            try {
              const pSnap = await getDoc(
                doc(db, 'users', sanitizeId(u.uid), 'private', 'info'),
              );
              if (pSnap.exists()) {
                const email = pSnap.data()?.email;
                if (typeof email === 'string') {
                  return { ...u, email };
                }
              }
            } catch {
              // ignore individual PII read failure
            }
            return u;
          }),
        );

        const orderWeight: Record<ApprovalStatus, number> = {
          pending: 0,
          approved: 1,
          rejected: 2,
        };
        withEmails.sort((a, b) => {
          const w = orderWeight[a.approvalStatus] - orderWeight[b.approvalStatus];
          if (w !== 0) return w;
          return a.displayName.localeCompare(b.displayName, 'th');
        });
        onData(withEmails);
      })();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveWorkloadRecord(
  record: Omit<WorkloadRecord, 'createdAt' | 'updatedAt'>,
  isUpdate: boolean,
): Promise<WorkloadRecord> {
  const safeRecordId = sanitizeId(record.recordId);
  const path = `workload_records/${safeRecordId}`;
  const docRef = doc(db, 'workload_records', safeRecordId);

  try {
    if (isUpdate) {
      await updateDoc(docRef, {
        staffName: record.staffName,
        staffPosition: record.staffPosition,
        recordScope: record.recordScope,
        unit: record.unit,
        workDate: record.workDate,
        shift: record.shift,
        shiftHours: record.shiftHours,
        staffCount: record.staffCount,
        rnCount: record.rnCount,
        naCount: record.naCount,
        otHours: record.otHours,
        patientsCat1: record.patientsCat1,
        stdHoursCat1: record.stdHoursCat1,
        patientsCat2: record.patientsCat2,
        stdHoursCat2: record.stdHoursCat2,
        patientsCat3: record.patientsCat3,
        stdHoursCat3: record.stdHoursCat3,
        patientsCat4: record.patientsCat4,
        stdHoursCat4: record.stdHoursCat4,
        totalPatients: record.totalPatients,
        directHours: record.directHours ?? 0,
        indirectHours: record.indirectHours ?? 0,
        supportHours: record.supportHours ?? 0,
        indirectSummary: (record.indirectSummary ?? '-').slice(0, 1000),
        supportSummary: (record.supportSummary ?? '-').slice(0, 1000),
        requiredHours: record.requiredHours,
        actualHours: record.actualHours,
        productivityPercent: record.productivityPercent,
        status: record.status,
        thresholdMode: record.thresholdMode,
        notes: (record.notes ?? '').slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        recordId: safeRecordId,
        ownerUid: sanitizeId(record.ownerUid),
        staffName: record.staffName,
        staffPosition: record.staffPosition,
        recordScope: record.recordScope,
        unit: record.unit,
        workDate: record.workDate,
        shift: record.shift,
        shiftHours: record.shiftHours,
        staffCount: record.staffCount,
        rnCount: record.rnCount,
        naCount: record.naCount,
        otHours: record.otHours,
        patientsCat1: record.patientsCat1,
        stdHoursCat1: record.stdHoursCat1,
        patientsCat2: record.patientsCat2,
        stdHoursCat2: record.stdHoursCat2,
        patientsCat3: record.patientsCat3,
        stdHoursCat3: record.stdHoursCat3,
        patientsCat4: record.patientsCat4,
        stdHoursCat4: record.stdHoursCat4,
        totalPatients: record.totalPatients,
        directHours: record.directHours ?? 0,
        indirectHours: record.indirectHours ?? 0,
        supportHours: record.supportHours ?? 0,
        indirectSummary: (record.indirectSummary ?? '-').slice(0, 1000),
        supportSummary: (record.supportSummary ?? '-').slice(0, 1000),
        requiredHours: record.requiredHours,
        actualHours: record.actualHours,
        productivityPercent: record.productivityPercent,
        status: record.status,
        thresholdMode: record.thresholdMode,
        notes: (record.notes ?? '').slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      ...record,
      recordId: safeRecordId,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteWorkloadRecord(recordId: string): Promise<void> {
  const safeId = sanitizeId(recordId);
  const path = `workload_records/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workload_records', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function buildScopedTemplateId(
  ownerUid: string,
  rawTemplateId: string,
): string {
  const safeUidPrefix = `${sanitizeId(ownerUid).slice(0, 24)}_`;
  const cleaned = sanitizeId(rawTemplateId);
  const combined = cleaned.startsWith(safeUidPrefix)
    ? cleaned
    : `${safeUidPrefix}${cleaned}`;
  return combined.slice(0, 128);
}

function sanitizeTemplateFields(
  ownerUid: string,
  item: ActivityTemplateItem,
  scopedId: string,
) {
  const activityType: ActivityType =
    item.activityType === 'support' ? 'support' : 'indirect';
  return {
    templateId: scopedId,
    ownerUid: sanitizeId(ownerUid),
    activityType,
    title: item.title.trim().slice(0, 120) || 'กิจกรรมพยาบาล',
    description: (item.description || '').trim().slice(0, 300),
    category: item.category.trim().slice(0, 80) || 'ทั่วไป',
    stdMinutes: Math.max(1, Math.min(1440, Number(item.stdMinutes) || 15)),
    unitLabel: item.unitLabel.trim().slice(0, 30) || 'ครั้ง',
    frequency: item.frequency || 'daily',
    defaultQty: Math.max(0, Math.min(1000, Number(item.defaultQty) || 0)),
    sortOrder: Math.max(0, Math.min(10000, Number(item.sortOrder) || 0)),
  };
}

export async function saveActivityTemplateItem(
  ownerUid: string,
  item: ActivityTemplateItem,
): Promise<ActivityTemplateItem> {
  const scopedId = buildScopedTemplateId(ownerUid, item.templateId);
  const path = `activity_templates/${scopedId}`;
  const docRef = doc(db, 'activity_templates', scopedId);
  const payload = sanitizeTemplateFields(ownerUid, item, scopedId);

  let existing;
  try {
    existing = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (existing.exists()) {
      await updateDoc(docRef, {
        activityType: payload.activityType,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        stdMinutes: payload.stdMinutes,
        unitLabel: payload.unitLabel,
        frequency: payload.frequency,
        defaultQty: payload.defaultQty,
        sortOrder: payload.sortOrder,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      ...payload,
      isPersisted: true,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      existing.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function saveActivityTemplatesBatch(
  ownerUid: string,
  items: ActivityTemplateItem[],
): Promise<void> {
  const safeUid = sanitizeId(ownerUid);
  const batch = writeBatch(db);

  for (const item of items) {
    const scopedId = buildScopedTemplateId(safeUid, item.templateId);
    const path = `activity_templates/${scopedId}`;
    const docRef = doc(db, 'activity_templates', scopedId);
    const payload = sanitizeTemplateFields(safeUid, item, scopedId);

    let existing;
    try {
      existing = await getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (existing.exists()) {
      batch.update(docRef, {
        activityType: payload.activityType,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        stdMinutes: payload.stdMinutes,
        unitLabel: payload.unitLabel,
        frequency: payload.frequency,
        defaultQty: payload.defaultQty,
        sortOrder: payload.sortOrder,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'activity_templates');
  }
}

export async function deleteActivityTemplateItem(
  ownerUid: string,
  templateId: string,
): Promise<void> {
  const scopedId = buildScopedTemplateId(ownerUid, templateId);
  const path = `activity_templates/${scopedId}`;
  try {
    const docRef = doc(db, 'activity_templates', scopedId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await deleteDoc(docRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpdateUserAccess(params: {
  actorUid: string;
  targetUid: string;
  displayName?: string;
  position?: StaffPosition;
  department?: ClinicalUnit | 'all';
  role?: UserRole;
  approvalStatus?: ApprovalStatus;
}): Promise<void> {
  const safeTargetUid = sanitizeId(params.targetUid);
  const safeActorUid = sanitizeId(params.actorUid);
  const userPath = `users/${safeTargetUid}`;
  const userRef = doc(db, 'users', safeTargetUid);
  const adminRef = doc(db, 'admins', safeTargetUid);
  const supervisorRef = doc(db, 'supervisors', safeTargetUid);

  let currentSnap;
  try {
    currentSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!currentSnap.exists()) {
    throw new Error('ไม่พบข้อมูลผู้ใช้งานในฐานข้อมูล');
  }

  const currentData = currentSnap.data() as Record<string, unknown>;
  const currentRole = normalizeRole(currentData.role);
  const currentApproval = normalizeApprovalStatus(
    currentData.approvalStatus,
    currentRole,
  );

  const nextDisplayName =
    params.displayName !== undefined
      ? params.displayName.trim().slice(0, 100) ||
        String(currentData.displayName || 'บุคลากรพยาบาล')
      : String(currentData.displayName || 'บุคลากรพยาบาล');
  const nextPosition =
    params.position ?? ((currentData.position as StaffPosition) || 'RN');
  const nextDepartment =
    params.department ??
    ((currentData.department as ClinicalUnit | 'all') || 'hemodialysis');
  const nextRole = params.role ?? currentRole;
  const nextApproval = params.approvalStatus ?? currentApproval;

  let adminSnap;
  let supSnap;
  try {
    [adminSnap, supSnap] = await Promise.all([
      getDoc(adminRef),
      getDoc(supervisorRef),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${safeTargetUid}`);
  }

  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      displayName: nextDisplayName,
      position: nextPosition,
      department: nextDepartment,
      role: nextRole,
      approvalStatus: nextApproval,
      approvedBy: safeActorUid,
      updatedAt: serverTimestamp(),
    });

    if (nextApproval === 'approved' && nextRole === 'admin') {
      batch.set(adminRef, {
        uid: safeTargetUid,
        grantedBy: safeActorUid,
        createdAt: serverTimestamp(),
      });
      if (supSnap.exists()) {
        batch.delete(supervisorRef);
      }
    } else if (nextApproval === 'approved' && nextRole === 'supervisor') {
      batch.set(supervisorRef, {
        uid: safeTargetUid,
        grantedBy: safeActorUid,
        createdAt: serverTimestamp(),
      });
      if (adminSnap.exists() && safeTargetUid !== safeActorUid) {
        batch.delete(adminRef);
      }
    } else {
      if (adminSnap.exists() && safeTargetUid !== safeActorUid) {
        batch.delete(adminRef);
      }
      if (supSnap.exists()) {
        batch.delete(supervisorRef);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function adminDeleteUser(
  actorUid: string,
  targetUid: string,
): Promise<void> {
  const safeActorUid = sanitizeId(actorUid);
  const safeTargetUid = sanitizeId(targetUid);
  if (safeActorUid === safeTargetUid) {
    throw new Error('ไม่สามารถลบบัญชีของตนเองได้');
  }

  const userPath = `users/${safeTargetUid}`;
  const userRef = doc(db, 'users', safeTargetUid);
  const privateRef = doc(db, 'users', safeTargetUid, 'private', 'info');
  const adminRef = doc(db, 'admins', safeTargetUid);
  const supervisorRef = doc(db, 'supervisors', safeTargetUid);

  try {
    const [privateSnap, adminSnap, supSnap] = await Promise.all([
      getDoc(privateRef),
      getDoc(adminRef),
      getDoc(supervisorRef),
    ]);

    const batch = writeBatch(db);
    if (privateSnap.exists()) batch.delete(privateRef);
    if (adminSnap.exists()) batch.delete(adminRef);
    if (supSnap.exists()) batch.delete(supervisorRef);
    batch.delete(userRef);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function adminClearAllOperationalData(): Promise<{
  deletedRecords: number;
  deletedTemplates: number;
}> {
  let deletedRecords = 0;
  let deletedTemplates = 0;

  try {
    const [recordsSnap, templatesSnap] = await Promise.all([
      getDocs(collection(db, 'workload_records')),
      getDocs(collection(db, 'activity_templates')),
    ]);

    const targets = [
      ...recordsSnap.docs.map((d) => ({ ref: d.ref, kind: 'record' as const })),
      ...templatesSnap.docs.map((d) => ({
        ref: d.ref,
        kind: 'template' as const,
      })),
    ];

    for (let i = 0; i < targets.length; i += 400) {
      const chunk = targets.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.delete(item.ref);
        if (item.kind === 'record') {
          deletedRecords += 1;
        } else {
          deletedTemplates += 1;
        }
      }
      await batch.commit();
    }

    return { deletedRecords, deletedTemplates };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'workload_records');
  }
}

export async function ensureEmptySampleDatabaseOnce(adminUid: string): Promise<{
  autoCleared: boolean;
  deletedRecords: number;
  deletedTemplates: number;
}> {
  const safeUid = sanitizeId(adminUid);
  const bootstrapRef = doc(db, 'system_config', 'database_bootstrap');
  const path = 'system_config/database_bootstrap';

  try {
    const snap = await getDoc(bootstrapRef);
    if (snap.exists() && snap.data()?.autoClearedSampleData === true) {
      return {
        autoCleared: false,
        deletedRecords: 0,
        deletedTemplates: 0,
      };
    }

    const { deletedRecords, deletedTemplates } =
      await adminClearAllOperationalData();

    await setDoc(bootstrapRef, {
      configId: 'database_bootstrap',
      autoClearedSampleData: true,
      clearedRecords: deletedRecords,
      clearedTemplates: deletedTemplates,
      clearedBy: safeUid,
      clearedAt: serverTimestamp(),
    });

    return {
      autoCleared: true,
      deletedRecords,
      deletedTemplates,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
