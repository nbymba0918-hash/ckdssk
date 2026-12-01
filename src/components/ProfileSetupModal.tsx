import React, { useState } from 'react';
import { UserCheck, X } from 'lucide-react';
import { saveUserProfile } from '../services/firebaseService';
import type { ClinicalUnit, StaffPosition, UserProfile } from '../types/nursing';

interface ProfileSetupModalProps {
  uid: string;
  email: string;
  defaultDisplayName: string;
  existingProfile: UserProfile | null;
  onCompleted: (profile: UserProfile) => void;
  onClose?: () => void;
}

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  uid,
  email,
  defaultDisplayName,
  existingProfile,
  onCompleted,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || defaultDisplayName || '',
  );
  const [position, setPosition] = useState<StaffPosition>(
    existingProfile?.position || 'RN',
  );
  const [department, setDepartment] = useState<ClinicalUnit | 'all'>(
    existingProfile?.department || 'hemodialysis',
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setErrorMsg('กรุณาระบุชื่อ-นามสกุลผู้ปฏิบัติงาน');
      return;
    }
    setSaving(true);
    setErrorMsg('');

    try {
      const profile = await saveUserProfile({
        uid,
        email,
        displayName,
        position,
        department,
      });
      setSaving(false);
      onCompleted(profile);
    } catch (err) {
      setSaving(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถบันทึกข้อมูลบุคลากรลงฐานข้อมูล Firebase ได้',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {existingProfile
                  ? 'แก้ไขข้อมูลบุคลากรพยาบาล'
                  : 'ตั้งค่าข้อมูลบุคลากรครั้งแรก'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                เชื่อมบัญชี Google กับฐานข้อมูล Firebase (ckdssk)
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {email && (
            <div className="px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg text-xs text-[var(--text-secondary)]">
              บัญชี Google: <strong className="text-[var(--text-primary)]">{email}</strong>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              ชื่อ-นามสกุล (สำหรับแสดงในรายงานรายเวร)
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="เช่น พว.สมศรี ใจดี"
              className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                ตำแหน่ง
              </label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as StaffPosition)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
              >
                <option value="RN">พยาบาลวิชาชีพ (RN)</option>
                <option value="PN">ผู้ช่วยพยาบาล (PN)</option>
                <option value="NA">ผู้ช่วยเหลือคนไข้ (NA)</option>
                <option value="หัวหน้าหอผู้ป่วย">หัวหน้าหอผู้ป่วย</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                หน่วยงานหลัก
              </label>
              <select
                value={department}
                onChange={(e) =>
                  setDepartment(e.target.value as ClinicalUnit | 'all')
                }
                className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
              >
                <option value="hemodialysis">หน่วยไตเทียม</option>
                <option value="psych_ipd">จิตเวช IPD</option>
                <option value="psych_opd">จิตเวช OPD</option>
                <option value="all">ดูแลทั้ง 2 แผนก</option>
              </select>
            </div>
          </div>

          {!existingProfile && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-lg text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              หมายเหตุ: บัญชีที่ลงทะเบียนใหม่จะต้องรอการอนุมัติและกำหนดระดับสิทธิ์จากผู้ดูแลระบบ (Admin) ก่อนจึงจะบันทึกค่างานได้
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] hover:opacity-85 rounded-lg"
              >
                ยกเลิก
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลเข้าสู่ระบบ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
