import React, { useState } from 'react';
import {
  AlertCircle,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ADMIN_USERNAME } from '../constants/standards';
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

export interface EmailRegistrationInput extends RegistrationDraft {
  email: string;
  password: string;
}

interface AuthGateViewProps {
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  signingIn: boolean;
  errorMsg: string;
  canOfferAdminClaim?: boolean;
  onLoginWithEmailOrUsername: (identifier: string, password: string) => Promise<void>;
  onRegisterWithEmail: (input: EmailRegistrationInput) => Promise<void>;
  onClaimAdmin: (password: string) => Promise<void>;
  onLoginWithGoogle: () => Promise<void>;
  onRegisterWithGoogle: (draft: RegistrationDraft) => Promise<void>;
  onClearError?: () => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  themeMode,
  onChangeTheme,
  signingIn,
  errorMsg,
  canOfferAdminClaim = false,
  onLoginWithEmailOrUsername,
  onRegisterWithEmail,
  onClaimAdmin,
  onLoginWithGoogle,
  onRegisterWithGoogle,
  onClearError,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // First-run Admin Claim fields
  const [showAdminClaimForm, setShowAdminClaimForm] = useState(false);
  const [adminClaimPassword, setAdminClaimPassword] = useState('');
  const [showAdminClaimPwd, setShowAdminClaimPwd] = useState(false);

  // Email Register fields
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regPosition, setRegPosition] = useState<StaffPosition>('RN');
  const [regDepartment, setRegDepartment] = useState<ClinicalUnit | 'all'>('hemodialysis');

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

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setFormError('');
    onClearError?.();
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = loginIdentifier.trim();
    if (!cleanId) {
      setFormError('กรุณากรอกชื่อผู้ใช้ (เช่น admin) หรืออีเมล');
      return;
    }
    if (!loginPassword) {
      setFormError('กรุณากรอกรหัสผ่าน');
      return;
    }
    setFormError('');
    void onLoginWithEmailOrUsername(cleanId, loginPassword);
  };

  const handleAdminClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminClaimPassword.length < 6) {
      setFormError('รหัสผ่าน Admin ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    setFormError('');
    void onClaimAdmin(adminClaimPassword);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = regDisplayName.trim();
    const trimmedEmail = regEmail.trim();
    if (!trimmedName) {
      setFormError('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }
    if (regPassword.length < 6) {
      setFormError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFormError('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    setFormError('');
    void onRegisterWithEmail({
      displayName: trimmedName,
      email: trimmedEmail,
      password: regPassword,
      position: regPosition,
      department: regDepartment,
    });
  };

  const handleGoogleRegisterClick = () => {
    const trimmedName = regDisplayName.trim();
    if (!trimmedName) {
      setFormError('กรุณากรอกชื่อ-นามสกุลก่อนลงทะเบียนด้วย Google');
      return;
    }
    setFormError('');
    void onRegisterWithGoogle({
      displayName: trimmedName,
      position: regPosition,
      department: regDepartment,
    });
  };

  const combinedError = formError || errorMsg;
  const isAdminIdentifierEntered =
    loginIdentifier.trim().toLowerCase() === ADMIN_USERNAME;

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
                ยืนยันตัวตนก่อนเข้าใช้งานทุกครั้ง
              </div>

              <h1 className="mt-5 text-xl sm:text-2xl font-bold leading-snug">
                ระบบบันทึกและประเมินค่างานพยาบาล (Nursing Productivity)
              </h1>
              <p className="mt-3 text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                สำหรับบุคลากรพยาบาลแผนกไตเทียมและจิตเวช โรงพยาบาลสังขละบุรี
                ฐานข้อมูลเริ่มต้นเป็นฐานเปล่าสำหรับบันทึกข้อมูลใช้งานจริง
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15 text-xs text-emerald-50/90">
              <div className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                <span>
                  ลงทะเบียนผู้ใช้งานใหม่ด้วยอีเมล และต้องได้รับการอนุมัติจากผู้ดูแลระบบ (Admin) ก่อนเท่านั้นจึงจะเข้าใช้งานได้
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                <span>
                  รองรับสิทธิ์ตามลำดับชั้น: 1. Admin (user: admin) · 2. หัวหน้างาน · 3. User
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Database className="w-4 h-4 shrink-0 mt-0.5 text-emerald-200" />
                <span>
                  ทุกการตั้งค่าและการบันทึกเชื่อมต่อฐานข้อมูล Firebase (ckdssk) อัตโนมัติ
                </span>
              </div>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8">
            <div className="flex p-1 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => switchMode('login')}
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
                onClick={() => switchMode('register')}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                  mode === 'register'
                    ? 'bg-[var(--bg-surface)] text-[#0B6E4F] dark:text-emerald-400 shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                ลงทะเบียนใหม่ด้วยอีเมล
              </button>
            </div>

            {combinedError && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2.5 break-words">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{combinedError}</span>
                </div>
                {canOfferAdminClaim && isAdminIdentifierEntered && loginPassword.length >= 6 && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void onClaimAdmin(loginPassword)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] rounded-lg transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    เปิดใช้งานบัญชี admin บน Firebase ด้วยรหัสผ่านที่กรอกทันที
                  </button>
                )}
              </div>
            )}

            {mode === 'login' ? (
              <div className="mt-5 space-y-5">
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      เข้าสู่ระบบผู้ใช้งาน
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      กรอกอีเมลที่ลงทะเบียน หรือใช้ชื่อผู้ใช้ <strong className="text-[var(--text-primary)]">admin</strong> สำหรับผู้ดูแลระบบ
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      ชื่อผู้ใช้ (User) หรือ อีเมล
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="admin หรือ example@hospital.go.th"
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      รหัสผ่าน (Password)
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPwd ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่าน"
                        className="w-full pl-3 pr-10 py-2.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPwd((v) => !v)}
                        aria-label={showLoginPwd ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        {showLoginPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-xl transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    {signingIn ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}
                  </button>
                </form>

                {/* First-Run Admin Claim Toggle */}
                <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminClaimForm((v) => !v);
                      setFormError('');
                    }}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#0B6E4F] dark:text-emerald-400"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      ตั้งค่า / เปิดใช้งานบัญชี Admin (user: admin) เชื่อม Firebase ครั้งแรก
                    </span>
                    <span>{showAdminClaimForm ? 'ซ่อน' : 'เปิด'}</span>
                  </button>

                  {showAdminClaimForm && (
                    <form onSubmit={handleAdminClaimSubmit} className="mt-3 pt-3 border-t border-[var(--border-subtle)] space-y-3">
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        ใช้ครั้งเดียวเพื่อสร้างและผูกสิทธิ์ Admin (<strong className="text-[var(--text-primary)]">user: admin</strong>) เข้ากับ Firebase Auth และ Firestore อัตโนมัติ พร้อมล้างฐานข้อมูลตัวอย่างให้เป็นฐานเปล่า
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                            ชื่อผู้ใช้ Admin
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={ADMIN_USERNAME}
                            className="w-full px-3 py-2 text-xs font-mono-tabular bg-[var(--bg-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                            ตั้งรหัสผ่าน Admin
                          </label>
                          <div className="relative">
                            <input
                              type={showAdminClaimPwd ? 'text' : 'password'}
                              required
                              minLength={6}
                              value={adminClaimPassword}
                              onChange={(e) => setAdminClaimPassword(e.target.value)}
                              placeholder="กำหนดรหัสผ่าน Admin"
                              className="w-full pl-3 pr-8 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                            />
                            <button
                              type="button"
                              onClick={() => setShowAdminClaimPwd((v) => !v)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                            >
                              {showAdminClaimPwd ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={signingIn}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-60 rounded-lg transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        เปิดใช้งานบัญชี admin และเชื่อม Firebase
                      </button>
                    </form>
                  )}
                </div>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[var(--border-subtle)]" />
                  <span className="shrink-0 mx-3 text-[11px] text-[var(--text-muted)]">
                    หรือเข้าสู่ระบบด้วย Google
                  </span>
                  <div className="flex-grow border-t border-[var(--border-subtle)]" />
                </div>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onLoginWithGoogle()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] disabled:opacity-60 rounded-xl transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                  เข้าสู่ระบบด้วยบัญชี Google
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    ลงทะเบียนผู้ใช้งานใหม่ด้วยอีเมล
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    กรอกข้อมูลและอีเมลของคุณ คำขอจะถูกส่งไปยัง Firebase เพื่อรอ Admin อนุมัติก่อนเข้าใช้งาน
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    ชื่อ-นามสกุล (แสดงในรายงานรายเวร)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="เช่น พว.สมศรี ใจดี"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    อีเมลสำหรับเข้าสู่ระบบ
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="กำหนดรหัสผ่าน"
                        className="w-full pl-3 pr-9 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPwd((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                      >
                        {showRegPwd ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      ยืนยันรหัสผ่าน
                    </label>
                    <input
                      type={showRegPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="พิมพ์รหัสผ่านอีกครั้ง"
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      ตำแหน่ง
                    </label>
                    <select
                      value={regPosition}
                      onChange={(e) =>
                        setRegPosition(e.target.value as StaffPosition)
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                    >
                      <option value="RN">พยาบาลวิชาชีพ (RN)</option>
                      <option value="PN">ผู้ช่วยพยาบาล (PN)</option>
                      <option value="NA">ผู้ช่วยเหลือคนไข้ (NA)</option>
                      <option value="หัวหน้าหอผู้ป่วย">หัวหน้าหอผู้ป่วย</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      หน่วยงานหลัก
                    </label>
                    <select
                      value={regDepartment}
                      onChange={(e) =>
                        setRegDepartment(e.target.value as ClinicalUnit | 'all')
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

                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  บัญชีลงทะเบียนใหม่จะอยู่ในสถานะ <strong>รออนุมัติ</strong>{' '}
                  และต้องได้รับการอนุมัติสิทธิ์จากผู้ดูแลระบบ (Admin) ก่อนเท่านั้นจึงจะเข้าใช้งานระบบได้
                </div>

                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-xl transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  {signingIn
                    ? 'กำลังลงทะเบียนเชื่อมต่อ Firebase...'
                    : 'ลงทะเบียนด้วยอีเมล'}
                </button>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleRegisterClick}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] rounded-xl transition-colors"
                >
                  หรือลงทะเบียนโดยเชื่อมบัญชี Google
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
