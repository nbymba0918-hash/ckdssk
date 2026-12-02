import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import { STAFF_POSITION_OPTIONS } from '../constants/standards';
import {
  adminClearAllOperationalData,
  adminDeleteUser,
  adminUpdateUserAccess,
} from '../services/firebaseService';
import type {
  ApprovalStatus,
  ClinicalUnit,
  StaffPosition,
  UserProfile,
  UserRole,
} from '../types/nursing';

interface UserManagementViewProps {
  currentUser: UserProfile | null;
  users: UserProfile[];
  onRequireAuth: () => void;
}

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  admin: {
    label: '1. ผู้ดูแลระบบ (Admin)',
    shortLabel: 'Admin',
    description: 'เข้าถึงทุกฟังก์ชัน + อนุมัติผู้ใช้งานและกำหนดระดับสิทธิ์',
    badgeClass:
      'bg-violet-500/15 text-violet-800 eyecare:text-violet-900 dark:text-violet-300 border border-violet-500/25',
    icon: ShieldCheck,
  },
  supervisor: {
    label: '2. หัวหน้างาน (Supervisor)',
    shortLabel: 'หัวหน้างาน',
    description: 'เข้าถึงได้ทุกฟังก์ชันและข้อมูลทีม ยกเว้นจัดการผู้ใช้งาน',
    badgeClass:
      'bg-blue-500/15 text-blue-800 eyecare:text-blue-900 dark:text-blue-300 border border-blue-500/25',
    icon: UserCog,
  },
  user: {
    label: '3. ผู้ปฏิบัติงาน (User)',
    shortLabel: 'User',
    description: 'เข้าถึงเฉพาะบันทึก/คำนวณค่างาน และดูแดชบอร์ดของตนเอง',
    badgeClass:
      'bg-teal-500/15 text-teal-800 eyecare:text-teal-900 dark:text-teal-300 border border-teal-500/25',
    icon: UserCheck,
  },
};

const APPROVAL_META: Record<
  ApprovalStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pending: {
    label: 'รออนุมัติ',
    badgeClass:
      'bg-amber-500/15 text-amber-800 eyecare:text-amber-900 dark:text-amber-300 border border-amber-500/30',
    icon: Clock,
  },
  approved: {
    label: 'อนุมัติแล้ว',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 eyecare:text-emerald-900 dark:text-emerald-300 border border-emerald-500/30',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'ไม่อนุมัติ / ระงับ',
    badgeClass:
      'bg-rose-500/15 text-rose-800 eyecare:text-rose-900 dark:text-rose-300 border border-rose-500/30',
    icon: XCircle,
  },
};

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  currentUser,
  users,
  onRequireAuth,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [pendingRoleDrafts, setPendingRoleDrafts] = useState<
    Record<string, UserRole>
  >({});
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [confirmResetDb, setConfirmResetDb] = useState(false);
  const [resettingDb, setResettingDb] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAdmin = currentUser?.role === 'admin' && currentUser?.approvalStatus === 'approved';

  const counts = useMemo(() => {
    const total = users.length;
    const pending = users.filter((u) => u.approvalStatus === 'pending').length;
    const approved = users.filter((u) => u.approvalStatus === 'approved').length;
    const rejected = users.filter((u) => u.approvalStatus === 'rejected').length;
    return { total, pending, approved, rejected };
  }, [users]);

  const pendingUsers = useMemo(
    () => users.filter((u) => u.approvalStatus === 'pending'),
    [users],
  );

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.approvalStatus !== statusFilter) return false;
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hitName = u.displayName.toLowerCase().includes(q);
        const hitEmail = (u.email || '').toLowerCase().includes(q);
        const hitPos = u.position.toLowerCase().includes(q);
        if (!hitName && !hitEmail && !hitPos) return false;
      }
      return true;
    });
  }, [users, statusFilter, roleFilter, searchQuery]);

  const runUserUpdate = async (
    target: UserProfile,
    updates: {
      position?: StaffPosition;
      department?: ClinicalUnit | 'all';
      role?: UserRole;
      approvalStatus?: ApprovalStatus;
    },
    successText: string,
  ) => {
    if (!currentUser) return;
    setBusyUid(target.uid);
    setFeedback('');
    setErrorMsg('');
    try {
      await adminUpdateUserAccess({
        actorUid: currentUser.uid,
        targetUid: target.uid,
        ...updates,
      });
      setFeedback(successText);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถอัปเดตข้อมูลผู้ใช้งานได้',
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUser = async (target: UserProfile) => {
    if (!currentUser || target.uid === currentUser.uid) return;
    setBusyUid(target.uid);
    setFeedback('');
    setErrorMsg('');
    try {
      await adminDeleteUser(currentUser.uid, target.uid);
      setConfirmDeleteUid(null);
      setFeedback(`ลบบัญชีของ ${target.displayName} ออกจากระบบเรียบร้อยแล้ว`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถลบผู้ใช้งานได้',
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleResetOperationalDb = async () => {
    if (!isAdmin) return;
    setResettingDb(true);
    setFeedback('');
    setErrorMsg('');
    try {
      const { deletedRecords, deletedTemplates } =
        await adminClearAllOperationalData();
      setConfirmResetDb(false);
      setFeedback(
        `ล้างฐานข้อมูลเรียบร้อยแล้ว (ลบบันทึกค่างาน ${deletedRecords} รายการ และชุดกิจกรรม ${deletedTemplates} รายการ) พร้อมบันทึกข้อมูลจริง`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถล้างข้อมูลฐานระบบได้',
      );
    } finally {
      setResettingDb(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          จัดการผู้ใช้งานระบบ (Admin Only)
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ (Admin) เพื่ออนุมัติผู้ใช้งานและกำหนดลำดับชั้นสิทธิ์
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
        >
          เข้าสู่ระบบด้วย Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ (Admin เท่านั้น)
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          บัญชีของคุณ ({currentUser.displayName}) อยู่ในระดับ{' '}
          <strong>{ROLE_META[currentUser.role].label}</strong> จึงไม่สามารถเข้าถึงเมนูจัดการผู้ใช้งานและอนุมัติสิทธิ์ได้
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + 3-Tier RBAC Hierarchy Overview */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                ระบบควบคุมสิทธิ์และอนุมัติผู้ใช้งาน · เฉพาะผู้ดูแลระบบ (Admin)
              </p>
              <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                จัดการผู้ใช้งานระบบและลำดับชั้นการเข้าถึงข้อมูล
              </h1>
            </div>
          </div>

          {(feedback || errorMsg) && (
            <div
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                errorMsg
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              {errorMsg || feedback}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['admin', 'supervisor', 'user'] as UserRole[]).map((roleKey) => {
            const meta = ROLE_META[roleKey];
            const Icon = meta.icon;
            return (
              <div
                key={roleKey}
                className="p-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-start gap-3"
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    {meta.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-relaxed">
                    {meta.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">ผู้ใช้งานทั้งหมด</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {counts.total}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-500/15 text-[var(--text-secondary)] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">รออนุมัติจาก Admin</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-amber-700 dark:text-amber-300">
              {counts.pending}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">อนุมัติใช้งานแล้ว</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#0B6E4F] dark:text-emerald-400">
              {counts.approved}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">ไม่อนุมัติ / ระงับ</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-rose-700 dark:text-rose-300">
              {counts.rejected}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
            <XCircle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Pending Approval Spotlight */}
      {pendingUsers.length > 0 && (
        <section className="bg-amber-500/8 border border-amber-500/30 rounded-xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                คำขอรออนุมัติเข้าใช้งานระบบ ({pendingUsers.length} รายการ)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                เลือกระดับสิทธิ์ (User / หัวหน้างาน / Admin) แล้วกดอนุมัติเพื่อให้ผู้ใช้งานเริ่มเข้าใช้งานได้
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingUsers.map((u) => {
              const chosenRole = pendingRoleDrafts[u.uid] ?? u.role;
              const isBusy = busyUid === u.uid;
              return (
                <div
                  key={u.uid}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                      {u.displayName}
                    </div>
                    {u.email && (
                      <div className="text-xs font-mono-tabular text-[var(--text-muted)] truncate">
                        {u.email}
                      </div>
                    )}
                    <div className="mt-1 text-xs text-[var(--text-secondary)]">
                      ตำแหน่ง: {u.position} · หน่วยงาน:{' '}
                      {u.department === 'all'
                        ? 'ทุกแผนก'
                        : u.department === 'hemodialysis'
                          ? 'หน่วยไตเทียม'
                          : u.department === 'psych_ipd'
                            ? 'จิตเวช IPD'
                            : 'จิตเวช OPD'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      disabled={isBusy}
                      value={chosenRole}
                      onChange={(e) =>
                        setPendingRoleDrafts((prev) => ({
                          ...prev,
                          [u.uid]: e.target.value as UserRole,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                    >
                      <option value="user">3. User (บันทึก+แดชบอร์ด)</option>
                      <option value="supervisor">2. หัวหน้างาน</option>
                      <option value="admin">1. Admin</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runUserUpdate(
                          u,
                          {
                            role: chosenRole,
                            approvalStatus: 'approved',
                          },
                          `อนุมัติ ${u.displayName} ในระดับ ${ROLE_META[chosenRole].shortLabel} เรียบร้อยแล้ว`,
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      อนุมัติ
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runUserUpdate(
                          u,
                          { approvalStatus: 'rejected' },
                          `ไม่อนุมัติบัญชี ${u.displayName} เรียบร้อยแล้ว`,
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 rounded-lg transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      ไม่อนุมัติ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Users Directory & Access Control Table */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              รายชื่อผู้ใช้งานทั้งหมดในระบบ ({filteredUsers.length} บัญชี)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              ปรับเปลี่ยนตำแหน่ง หน่วยงาน ระดับสิทธิ์ หรือระงับการเข้าใช้งานได้ทันที (มีผลกับฐานข้อมูล Firebase)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ หรืออีเมล..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | ApprovalStatus)
              }
              className="px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
            >
              <option value="all">ทุกสถานะอนุมัติ</option>
              <option value="pending">รออนุมัติ</option>
              <option value="approved">อนุมัติแล้ว</option>
              <option value="rejected">ไม่อนุมัติ / ระงับ</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
            >
              <option value="all">ทุกระดับสิทธิ์</option>
              <option value="admin">1. Admin</option>
              <option value="supervisor">2. หัวหน้างาน</option>
              <option value="user">3. User</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                <th className="py-3 px-4">ชื่อผู้ใช้งาน · อีเมล</th>
                <th className="py-3 px-4">ตำแหน่ง</th>
                <th className="py-3 px-4">หน่วยงานหลัก</th>
                <th className="py-3 px-4">ระดับสิทธิ์ (RBAC)</th>
                <th className="py-3 px-4">สถานะการอนุมัติ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-[var(--text-muted)]"
                  >
                    ไม่พบผู้ใช้งานตามเงื่อนไขที่ค้นหา
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.uid === currentUser.uid;
                  const isBusy = busyUid === u.uid;
                  const approvalMeta = APPROVAL_META[u.approvalStatus];
                  const ApprovalIcon = approvalMeta.icon;

                  return (
                    <tr key={u.uid} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {u.displayName}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
                              (คุณ)
                            </span>
                          )}
                        </div>
                        {u.email && (
                          <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                            {u.email}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <select
                          disabled={isBusy}
                          value={u.position}
                          onChange={(e) =>
                            void runUserUpdate(
                              u,
                              { position: e.target.value as StaffPosition },
                              `อัปเดตตำแหน่งของ ${u.displayName} เรียบร้อยแล้ว`,
                            )
                          }
                          className="px-2 py-1 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-md"
                        >
                          {STAFF_POSITION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.shortLabel}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          disabled={isBusy}
                          value={u.department}
                          onChange={(e) =>
                            void runUserUpdate(
                              u,
                              { department: e.target.value as ClinicalUnit | 'all' },
                              `ปรับหน่วยงานของ ${u.displayName} เรียบร้อยแล้ว`,
                            )
                          }
                          className="px-2 py-1 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-md"
                        >
                          <option value="hemodialysis">หน่วยไตเทียม</option>
                          <option value="psych_ipd">จิตเวช IPD</option>
                          <option value="psych_opd">จิตเวช OPD</option>
                          <option value="all">ดูแลทั้ง 2 แผนก</option>
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        {isSelf ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${ROLE_META[u.role].badgeClass}`}
                          >
                            {ROLE_META[u.role].label}
                          </span>
                        ) : (
                          <select
                            disabled={isBusy}
                            value={u.role}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              void runUserUpdate(
                                u,
                                { role: nextRole },
                                `ปรับระดับสิทธิ์ของ ${u.displayName} เป็น ${ROLE_META[nextRole].label} เรียบร้อยแล้ว`,
                              );
                            }}
                            className="px-2.5 py-1 text-xs font-medium bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-md"
                          >
                            <option value="user">3. ผู้ปฏิบัติงาน (User)</option>
                            <option value="supervisor">2. หัวหน้างาน (Supervisor)</option>
                            <option value="admin">1. ผู้ดูแลระบบ (Admin)</option>
                          </select>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${approvalMeta.badgeClass}`}
                        >
                          <ApprovalIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{approvalMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-xs text-[var(--text-muted)]">
                            บัญชีของคุณ
                          </span>
                        ) : confirmDeleteUid === u.uid ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteUser(u)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUid(null)}
                              className="px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded-md"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {u.approvalStatus !== 'approved' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void runUserUpdate(
                                    u,
                                    { approvalStatus: 'approved' },
                                    `อนุมัติสิทธิ์ให้ ${u.displayName} เรียบร้อยแล้ว`,
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-md"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                อนุมัติ
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void runUserUpdate(
                                    u,
                                    { approvalStatus: 'rejected' },
                                    `ระงับการใช้งานของ ${u.displayName} เรียบร้อยแล้ว`,
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 rounded-md"
                              >
                                ระงับสิทธิ์
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              title="ลบบัญชีผู้ใช้นี้"
                              onClick={() => setConfirmDeleteUid(u.uid)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Admin-only Reset Operational Database Section */}
      <section className="bg-[var(--bg-surface)] border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                ล้างข้อมูลทดสอบ/ตัวอย่างในฐานข้อมูล Firebase (Reset to Empty Database)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                ลบรายการบันทึกค่างานรายเวรและชุดกิจกรรมงานรอง/งานสนับสนุนทั้งหมดในฐานข้อมูล{' '}
                <strong className="text-[var(--text-primary)]">ckdssk</strong>{' '}
                เพื่อให้เริ่มต้นบันทึกข้อมูลใช้งานจริงจากฐานข้อมูลเปล่า (บัญชีผู้ใช้งานและสิทธิ์จะยังคงอยู่)
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {confirmResetDb ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={() => void handleResetOperationalDb()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {resettingDb ? 'กำลังล้างฐานข้อมูล...' : 'ยืนยันลบข้อมูลทั้งหมด'}
                </button>
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={() => setConfirmResetDb(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] hover:opacity-85 rounded-lg"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetDb(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ล้างข้อมูลค่างานทั้งหมดเป็นฐานเปล่า
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
