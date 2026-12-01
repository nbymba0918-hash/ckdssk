import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BedDouble,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  FileCheck2,
  HeartHandshake,
  HeartPulse,
  Info,
  RotateCcw,
  Save,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import {
  DEFAULT_INDIRECT_ITEMS,
  DEFAULT_SUPPORT_ITEMS,
} from '../constants/activityLibrary';
import {
  getCaseExampleFormState,
  getDefaultFormState,
  SHIFT_LABELS,
  STATUS_META,
  THRESHOLD_BANDS,
  UNIT_STANDARDS,
} from '../constants/standards';
import {
  deleteActivityTemplateItem,
  saveActivityTemplateItem,
  saveActivityTemplatesBatch,
  saveWorkloadRecord,
} from '../services/firebaseService';
import type {
  ActivityEntryInput,
  ActivityTemplateItem,
  ActivityType,
  CalculatorFormState,
  ClinicalUnit,
  ShiftType,
  ThresholdMode,
  UserProfile,
  WorkloadRecord,
} from '../types/nursing';
import {
  buildSanitizedWorkloadPayload,
  calculateProductivity,
  round2,
  sanitizeId,
} from '../utils/calculations';
import { ActivitySections } from './ActivitySections';

interface ProductivityCalculatorProps {
  currentUser: UserProfile | null;
  savedTemplates: ActivityTemplateItem[];
  editingRecord: WorkloadRecord | null;
  onCancelEdit: () => void;
  onSaved: (record: WorkloadRecord, wasUpdate: boolean) => void;
  onTemplatesSynced: () => void;
  onRequireAuth: () => void;
}

const UNIT_VISUAL: Record<
  ClinicalUnit,
  {
    icon: React.ComponentType<{ className?: string }>;
    activeTabClass: string;
    iconBgClass: string;
  }
> = {
  hemodialysis: {
    icon: Droplets,
    activeTabClass:
      'bg-[#0B6E4F] dark:bg-emerald-600 border-[#0B6E4F] dark:border-emerald-500 text-white',
    iconBgClass:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  },
  psych_ipd: {
    icon: BedDouble,
    activeTabClass:
      'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-500 text-white',
    iconBgClass:
      'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  },
  psych_opd: {
    icon: HeartHandshake,
    activeTabClass:
      'bg-violet-700 dark:bg-violet-600 border-violet-700 dark:border-violet-500 text-white',
    iconBgClass:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  },
};

const ACUITY_COLORS: Record<string, string> = {
  cat1: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  cat2: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  cat3: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  cat4: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
};

export const ProductivityCalculator: React.FC<ProductivityCalculatorProps> = ({
  currentUser,
  savedTemplates,
  editingRecord,
  onCancelEdit,
  onSaved,
  onTemplatesSynced,
  onRequireAuth,
}) => {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const initialUnit: ClinicalUnit =
    currentUser?.department && currentUser.department !== 'all'
      ? currentUser.department
      : 'hemodialysis';

  const [form, setForm] = useState<CalculatorFormState>(() =>
    getDefaultFormState(initialUnit, todayStr),
  );
  const [indirectEntries, setIndirectEntries] = useState<ActivityEntryInput[]>(
    () =>
      DEFAULT_INDIRECT_ITEMS.map((item) => ({ item, qty: item.defaultQty })),
  );
  const [supportEntries, setSupportEntries] = useState<ActivityEntryInput[]>(
    () =>
      DEFAULT_SUPPORT_ITEMS.map((item) => ({ item, qty: item.defaultQty })),
  );

  const [templatesHydratedUid, setTemplatesHydratedUid] = useState<string>('');
  const [savingTemplates, setSavingTemplates] = useState<ActivityType | null>(null);
  const [templateSavedMsg, setTemplateSavedMsg] = useState<string>('');

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  useEffect(() => {
    if (!currentUser) {
      if (templatesHydratedUid) {
        setIndirectEntries(
          DEFAULT_INDIRECT_ITEMS.map((item) => ({ item, qty: item.defaultQty })),
        );
        setSupportEntries(
          DEFAULT_SUPPORT_ITEMS.map((item) => ({ item, qty: item.defaultQty })),
        );
        setTemplatesHydratedUid('');
      }
      return;
    }

    const savedInd = savedTemplates
      .filter((t) => t.activityType === 'indirect')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const savedSup = savedTemplates
      .filter((t) => t.activityType === 'support')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (savedTemplates.length > 0) {
      if (savedInd.length > 0) {
        setIndirectEntries((prev) => {
          const prevQty = new Map(prev.map((e) => [e.item.templateId, e.qty]));
          return savedInd.map((item) => ({
            item,
            qty:
              templatesHydratedUid === currentUser.uid &&
              prevQty.has(item.templateId)
                ? prevQty.get(item.templateId)!
                : item.defaultQty,
          }));
        });
      }
      if (savedSup.length > 0) {
        setSupportEntries((prev) => {
          const prevQty = new Map(prev.map((e) => [e.item.templateId, e.qty]));
          return savedSup.map((item) => ({
            item,
            qty:
              templatesHydratedUid === currentUser.uid &&
              prevQty.has(item.templateId)
                ? prevQty.get(item.templateId)!
                : item.defaultQty,
          }));
        });
      }
      setTemplatesHydratedUid(currentUser.uid);
    }
  }, [currentUser, savedTemplates, templatesHydratedUid]);

  useEffect(() => {
    if (editingRecord) {
      setForm({
        recordScope: editingRecord.recordScope,
        unit: editingRecord.unit,
        workDate: editingRecord.workDate,
        shift: editingRecord.shift,
        shiftHours: editingRecord.shiftHours,
        rnCount: editingRecord.rnCount,
        naCount: editingRecord.naCount,
        otHours: editingRecord.otHours,
        patientsCat1: editingRecord.patientsCat1,
        stdHoursCat1: editingRecord.stdHoursCat1,
        patientsCat2: editingRecord.patientsCat2,
        stdHoursCat2: editingRecord.stdHoursCat2,
        patientsCat3: editingRecord.patientsCat3,
        stdHoursCat3: editingRecord.stdHoursCat3,
        patientsCat4: editingRecord.patientsCat4,
        stdHoursCat4: editingRecord.stdHoursCat4,
        thresholdMode: editingRecord.thresholdMode,
        notes: editingRecord.notes,
      });
      setSaveNotice('');
      setValidationError('');
    }
  }, [editingRecord]);

  const unitSpec = UNIT_STANDARDS[form.unit];
  const computed = useMemo(
    () => calculateProductivity(form, indirectEntries, supportEntries),
    [form, indirectEntries, supportEntries],
  );
  const statusInfo = STATUS_META[computed.status];
  const bandInfo = THRESHOLD_BANDS[form.thresholdMode];

  const handleUnitChange = (newUnit: ClinicalUnit) => {
    const defaults = getDefaultFormState(newUnit, form.workDate);
    setForm((prev) => ({
      ...defaults,
      recordScope: prev.recordScope,
      shift: prev.shift,
      shiftHours: prev.shiftHours,
      rnCount: prev.rnCount,
      naCount: prev.naCount,
      otHours: prev.otHours,
      thresholdMode: prev.thresholdMode,
    }));
    setSaveNotice('');
    setValidationError('');
  };

  const handleScopeChange = (scope: 'individual' | 'unit_shift') => {
    setForm((prev) => {
      if (scope === 'individual') {
        const isRn =
          !currentUser ||
          currentUser.position === 'RN' ||
          currentUser.position === 'หัวหน้าหอผู้ป่วย';
        return {
          ...prev,
          recordScope: 'individual',
          rnCount: isRn ? 1 : 0,
          naCount: isRn ? 0 : 1,
        };
      }
      return {
        ...prev,
        recordScope: 'unit_shift',
        rnCount: Math.max(2, prev.rnCount),
        naCount: Math.max(1, prev.naCount),
      };
    });
  };

  const handleLoadCaseExample = () => {
    setForm(getCaseExampleFormState(form.workDate || todayStr));
    setIndirectEntries((prev) => prev.map((e) => ({ ...e, qty: 0 })));
    setSupportEntries((prev) => prev.map((e) => ({ ...e, qty: 0 })));
    setSaveNotice('');
    setValidationError('');
  };

  const handleReset = () => {
    setForm(getDefaultFormState(form.unit, todayStr));
    setIndirectEntries((prev) =>
      prev.map((e) => ({ ...e, qty: e.item.defaultQty })),
    );
    setSupportEntries((prev) =>
      prev.map((e) => ({ ...e, qty: e.item.defaultQty })),
    );
    setSaveNotice('');
    setValidationError('');
    if (editingRecord) onCancelEdit();
  };

  const handleApplyStdPreset = (preset: 'min' | 'mid' | 'max') => {
    setForm((prev) => {
      const cats = UNIT_STANDARDS[prev.unit].categories;
      const getVal = (key: 'cat1' | 'cat2' | 'cat3' | 'cat4', fallback: number) => {
        const c = cats.find((item) => item.key === key);
        if (!c) return fallback;
        if (preset === 'min') return c.minHours;
        if (preset === 'max') return c.maxHours;
        return round2((c.minHours + c.maxHours) / 2);
      };
      return {
        ...prev,
        stdHoursCat1: getVal('cat1', prev.stdHoursCat1),
        stdHoursCat2: getVal('cat2', prev.stdHoursCat2),
        stdHoursCat3: getVal('cat3', prev.stdHoursCat3),
        stdHoursCat4: getVal('cat4', prev.stdHoursCat4),
      };
    });
  };

  const handleQtyChange = (
    type: ActivityType,
    templateId: string,
    qty: number,
  ) => {
    const updater = (prev: ActivityEntryInput[]) =>
      prev.map((entry) =>
        entry.item.templateId === templateId ? { ...entry, qty } : entry,
      );
    if (type === 'indirect') {
      setIndirectEntries(updater);
    } else {
      setSupportEntries(updater);
    }
  };

  const handleAddActivity = async (
    item: ActivityTemplateItem,
    initialQty: number,
  ) => {
    const cleanItem: ActivityTemplateItem = {
      ...item,
      templateId: sanitizeId(item.templateId),
      isPersisted: Boolean(currentUser),
    };
    if (cleanItem.activityType === 'indirect') {
      setIndirectEntries((prev) => [...prev, { item: cleanItem, qty: initialQty }]);
    } else {
      setSupportEntries((prev) => [...prev, { item: cleanItem, qty: initialQty }]);
    }
    if (currentUser) {
      try {
        await saveActivityTemplateItem(currentUser.uid, cleanItem);
        setTemplateSavedMsg(`เพิ่มและบันทึก "${cleanItem.title}" แล้ว`);
        onTemplatesSynced();
      } catch (err) {
        setValidationError(
          err instanceof Error ? err.message : 'ไม่สามารถบันทึกกิจกรรมได้',
        );
      }
    }
  };

  const handleUpdateActivity = async (updatedItem: ActivityTemplateItem) => {
    const updater = (prev: ActivityEntryInput[]) =>
      prev.map((e) =>
        e.item.templateId === updatedItem.templateId
          ? { ...e, item: updatedItem }
          : e,
      );
    if (updatedItem.activityType === 'indirect') {
      setIndirectEntries(updater);
    } else {
      setSupportEntries(updater);
    }

    if (currentUser) {
      try {
        await saveActivityTemplateItem(currentUser.uid, updatedItem);
        setTemplateSavedMsg(`อัปเดต "${updatedItem.title}" เรียบร้อยแล้ว`);
        onTemplatesSynced();
      } catch (err) {
        setValidationError(
          err instanceof Error ? err.message : 'ไม่สามารถอัปเดตกิจกรรมได้',
        );
      }
    }
  };

  const handleDeleteActivity = async (
    type: ActivityType,
    templateId: string,
  ) => {
    if (type === 'indirect') {
      setIndirectEntries((prev) =>
        prev.filter((e) => e.item.templateId !== templateId),
      );
    } else {
      setSupportEntries((prev) =>
        prev.filter((e) => e.item.templateId !== templateId),
      );
    }

    if (currentUser) {
      try {
        await deleteActivityTemplateItem(currentUser.uid, sanitizeId(templateId));
        setTemplateSavedMsg('ลบรายการออกจากฐานข้อมูลแล้ว');
        onTemplatesSynced();
      } catch (err) {
        setValidationError(
          err instanceof Error ? err.message : 'ไม่สามารถลบกิจกรรมได้',
        );
      }
    }
  };

  const handleSaveTemplates = async (type: ActivityType) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    setSavingTemplates(type);
    setTemplateSavedMsg('');
    const entries = type === 'indirect' ? indirectEntries : supportEntries;

    try {
      const items = entries.map((e, index) => ({
        ...e.item,
        templateId: sanitizeId(e.item.templateId),
        defaultQty: Math.max(0, Math.min(1000, Number(e.qty) || 0)),
        sortOrder: index + 1,
      }));
      await saveActivityTemplatesBatch(currentUser.uid, items);
      setSavingTemplates(null);
      setTemplateSavedMsg(
        type === 'indirect'
          ? 'บันทึกชุดกิจกรรมงานรอง (Indirect Care) ลง Firebase เรียบร้อยแล้ว'
          : 'บันทึกชุดกิจกรรมงานสนับสนุน (Support Work) ลง Firebase เรียบร้อยแล้ว',
      );
      onTemplatesSynced();
    } catch (err) {
      setSavingTemplates(null);
      setValidationError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกชุดรายการได้',
      );
    }
  };

  const handleSaveRecord = async () => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    if (computed.actualHours <= 0) {
      setValidationError('ชั่วโมงการทำงานจริง (Actual Hours) ต้องมากกว่า 0');
      return;
    }

    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(form.workDate)) {
      setValidationError('กรุณาระบุวันที่ปฏิบัติงานให้ถูกต้อง');
      return;
    }

    setValidationError('');
    setSaving(true);
    setSaveNotice('');

    const isUpdate = Boolean(
      editingRecord && editingRecord.ownerUid === currentUser.uid,
    );
    const targetId = isUpdate
      ? editingRecord!.recordId
      : `rec_${currentUser.uid.slice(0, 8)}_${Date.now()}`;

    const sanitized = buildSanitizedWorkloadPayload({
      recordId: targetId,
      ownerUid: currentUser.uid,
      staffName: currentUser.displayName,
      staffPosition: currentUser.position,
      form,
      indirectEntries,
      supportEntries,
    });

    try {
      const saved = await saveWorkloadRecord(sanitized, isUpdate);
      setSaving(false);
      setSaveNotice(
        isUpdate
          ? 'อัปเดตข้อมูลค่างานลง Firebase (ckdssk) เรียบร้อยแล้ว'
          : 'บันทึกข้อมูลค่างานลงฐานข้อมูล Firebase (ckdssk) เรียบร้อยแล้ว',
      );
      onSaved(saved, isUpdate);
    } catch (err) {
      setSaving(false);
      setValidationError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้',
      );
    }
  };

  const markerPercent = Math.min(
    100,
    Math.max(0, (computed.productivityPercent / 160) * 100),
  );
  const optimalStartPct = (bandInfo.minOptimal / 160) * 100;
  const optimalWidthPct =
    ((bandInfo.maxOptimal - bandInfo.minOptimal) / 160) * 100;

  return (
    <div className="space-y-6">
      {/* Top Action & Unit Selector Card */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50/80 via-teal-50/40 to-transparent eyecare:from-emerald-900/10 eyecare:via-teal-900/5 dark:from-emerald-950/45 dark:via-teal-950/20 dark:to-transparent">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#0B6E4F]/15 dark:bg-emerald-500/20 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
                  เทมเพลตคำนวณผลิตภาพทางการพยาบาล · งานหลัก + งานรอง + งานสนับสนุน
                </p>
                <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                  บันทึกและคำนวณค่างานพยาบาล (Nursing Workload & Productivity)
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {unitSpec.nameTh} · {unitSpec.metricCode} ({unitSpec.metricDescription})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleLoadCaseExample}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0B6E4F] dark:text-emerald-300 bg-[#0B6E4F]/10 hover:bg-[#0B6E4F]/15 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 border border-[#0B6E4F]/25 dark:border-emerald-500/30 rounded-lg transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                โหลดตัวอย่างจริง (101.56%)
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] hover:opacity-85 border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                รีเซ็ตค่า
              </button>
            </div>
          </div>

          {editingRecord && (
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-medium text-amber-800 dark:text-amber-300">
                กำลังแก้ไขบันทึกของวันที่ {editingRecord.workDate} ·{' '}
                {SHIFT_LABELS[editingRecord.shift]}
              </span>
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
              >
                ยกเลิกการแก้ไขและสร้างรายการใหม่
              </button>
            </div>
          )}

          {/* Unit Selector Tabs */}
          <div className="mt-5 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(Object.keys(UNIT_STANDARDS) as ClinicalUnit[]).map((unitKey) => {
              const spec = UNIT_STANDARDS[unitKey];
              const visual = UNIT_VISUAL[unitKey];
              const UnitIcon = visual.icon;
              const active = form.unit === unitKey;
              return (
                <button
                  key={unitKey}
                  type="button"
                  onClick={() => handleUnitChange(unitKey)}
                  className={`text-left px-4 py-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                    active
                      ? visual.activeTabClass
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/20 text-white' : visual.iconBgClass
                    }`}
                  >
                    <UnitIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">
                        {spec.shortNameTh}
                      </span>
                      <span
                        className={`font-mono-tabular text-xs font-medium shrink-0 ${
                          active ? 'text-white/90' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {spec.metricCode}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-xs truncate ${
                        active ? 'text-white/85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {spec.serviceTypeLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Shift & Metadata */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  ข้อมูลเวรปฏิบัติงานและรูปแบบการบันทึก
                </h2>
              </div>

              <div className="inline-flex p-1 bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-lg">
                <button
                  type="button"
                  onClick={() => handleScopeChange('individual')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    form.recordScope === 'individual'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  บันทึกรายบุคคล (ตนเอง)
                </button>
                <button
                  type="button"
                  onClick={() => handleScopeChange('unit_shift')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    form.recordScope === 'unit_shift'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  บันทึกภาพรวมเวร/วัน
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  วันที่ปฏิบัติงาน
                </label>
                <input
                  type="date"
                  value={form.workDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, workDate: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  เวรที่ปฏิบัติงาน
                </label>
                <select
                  value={form.shift}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shift: e.target.value as ShiftType }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                >
                  {(Object.keys(SHIFT_LABELS) as ShiftType[]).map((s) => (
                    <option key={s} value={s}>
                      {SHIFT_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  เกณฑ์การแปลผล
                </label>
                <select
                  value={form.thresholdMode}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      thresholdMode: e.target.value as ThresholdMode,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                >
                  {(Object.keys(THRESHOLD_BANDS) as ThresholdMode[]).map((m) => (
                    <option key={m} value={m}>
                      {THRESHOLD_BANDS[m].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Section 1: Direct Nursing Care */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] bg-emerald-50/75 eyecare:bg-emerald-900/10 dark:bg-emerald-950/35 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0B6E4F]/15 dark:bg-emerald-500/20 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    ส่วนที่ 1: งานหลัก (Direct Nursing Care)
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    ∑ (จำนวนผู้ป่วยแต่ละระดับความรุนแรง × ค่ามาตรฐานชั่วโมงการพยาบาล)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs text-[var(--text-muted)] mr-1">มาตรฐาน:</span>
                <button
                  type="button"
                  onClick={() => handleApplyStdPreset('min')}
                  className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-md transition-colors"
                >
                  ต่ำสุด
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyStdPreset('mid')}
                  className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-md transition-colors"
                >
                  ค่ากลาง
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyStdPreset('max')}
                  className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-md transition-colors"
                >
                  สูงสุด
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 pt-3 sm:pt-4">
              <div className="divide-y divide-[var(--border-subtle)]">
                {unitSpec.categories.map((cat, index) => {
                  const countKey =
                    cat.key === 'cat1'
                      ? 'patientsCat1'
                      : cat.key === 'cat2'
                        ? 'patientsCat2'
                        : cat.key === 'cat3'
                          ? 'patientsCat3'
                          : 'patientsCat4';
                  const stdKey =
                    cat.key === 'cat1'
                      ? 'stdHoursCat1'
                      : cat.key === 'cat2'
                        ? 'stdHoursCat2'
                        : cat.key === 'cat3'
                          ? 'stdHoursCat3'
                          : 'stdHoursCat4';

                  const patientCount = form[countKey];
                  const stdHours = form[stdKey];
                  const rowRequired = round2(patientCount * stdHours);
                  const maxAllowed = cat.absoluteMaxHours ?? cat.maxHours;
                  const isOutOfRange =
                    stdHours < cat.minHours || stdHours > maxAllowed;
                  const levelBadge =
                    ACUITY_COLORS[cat.key] || ACUITY_COLORS.cat1;

                  return (
                    <div key={cat.key} className="py-4 first:pt-2 last:pb-2">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="flex-1 min-w-0 flex items-start gap-3">
                          <span
                            className={`w-7 h-7 rounded-lg text-xs font-bold font-mono-tabular flex items-center justify-center shrink-0 mt-0.5 ${levelBadge}`}
                          >
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                                {cat.title}
                              </h3>
                              <span className="text-xs text-[var(--text-muted)]">
                                · {cat.minHours.toFixed(2)}–{cat.maxHours.toFixed(2)}{' '}
                                {cat.unitLabel}
                                {cat.absoluteMaxHours
                                  ? ` (สูงสุด ${cat.absoluteMaxHours.toFixed(2)})`
                                  : ''}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                              {cat.criteria}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-end gap-3 shrink-0">
                          <div className="w-24">
                            <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              จำนวนผู้ป่วย
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={500}
                              step={1}
                              value={patientCount}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  [countKey]: Math.max(0, Number(e.target.value) || 0),
                                }))
                              }
                              className="w-full px-2.5 py-2 text-sm font-mono-tabular text-right bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                            />
                          </div>

                          <div className="w-24">
                            <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              ชม./ราย
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={24}
                              step={0.25}
                              value={stdHours}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  [stdKey]: Math.max(0, Number(e.target.value) || 0),
                                }))
                              }
                              className={`w-full px-2.5 py-2 text-sm font-mono-tabular text-right text-[var(--text-primary)] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 ${
                                isOutOfRange
                                  ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/40'
                                  : 'bg-[var(--bg-input)] border-[var(--border-input)]'
                              }`}
                            />
                          </div>

                          <div className="w-24 text-right pb-2">
                            <div className="text-[11px] text-[var(--text-muted)]">ชั่วโมง</div>
                            <div className="text-sm font-semibold font-mono-tabular text-[var(--text-primary)]">
                              {rowRequired.toFixed(2)} ชม.
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">
                  รวมผู้ป่วยทั้งหมด{' '}
                  <strong className="font-mono-tabular text-[var(--text-primary)]">
                    {computed.totalPatients}
                  </strong>{' '}
                  ราย
                </span>
                <span className="text-[var(--text-secondary)]">
                  ค่างานหลัก (Direct Care) ={' '}
                  <strong className="text-base font-mono-tabular text-[#0B6E4F] dark:text-emerald-400">
                    {computed.directHours.toFixed(2)} ชม.
                  </strong>
                </span>
              </div>
            </div>
          </section>

          {/* Actual Working Hours */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] bg-amber-50/65 eyecare:bg-amber-900/10 dark:bg-amber-950/30 flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  ชั่วโมงการทำงานจริงของบุคลากรพยาบาล (Actual Working Hours)
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  นับเฉพาะชั่วโมงปฏิบัติงานจริง ไม่รวมวันลา แต่รวมชั่วโมงทำงานล่วงเวลา (OT) ในวันนั้น
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    พยาบาลวิชาชีพ (RN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step={1}
                    value={form.rnCount}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        rnCount: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular text-right bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    ผู้ช่วยฯ (NA / PN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step={1}
                    value={form.naCount}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        naCount: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular text-right bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    ชั่วโมงต่อเวร (ชม.)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[7, 8].map((hr) => (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, shiftHours: hr }))}
                        className={`px-2.5 py-2 text-xs font-mono-tabular font-medium rounded-lg border transition-colors ${
                          form.shiftHours === hr
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-[var(--bg-input)] border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                        }`}
                      >
                        {hr}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={24}
                      step={0.5}
                      value={form.shiftHours}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          shiftHours: Math.max(1, Number(e.target.value) || 8),
                        }))
                      }
                      className="w-full px-2.5 py-2 text-sm font-mono-tabular text-right bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    ชั่วโมงล่วงเวลา (OT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step={0.5}
                    value={form.otHours}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        otHours: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular text-right bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  หมายเหตุ / เหตุการณ์สำคัญในเวร (ไม่บังคับ)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  placeholder="เช่น ผู้ป่วยเกิดภาวะความดันตกขณะฟอก 1 ราย หรือ เคสรับใหม่จิตเวชมีพฤติกรรมเสี่ยง..."
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                />
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[var(--text-secondary)]">
                  บุคลากรขึ้นปฏิบัติงาน{' '}
                  <strong className="font-mono-tabular text-[var(--text-primary)]">
                    {computed.staffCount}
                  </strong>{' '}
                  คน ×{' '}
                  <span className="font-mono-tabular">{form.shiftHours}</span> ชม.
                  {form.otHours > 0 ? ` + OT ${form.otHours} ชม.` : ''}
                </span>
                <span className="text-[var(--text-secondary)]">
                  Actual Working Hours ={' '}
                  <strong className="text-base font-mono-tabular text-[var(--text-primary)]">
                    {computed.actualHours.toFixed(2)} ชม.
                  </strong>
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Summary Card */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
                <div className="w-8 h-8 rounded-lg bg-[#0B6E4F]/15 dark:bg-emerald-500/20 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Calculator className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold">
                  สรุปผลผลิตภาพทางการพยาบาลรวม
                </h2>
              </div>
              <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                {form.workDate}
              </span>
            </div>

            <div className="py-5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Activity className="w-3.5 h-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                <span>ร้อยละผลิตภาพทางการพยาบาล (% Nursing Productivity)</span>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl font-bold font-mono-tabular tracking-tight text-[var(--text-primary)]">
                  {computed.productivityPercent.toFixed(2)}%
                </span>
              </div>

              <div
                className={`mt-4 p-3.5 rounded-lg border ${statusInfo.surfaceBg} ${statusInfo.borderColor}`}
              >
                <div
                  className={`flex items-center gap-2 text-sm font-semibold ${statusInfo.textColor}`}
                >
                  {computed.status === 'optimal' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : computed.status === 'overload' ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <TrendingUp className="w-4 h-4 shrink-0" />
                  )}
                  <span>{statusInfo.label}</span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {statusInfo.description}
                </p>
              </div>

              <div className="mt-5">
                <div className="relative h-3 bg-[var(--bg-muted)] rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-sky-400/25"
                    style={{ width: `${optimalStartPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-600/50"
                    style={{
                      left: `${optimalStartPct}%`,
                      width: `${optimalWidthPct}%`,
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0 right-0 bg-rose-500/25"
                    style={{ left: `${optimalStartPct + optimalWidthPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-1.5 bg-[var(--text-primary)] rounded-full transition-all duration-200"
                    style={{ left: `calc(${markerPercent}% - 3px)` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  <span>0%</span>
                  <span>85% (เหมาะสม)</span>
                  <span>{bandInfo.maxOptimal}%</span>
                  <span>160%+</span>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-[var(--border-subtle)] space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-2">
                  <HeartPulse className="w-3.5 h-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                  ส่วนที่ 1: งานหลัก (Direct Care)
                </span>
                <span className="font-mono-tabular font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  {computed.directHours.toFixed(2)} ชม.
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-2">
                  <ClipboardList className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  ส่วนที่ 2: งานรอง (Indirect Care)
                </span>
                <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-300">
                  {computed.indirectHours.toFixed(2)} ชม.
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  ส่วนที่ 3: งานสนับสนุน (Support Work)
                </span>
                <span className="font-mono-tabular font-semibold text-violet-700 dark:text-violet-300">
                  {computed.supportHours.toFixed(2)} ชม.
                </span>
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[var(--text-secondary)] font-medium">
                  1. รวม Required Hours
                </span>
                <span className="font-mono-tabular font-bold text-[#0B6E4F] dark:text-emerald-400">
                  {computed.requiredHours.toFixed(2)} ชม.
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] font-medium">
                  2. รวม Actual Hours
                </span>
                <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                  {computed.actualHours.toFixed(2)} ชม.
                </span>
              </div>
              <div className="pt-2 border-t border-dashed border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-mono-tabular">
                <span>สูตรคำนวณ</span>
                <span>
                  ({computed.requiredHours.toFixed(2)} ÷{' '}
                  {computed.actualHours.toFixed(2)}) × 100 ={' '}
                  {computed.productivityPercent.toFixed(2)}%
                </span>
              </div>
            </div>

            {computed.hemodialysisRatio.applicable && (
              <div
                className={`mt-4 p-3.5 rounded-lg border text-xs leading-relaxed ${
                  computed.hemodialysisRatio.isCriticalOverLimit ||
                  computed.hemodialysisRatio.isGeneralOverLimit
                    ? 'bg-amber-50 eyecare:bg-amber-100/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      ตรวจสอบสัดส่วนบุคลากรต่อเตียง (สมาคมโรคไตฯ)
                    </div>
                    <p className="mt-1">{computed.hemodialysisRatio.message}</p>
                  </div>
                </div>
              </div>
            )}

            {validationError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-medium">
                {validationError}
              </div>
            )}
            {saveNotice && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-medium flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 shrink-0" />
                <span>{saveNotice}</span>
              </div>
            )}

            <div className="mt-5">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveRecord}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                {saving
                  ? 'กำลังบันทึกข้อมูล...'
                  : !currentUser
                    ? 'เข้าสู่ระบบเพื่อบันทึกค่างาน'
                    : editingRecord
                      ? 'บันทึกการแก้ไขรายการนี้'
                      : 'บันทึกค่างานรายเวรลงระบบ'}
              </button>
              <p className="mt-2 text-[11px] text-center text-[var(--text-muted)]">
                {currentUser
                  ? `บันทึกภายใต้บัญชี: ${currentUser.displayName} (${currentUser.position})`
                  : 'ทดลองคำนวณได้ทันที หรือเข้าสู่ระบบเพื่อบันทึกข้อมูลและชุดกิจกรรม'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ActivitySections
        indirectEntries={indirectEntries}
        supportEntries={supportEntries}
        onChangeQty={handleQtyChange}
        onAddActivity={handleAddActivity}
        onUpdateActivity={handleUpdateActivity}
        onDeleteActivity={handleDeleteActivity}
        onSaveTemplates={handleSaveTemplates}
        savingTemplates={savingTemplates}
        templateSavedMessage={templateSavedMsg}
        isAuthenticated={Boolean(currentUser)}
      />
    </div>
  );
};
