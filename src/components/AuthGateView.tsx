import React, { useState } from 'react';
import {
  AlertCircle,
  Database,
  Eye,
  Lock,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from 'lucide-react';
import type {
  ClinicalUnit,
  StaffPosition,
  ThemeMode,
} from '../types/nursing';

export interface RegistrationDraft {
  displayName: string;
  position: StaffPosition;
  department: ClinicalUnit | 'all';
}

interface AuthGateViewProps {
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  signingIn: boolean;
  errorMsg: string;
  onLoginWithGoogle: () => Promise<void>;
  onRegisterWithGoogle: (draft: RegistrationDraft) => Promise<void>;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  themeMode,
  onChangeTheme,
  signingIn,
  errorMsg,
  onLoginWithGoogle,
  onRegisterWithGoogle,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [position, setPosition] = useState<StaffPosition>('RN');
  const [department, setDepartment] = useState<ClinicalUnit | 'all'>('hemodialysis');
  const [formError, setFormError] = useState('');

  const themeOptions: {
    id: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeClass: string;
  }[] = [
    {
      id: 'light',
      label: 'สว่าง',
      icon: Sun,
      activeClass:
        'bg-white text-amber-700 shadow-xs border border-slate-200',
    },
    {
      id: 'eyecare',
      label: 'ถนอมสายตา',
      icon: Eye,
      activeClass:
        'bg-[#FBF8F0] text-emerald-800 shadow-xs border border-[#C9C0AA]',
    },
    {
      id: 'dark',
      label: 'โหมดมืด',
      icon: Moon,
      activeClass:
        'bg-slate-800 text-sky-300 shadow-xs border border-slate-700',
    },
  ];

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setFormError('กรุณากรอกชื่อ-นามสกุลก่อนลงทะเบียนเข้าใช้งาน');
      return;
    }
    setFormError('');
    void onRegisterWithGoogle({
      displayName: trimmed,
      position,
      department,
    });
  };

  const combinedError = formError || errorMsg;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      <header className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/Logo_SK_26693d5e.png`}
              alt="โรงพยาบาลสังขละบุรี"
              className="w-9 h-9 object-contain shrink-0 rounded-full bg-white p-0.5"
            />
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] truncate">
                โรงพยาบาลสังขละบุรี
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                ระบบคำนวณค่างานแผนกไตเทียมและจิตเวช
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label="โหมดการแสดงผลหน้าจอ"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-muted)] border border-[var(--border-subtle)] shrink-0"
          >
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? opt.activeClass
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-lg">
          {/* Left Context Panel */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-gradient-to-br from-[#0B6E4F] to-[#084D37] text-white flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white/15 text-xs font-medium">
                <Lock className="w-3.5 h-3.5" />
                ระบบยืนยันตัวตนก่อนเข้าใช้งาน
              </div>

              <h1 className="mt-5 text-xl sm:text-2xl font-bold leading-snug">
                ระบบบันทึกและประเมินค่างานพยาบาล (Nursing Productivity)
              </h1>
              <p className="mt-3 text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                สำหรับบุคลากรพยาบาลแผนกไตเทียมและจิตเวช โรงพยาบาลสังขละบุรี
                กรุณาเข้าสู่ระบบหรือลงทะเบียนผู้ใช้งานใหม่ทุกครั้งก่อนเข้าบันทึกข้อมูลจริง
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15 text-xs text-emerald-50/90">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                <span>
                  ควบคุมสิทธิ์ตามลำดับชั้น (1. Admin · 2. หัวหน้างาน · 3. User)
                  และต้องผ่านการอนุมัติจากผู้ดูแลระบบ
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Database className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                <span>
                  เชื่อมต่อฐานข้อมูลจริง Firebase Firestore (ckdssk) แบบเรียลไทม์
                </span>
              </div>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8">
            <div className="flex p-1 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setFormError('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                  mode === 'login'
                    ? 'bg-[var(--bg-surface)] text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LogIn className="w-4 h-4" />
                เข้าสู่ระบบ (Login)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setFormError('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                  mode === 'register'
                    ? 'bg-[var(--bg-surface)] text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                ลงทะเบียนใหม่ (Register)
              </button>
            </div>

            {combinedError && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2 break-words">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{combinedError}</span>
              </div>
            )}

            {mode === 'login' ? (
              <div className="mt-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    เข้าสู่ระบบผู้ใช้งาน
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    ใช้บัญชี Google ที่ลงทะเบียนและได้รับการอนุมัติจากผู้ดูแลระบบแล้วเพื่อเข้าสู่ระบบ
                    (ระบบจะให้ยืนยันตัวตนใหม่เมื่อเปิดหน้าต่างเบราว์เซอร์ใหม่)
                  </p>
                </div>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onLoginWithGoogle()}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-xl transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {signingIn ? 'กำลังตรวจสอบบัญชี Google...' : 'เข้าสู่ระบบด้วย Google'}
                </button>

                <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1.5">
                  <div className="font-semibold text-[var(--text-primary)]">
                    ยังไม่มีบัญชีผู้ใช้งานในระบบ?
                  </div>
                  <p>
                    สลับไปที่แท็บ{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setFormError('');
                      }}
                      className="font-semibold text-[#0B6E4F] dark:text-emerald-400 underline"
                    >
                      ลงทะเบียนใหม่ (Register)
                    </button>{' '}
                    เพื่อกรอกชื่อ-นามสกุล ตำแหน่ง และหน่วยงานก่อนยืนยันด้วย Google
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    ลงทะเบียนผู้ใช้งานใหม่
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    ระบุข้อมูลบุคลากรแล้วกดยืนยันด้วยบัญชี Google เพื่อส่งคำขอให้ Admin อนุมัติสิทธิ์
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    ชื่อ-นามสกุล (แสดงในแดชบอร์ดและรายงานรายเวร)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="เช่น พว.สมศรี ใจดี"
                    className="w-full px-3 py-2.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ตำแหน่ง
                    </label>
                    <select
                      value={position}
                      onChange={(e) =>
                        setPosition(e.target.value as StaffPosition)
                      }
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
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
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                    >
                      <option value="hemodialysis">หน่วยไตเทียม</option>
                      <option value="psych_ipd">จิตเวช IPD</option>
                      <option value="psych_opd">จิตเวช OPD</option>
                      <option value="all">ดูแลทั้ง 2 แผนก</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  บัญชีลงทะเบียนใหม่จะได้รับสิทธิ์เริ่มต้นเป็นระดับ User (รออนุมัติ)
                  และต้องรอการอนุมัติจากผู้ดูแลระบบ (Admin) ก่อนเข้าใช้งาน
                </div>

                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-xl transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  {signingIn
                    ? 'กำลังเชื่อมต่อบัญชี Google...'
                    : 'ลงทะเบียนและยืนยันด้วย Google'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
