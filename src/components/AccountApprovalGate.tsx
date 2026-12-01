import React from 'react';
import {
  Clock,
  LogOut,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { UNIT_STANDARDS } from '../constants/standards';
import type { UserProfile } from '../types/nursing';

interface AccountApprovalGateProps {
  userProfile: UserProfile;
  onEditProfile: () => void;
  onSignOut: () => void;
}

export const AccountApprovalGate: React.FC<AccountApprovalGateProps> = ({
  userProfile,
  onEditProfile,
  onSignOut,
}) => {
  const isRejected = userProfile.approvalStatus === 'rejected';
  const deptLabel =
    userProfile.department === 'all'
      ? 'ดูแลทั้ง 2 แผนก (ไตเทียม + จิตเวช)'
      : UNIT_STANDARDS[userProfile.department].shortNameTh;

  return (
    <div className="max-w-xl mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
            isRejected
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          }`}
        >
          {isRejected ? (
            <ShieldAlert className="w-7 h-7" />
          ) : (
            <Clock className="w-7 h-7" />
          )}
        </div>

        <h1 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
          {isRejected
            ? 'บัญชีของคุณถูกระงับหรือไม่ได้รับการอนุมัติ'
            : 'บัญชีอยู่ระหว่างรอการอนุมัติจากผู้ดูแลระบบ (Admin)'}
        </h1>

        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          {isRejected
            ? 'ผู้ดูแลระบบไม่ได้อนุมัติสิทธิ์การเข้าใช้งานสำหรับบัญชีนี้ในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ (Admin) ของแผนกไตเทียมและจิตเวช โรงพยาบาลสังขละบุรี'
            : 'ระบบได้บันทึกคำขอลงทะเบียนของคุณเรียบร้อยแล้ว กรุณารอผู้ดูแลระบบ (Admin) อนุมัติสิทธิ์และกำหนดระดับการเข้าถึง หน้าจอนี้จะปลดล็อกให้อัตโนมัติทันทีที่ได้รับการอนุมัติ'}
        </p>

        <div className="mt-6 w-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-4 text-left space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">ชื่อ-นามสกุล</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {userProfile.displayName}
            </span>
          </div>
          {userProfile.email && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">อีเมลผู้ใช้งาน</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">
                {userProfile.email}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">ตำแหน่ง · หน่วยงาน</span>
            <span className="text-[var(--text-primary)]">
              {userProfile.position} · {deptLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">สถานะคำขอ</span>
            <span
              className={`font-semibold ${
                isRejected
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {isRejected ? 'ไม่ได้รับการอนุมัติ' : 'รออนุมัติจาก Admin'}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!isRejected && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 border border-[var(--border-subtle)] rounded-lg transition-colors"
            >
              <UserCog className="w-3.5 h-3.5" />
              แก้ไขข้อมูลส่วนตัวที่ลงทะเบียน
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-700 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  );
};
