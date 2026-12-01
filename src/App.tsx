import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  BookOpen,
  Calculator,
  Database,
  Eye,
  FileSpreadsheet,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { AccountApprovalGate } from './components/AccountApprovalGate';
import {
  AuthGateView,
  type EmailRegistrationInput,
  type RegistrationDraft,
} from './components/AuthGateView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PersonalDashboardView } from './components/PersonalDashboardView';
import { ProductivityCalculator } from './components/ProductivityCalculator';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { RecordsReportView } from './components/RecordsReportView';
import { StandardsReferenceView } from './components/StandardsReferenceView';
import { SupervisorTeamDashboard } from './components/SupervisorTeamDashboard';
import { UserManagementView } from './components/UserManagementView';
import { auth } from './firebase';
import {
  claimAdminAccount,
  ensureEmptySampleDatabaseOnce,
  getUserProfile,
  registerWithEmailPassword,
  saveUserProfile,
  signInWithEmailOrUsername,
  signInWithGoogle,
  signOutFirebase,
  subscribeActivityTemplates,
  subscribeAdminUsersList,
  subscribeCurrentUserProfile,
  subscribeWorkloadRecords,
} from './services/firebaseService';
import type {
  ActivityTemplateItem,
  ThemeMode,
  UserProfile,
  WorkloadRecord,
} from './types/nursing';

type AppTab =
  | 'dashboard'
  | 'calculator'
  | 'reports'
  | 'supervisor'
  | 'standards'
  | 'users';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('sk_theme_mode');
    if (saved === 'dark' || saved === 'eyecare' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function getAllowedTabsForUser(profile: UserProfile | null): AppTab[] {
  if (!profile) {
    return ['dashboard', 'calculator'];
  }
  if (profile.approvalStatus !== 'approved') {
    return [];
  }
  if (profile.role === 'admin') {
    return [
      'dashboard',
      'calculator',
      'reports',
      'supervisor',
      'standards',
      'users',
    ];
  }
  if (profile.role === 'supervisor') {
    return ['dashboard', 'calculator', 'reports', 'supervisor', 'standards'];
  }
  return ['dashboard', 'calculator'];
}

function NursingProductivityApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileSetupOpen, setProfileSetupOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [records, setRecords] = useState<WorkloadRecord[]>([]);
  const [savedTemplates, setSavedTemplates] = useState<ActivityTemplateItem[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [autoResetNotice, setAutoResetNotice] = useState('');
  const [canOfferAdminClaim, setCanOfferAdminClaim] = useState(false);
  const [editingRecord, setEditingRecord] = useState<WorkloadRecord | null>(null);
  const pendingRegisterRef = useRef<RegistrationDraft | null>(null);
  const activeAuthActionRef = useRef<Promise<void> | null>(null);
  const autoCleanCheckedUidRef = useRef<string>('');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'eyecare');
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else if (themeMode === 'eyecare') {
      root.classList.add('eyecare');
    }
    try {
      localStorage.setItem('sk_theme_mode', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (activeAuthActionRef.current) {
        try {
          await activeAuthActionRef.current;
        } catch {
          // ignore; handled by caller
        }
      }

      setFirebaseUser(fbUser);

      if (!fbUser) {
        setUserProfile(null);
        setProfileSetupOpen(false);
        setRecords([]);
        setSavedTemplates([]);
        setAdminUsers([]);
        setAutoResetNotice('');
        autoCleanCheckedUidRef.current = '';
        setAuthReady(true);
        return;
      }

      setSyncError('');
      setCanOfferAdminClaim(false);

      try {
        const initialProfile = await getUserProfile(fbUser.uid);
        const draft = pendingRegisterRef.current;
        pendingRegisterRef.current = null;

        if (initialProfile) {
          setUserProfile(initialProfile);
          setProfileSetupOpen(false);
        } else if (draft) {
          const createdProfile = await saveUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: draft.displayName || fbUser.displayName || 'บุคลากรพยาบาล',
            position: draft.position,
            department: draft.department,
          });
          setUserProfile(createdProfile);
          setProfileSetupOpen(false);
        } else {
          setUserProfile(null);
          setProfileSetupOpen(true);
        }

        unsubProfile = subscribeCurrentUserProfile(
          fbUser.uid,
          (liveProfile) => {
            if (liveProfile) {
              setUserProfile(liveProfile);
            }
          },
          (err) => {
            setSyncError(err.message);
          },
        );
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'ไม่สามารถโหลดข้อมูลผู้ใช้จาก Firebase ได้',
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const isApproved = userProfile?.approvalStatus === 'approved';
  const allowedTabs = useMemo(
    () => getAllowedTabsForUser(userProfile),
    [userProfile],
  );

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      setActiveTab('calculator');
    }
  }, [allowedTabs, activeTab]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !userProfile || !isApproved) {
      setRecords([]);
      setSavedTemplates([]);
      setAdminUsers([]);
      setRecordsLoading(false);
      return;
    }

    setRecordsLoading(true);
    setSyncError('');

    const unsubRecords = subscribeWorkloadRecords(
      userProfile,
      (list) => {
        setRecords(list);
        setRecordsLoading(false);
      },
      (err) => {
        setSyncError(err.message);
        setRecordsLoading(false);
      },
    );

    const unsubTemplates = subscribeActivityTemplates(
      userProfile.uid,
      (list) => {
        setSavedTemplates(list);
      },
      (err) => {
        setSyncError(err.message);
      },
    );

    let unsubAdminUsers: (() => void) | null = null;
    if (userProfile.role === 'admin') {
      if (autoCleanCheckedUidRef.current !== userProfile.uid) {
        autoCleanCheckedUidRef.current = userProfile.uid;
        void ensureEmptySampleDatabaseOnce(userProfile.uid)
          .then((res) => {
            if (res.autoCleared) {
              setAutoResetNotice(
                `ระบบล้างข้อมูลตัวอย่างเดิมในฐานข้อมูล ckdssk เป็นฐานเปล่าอัตโนมัติแล้ว (${res.deletedRecords} ค่างาน, ${res.deletedTemplates} กิจกรรม)`,
              );
            }
          })
          .catch(() => {
            // non-fatal if already handled or offline
          });
      }

      unsubAdminUsers = subscribeAdminUsersList(
        (list) => setAdminUsers(list),
        (err) => setSyncError(err.message),
      );
    } else {
      setAdminUsers([]);
    }

    return () => {
      unsubRecords();
      unsubTemplates();
      if (unsubAdminUsers) unsubAdminUsers();
    };
  }, [authReady, firebaseUser, userProfile, isApproved]);

  const mapFirebaseAuthError = (err: unknown, isAdminAttempt = false): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('operation-not-allowed') || msg.includes('admin-restricted-operation')) {
      return 'กรุณาเปิดใช้งาน Email/Password ใน Firebase Console > Authentication > Sign-in method > Email/Password ก่อนใช้งาน';
    }
    if (msg.includes('unauthorized-domain')) {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : '';
      return `โดเมน "${host}" ยังไม่ได้รับอนุญาต กรุณาเพิ่มใน Firebase Console > Authentication > Settings > Authorized domains`;
    }
    if (msg.includes('email-already-in-use')) {
      return isAdminAttempt
        ? 'บัญชี admin ถูกตั้งค่าไว้แล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านที่ตั้งไว้'
        : 'อีเมลนี้ถูกลงทะเบียนไว้ในระบบแล้ว กรุณาใช้แท็บเข้าสู่ระบบ';
    }
    if (msg.includes('weak-password')) {
      return 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
    }
    if (msg.includes('invalid-email')) {
      return 'รูปแบบอีเมลไม่ถูกต้อง';
    }
    if (
      msg.includes('user-not-found') ||
      msg.includes('wrong-password') ||
      msg.includes('invalid-credential')
    ) {
      if (isAdminAttempt) {
        setCanOfferAdminClaim(true);
        return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (หากยังไม่เคยเปิดใช้งานบัญชี admin บน Firebase สามารถกดปุ่มเปิดใช้งานด้านล่างได้ทันที)';
      }
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
    }
    if (msg.includes('too-many-requests')) {
      return 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่';
    }
    if (msg.includes('popup-closed-by-user')) {
      return '';
    }
    return err instanceof Error && err.message
      ? err.message
      : 'ไม่สามารถเชื่อมต่อระบบยืนยันตัวตน Firebase ได้';
  };

  const handleSignIn = async (registerDraft?: RegistrationDraft) => {
    pendingRegisterRef.current = registerDraft ?? null;
    setSigningIn(true);
    setSyncError('');
    setCanOfferAdminClaim(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      pendingRegisterRef.current = null;
      const friendly = mapFirebaseAuthError(err);
      if (friendly) setSyncError(friendly);
    } finally {
      setSigningIn(false);
    }
  };

  const handleLoginWithEmailOrUsername = async (
    identifier: string,
    password: string,
  ) => {
    const isAdminAttempt = identifier.trim().toLowerCase() === 'admin';
    setSigningIn(true);
    setSyncError('');
    setCanOfferAdminClaim(false);
    const p = signInWithEmailOrUsername(identifier, password);
    activeAuthActionRef.current = p;
    try {
      await p;
    } catch (err) {
      const friendly = mapFirebaseAuthError(err, isAdminAttempt);
      if (friendly) setSyncError(friendly);
    } finally {
      activeAuthActionRef.current = null;
      setSigningIn(false);
    }
  };

  const handleRegisterWithEmail = async (input: EmailRegistrationInput) => {
    setSigningIn(true);
    setSyncError('');
    setCanOfferAdminClaim(false);
    const p = registerWithEmailPassword(input).then((profile) => {
      setUserProfile(profile);
      setProfileSetupOpen(false);
    });
    activeAuthActionRef.current = p;
    try {
      await p;
    } catch (err) {
      const friendly = mapFirebaseAuthError(err, false);
      if (friendly) setSyncError(friendly);
    } finally {
      activeAuthActionRef.current = null;
      setSigningIn(false);
    }
  };

  const handleClaimAdmin = async (password: string) => {
    setSigningIn(true);
    setSyncError('');
    setCanOfferAdminClaim(false);
    const p = claimAdminAccount(password).then((profile) => {
      setUserProfile(profile);
      setProfileSetupOpen(false);
    });
    activeAuthActionRef.current = p;
    try {
      await p;
    } catch (err) {
      const friendly = mapFirebaseAuthError(err, true);
      if (friendly) setSyncError(friendly);
    } finally {
      activeAuthActionRef.current = null;
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    pendingRegisterRef.current = null;
    setEditingRecord(null);
    setAutoResetNotice('');
    await signOutFirebase();
  };

  const handleEditRecord = (record: WorkloadRecord) => {
    setEditingRecord(record);
    setActiveTab('calculator');
  };

  const handleRecordSaved = (savedRecord: WorkloadRecord, wasUpdate: boolean) => {
    if (wasUpdate) setEditingRecord(null);
    setRecords((prev) => {
      const filtered = prev.filter((r) => r.recordId !== savedRecord.recordId);
      return [savedRecord, ...filtered].sort((a, b) =>
        b.workDate.localeCompare(a.workDate),
      );
    });
  };

  const handleRecordDeleted = (recordId: string) => {
    setRecords((prev) => prev.filter((r) => r.recordId !== recordId));
  };

  const pendingUsersCount = useMemo(
    () => adminUsers.filter((u) => u.approvalStatus === 'pending').length,
    [adminUsers],
  );

  const allNavItems: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }[] = [
    { id: 'dashboard', label: 'แดชบอร์ด', icon: LayoutDashboard },
    { id: 'calculator', label: 'คำนวณค่างาน', icon: Calculator },
    { id: 'reports', label: 'รายงานรายเวร', icon: FileSpreadsheet },
    { id: 'supervisor', label: 'บริหารทีม', icon: Users },
    { id: 'standards', label: 'เกณฑ์มาตรฐาน', icon: BookOpen },
    {
      id: 'users',
      label: 'จัดการผู้ใช้งาน',
      icon: ShieldCheck,
      badgeCount: pendingUsersCount,
    },
  ];

  const visibleNavItems = allNavItems.filter((item) =>
    allowedTabs.includes(item.id),
  );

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

  const roleBadgeText = !userProfile
    ? ''
    : userProfile.approvalStatus !== 'approved'
      ? 'รอการอนุมัติสิทธิ์จาก Admin'
      : userProfile.role === 'admin'
        ? '1. ผู้ดูแลระบบ (Admin · เข้าถึงทุกฟังก์ชันและจัดการผู้ใช้)'
        : userProfile.role === 'supervisor'
          ? '2. หัวหน้างาน (Supervisor · เข้าถึงทุกฟังก์ชันยกเว้นจัดการผู้ใช้)'
          : '3. ผู้ปฏิบัติงาน (User · บันทึกค่างานและดูแดชบอร์ด)';

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] p-6">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl px-8 py-6 text-center shadow-sm">
          <div className="w-8 h-8 rounded-full border-2 border-[#0B6E4F] border-t-transparent animate-spin mx-auto" />
          <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
            กำลังตรวจสอบสิทธิ์การเข้าใช้งานระบบ...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <AuthGateView
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        signingIn={signingIn}
        errorMsg={syncError}
        canOfferAdminClaim={canOfferAdminClaim}
        onLoginWithEmailOrUsername={handleLoginWithEmailOrUsername}
        onRegisterWithEmail={handleRegisterWithEmail}
        onClaimAdmin={handleClaimAdmin}
        onLoginWithGoogle={() => handleSignIn()}
        onRegisterWithGoogle={(draft) => handleSignIn(draft)}
        onClearError={() => {
          setSyncError('');
          setCanOfferAdminClaim(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              if (allowedTabs.includes('dashboard')) setActiveTab('dashboard');
            }}
            className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] rounded-lg"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/Logo_SK_26693d5e.png`}
              alt="โรงพยาบาลสังขละบุรี"
              className="w-9 h-9 object-contain shrink-0 rounded-full bg-white p-0.5"
            />
            <span className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
              โรงพยาบาลสังขละบุรี
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 border-b-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#0B6E4F] dark:border-emerald-400 text-[#0B6E4F] dark:text-emerald-400 font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active
                        ? 'text-[#0B6E4F] dark:text-emerald-400'
                        : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span>{item.label}</span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold font-mono-tabular rounded-full bg-amber-500 text-white">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {userProfile ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title={`${userProfile.displayName} - คลิกเพื่อออกจากระบบ`}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[140px] truncate">
                  {userProfile.displayName}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!authReady || signingIn}
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
              </button>
            )}

            {visibleNavItems.length > 0 && (
              <button
                type="button"
                aria-label="เมนูนำทาง"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>

        {mobileMenuOpen && visibleNavItems.length > 0 && (
          <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between gap-2.5 w-full text-left px-3 py-2.5 text-sm rounded-lg ${
                    activeTab === item.id
                      ? 'bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold font-mono-tabular rounded-full bg-amber-500 text-white">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Workspace Context & Display Mode Toolbar */}
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <div>
            {userProfile ? (
              <>
                ผู้ใช้งาน:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {userProfile.displayName}
                </span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>ตำแหน่ง {userProfile.position}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span
                  className={`font-medium ${
                    userProfile.approvalStatus !== 'approved'
                      ? 'text-amber-700 dark:text-amber-300'
                      : userProfile.role === 'admin'
                        ? 'text-violet-700 dark:text-violet-300'
                        : 'text-[#0B6E4F] dark:text-emerald-400'
                  }`}
                >
                  {roleBadgeText}
                </span>
              </>
            ) : (
              <span>
                ระบบคำนวณค่างานแผนกไตเทียมและจิตเวช · โรงพยาบาลสังขละบุรี
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* 3-Mode Display Theme Switcher */}
            <div
              role="group"
              aria-label="โหมดการแสดงผลหน้าจอ"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-muted)] border border-[var(--border-subtle)]"
            >
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeMode(opt.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? opt.activeClass
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {userProfile && (
              <button
                type="button"
                onClick={() => setProfileSetupOpen(true)}
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                <UserCog className="w-3.5 h-3.5" />
                แก้ไขข้อมูลส่วนตัว
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0B6E4F] dark:text-emerald-400 whitespace-nowrap">
              <Database className="w-3.5 h-3.5" />
              Firebase (ckdssk)
            </span>
          </div>
        </div>

        {autoResetNotice && (
          <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-200">
            {autoResetNotice}
          </div>
        )}

        {syncError && (
          <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-800 dark:text-rose-200 break-words">
            ข้อผิดพลาดการซิงค์ฐานข้อมูล: {syncError}
          </div>
        )}
      </div>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {userProfile && userProfile.approvalStatus !== 'approved' ? (
          <AccountApprovalGate
            userProfile={userProfile}
            onEditProfile={() => setProfileSetupOpen(true)}
            onSignOut={() => void handleSignOut()}
          />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <PersonalDashboardView
                currentUser={userProfile}
                records={records}
                teamUsers={adminUsers}
                loading={recordsLoading}
                onGoToCalculator={() => setActiveTab('calculator')}
                onEditRecord={handleEditRecord}
                onRequireAuth={() => void handleSignIn()}
              />
            )}

            {activeTab === 'calculator' && (
              <ProductivityCalculator
                currentUser={userProfile}
                savedTemplates={savedTemplates}
                editingRecord={editingRecord}
                onCancelEdit={() => setEditingRecord(null)}
                onSaved={handleRecordSaved}
                onTemplatesSynced={() => {}}
                onRequireAuth={() => void handleSignIn()}
              />
            )}

            {activeTab === 'reports' && allowedTabs.includes('reports') && (
              <RecordsReportView
                currentUser={userProfile}
                records={records}
                loading={recordsLoading}
                onEditRecord={handleEditRecord}
                onDeletedRecord={handleRecordDeleted}
                onGoToCalculator={() => setActiveTab('calculator')}
                onRequireAuth={() => void handleSignIn()}
              />
            )}

            {activeTab === 'supervisor' && allowedTabs.includes('supervisor') && (
              <SupervisorTeamDashboard
                currentUser={userProfile}
                records={records}
                loading={recordsLoading}
                onRequireAuth={() => void handleSignIn()}
              />
            )}

            {activeTab === 'standards' && allowedTabs.includes('standards') && (
              <StandardsReferenceView />
            )}

            {activeTab === 'users' && allowedTabs.includes('users') && (
              <UserManagementView
                currentUser={userProfile}
                users={adminUsers}
                onRequireAuth={() => void handleSignIn()}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            ระบบคำนวณค่างานแผนกไตเทียมและจิตเวช · โรงพยาบาลสังขละบุรี
          </span>
          <span>
            ฐานข้อมูล Firebase Firestore (ckdssk) · แนวทางสภาการพยาบาลและกองการพยาบาล
          </span>
        </div>
      </footer>

      {profileSetupOpen && firebaseUser && (
        <ProfileSetupModal
          uid={firebaseUser.uid}
          email={firebaseUser.email || ''}
          defaultDisplayName={firebaseUser.displayName || ''}
          existingProfile={userProfile}
          onCompleted={(profile) => {
            setUserProfile(profile);
            setProfileSetupOpen(false);
          }}
          onClose={userProfile ? () => setProfileSetupOpen(false) : undefined}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NursingProductivityApp />
    </ErrorBoundary>
  );
}
