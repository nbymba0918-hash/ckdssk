import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CalendarDays,
  Check,
  ClipboardList,
  Database,
  Edit3,
  Minus,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_REFERENCE_ACTIVITY_LIBRARY,
  FREQUENCY_META,
  INDIRECT_CATEGORIES,
  SUPPORT_CATEGORIES,
} from '../constants/activityLibrary';
import type {
  ActivityEntryInput,
  ActivityTemplateItem,
  ActivityType,
  SupportFrequency,
} from '../types/nursing';
import { computeActivityItemHours, round2 } from '../utils/calculations';

interface ActivitySectionsProps {
  indirectEntries: ActivityEntryInput[];
  supportEntries: ActivityEntryInput[];
  onChangeQty: (
    type: ActivityType,
    templateId: string,
    qty: number,
  ) => void;
  onAddActivity: (item: ActivityTemplateItem, initialQty: number) => Promise<void>;
  onUpdateActivity: (item: ActivityTemplateItem) => Promise<void>;
  onDeleteActivity: (type: ActivityType, templateId: string) => Promise<void>;
  onSaveTemplates: (type: ActivityType) => Promise<void>;
  savingTemplates: ActivityType | null;
  templateSavedMessage: string;
  isAuthenticated: boolean;
}

function getCategoryStyle(category: string, type: ActivityType): string {
  if (category.includes('เวชระเบียน') || category.includes('ชาร์จ')) {
    return 'bg-blue-50 text-blue-700 border-blue-200/80 eyecare:bg-blue-100/70 eyecare:text-blue-900 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60';
  }
  if (category.includes('เตรียมยา') || category.includes('ยา')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 eyecare:bg-emerald-100/70 eyecare:text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60';
  }
  if (category.includes('ประสานงาน') || category.includes('ส่งต่อ')) {
    return 'bg-amber-50 text-amber-800 border-amber-200/80 eyecare:bg-amber-100/70 eyecare:text-amber-900 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60';
  }
  if (category.includes('ส่งมอบเวร') || category.includes('บริหารวอร์ด')) {
    return 'bg-violet-50 text-violet-700 border-violet-200/80 eyecare:bg-violet-100/70 eyecare:text-violet-900 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60';
  }
  if (category.includes('รถช่วยชีวิต') || category.includes('เครื่องมือ')) {
    return 'bg-rose-50 text-rose-700 border-rose-200/80 eyecare:bg-rose-100/70 eyecare:text-rose-900 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60';
  }
  if (category.includes('ติดเชื้อ') || category.includes('IC')) {
    return 'bg-teal-50 text-teal-700 border-teal-200/80 eyecare:bg-teal-100/70 eyecare:text-teal-900 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60';
  }
  return type === 'indirect'
    ? 'bg-sky-50 text-sky-700 border-sky-200/80 eyecare:bg-sky-100/70 eyecare:text-sky-900 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60'
    : 'bg-indigo-50 text-indigo-700 border-indigo-200/80 eyecare:bg-indigo-100/70 eyecare:text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60';
}

export const ActivitySections: React.FC<ActivitySectionsProps> = ({
  indirectEntries,
  supportEntries,
  onChangeQty,
  onAddActivity,
  onUpdateActivity,
  onDeleteActivity,
  onSaveTemplates,
  savingTemplates,
  templateSavedMessage,
  isAuthenticated,
}) => {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingItem, setEditingItem] = useState<ActivityTemplateItem | null>(null);
  const [libraryOpenType, setLibraryOpenType] = useState<ActivityType | null>(null);
  const [librarySearch, setLibrarySearch] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Modal form fields
  const [formType, setFormType] = useState<ActivityType>('indirect');
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formMinutes, setFormMinutes] = useState(15);
  const [formUnitLabel, setFormUnitLabel] = useState('ราย');
  const [formFreq, setFormFreq] = useState<SupportFrequency>('daily');
  const [formQty, setFormQty] = useState(0);
  const [modalSaving, setModalSaving] = useState(false);

  const indirectTotalHours = useMemo(
    () =>
      round2(
        indirectEntries.reduce(
          (sum, e) => sum + computeActivityItemHours(e.item, e.qty),
          0,
        ),
      ),
    [indirectEntries],
  );

  const supportTotalHours = useMemo(
    () =>
      round2(
        supportEntries.reduce(
          (sum, e) => sum + computeActivityItemHours(e.item, e.qty),
          0,
        ),
      ),
    [supportEntries],
  );

  const openAddModal = (type: ActivityType) => {
    setFormType(type);
    setEditingItem(null);
    setFormTitle('');
    setFormDesc('');
    setFormCategory(
      type === 'indirect' ? INDIRECT_CATEGORIES[0] : SUPPORT_CATEGORIES[0],
    );
    setFormMinutes(type === 'indirect' ? 15 : 20);
    setFormUnitLabel(type === 'indirect' ? 'ราย' : 'ครั้ง');
    setFormFreq(type === 'indirect' ? 'per_shift' : 'daily');
    setFormQty(0);
    setModalMode('add');
  };

  const openEditModal = (entry: ActivityEntryInput) => {
    const it = entry.item;
    setFormType(it.activityType);
    setEditingItem(it);
    setFormTitle(it.title);
    setFormDesc(it.description);
    setFormCategory(it.category);
    setFormMinutes(it.stdMinutes);
    setFormUnitLabel(it.unitLabel);
    setFormFreq(it.frequency);
    setFormQty(entry.qty);
    setModalMode('edit');
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim().slice(0, 120);
    if (!cleanTitle) return;

    setModalSaving(true);
    try {
      if (modalMode === 'add') {
        const newId = `${formType === 'indirect' ? 'ind' : 'sup'}_${Date.now()}`;
        const listLen =
          formType === 'indirect'
            ? indirectEntries.length
            : supportEntries.length;
        const newItem: ActivityTemplateItem = {
          templateId: newId,
          activityType: formType,
          title: cleanTitle,
          description: formDesc.trim().slice(0, 300),
          category: (formCategory || 'ทั่วไป').trim().slice(0, 80),
          stdMinutes: Math.max(1, Math.min(600, Number(formMinutes) || 10)),
          unitLabel: (formUnitLabel || 'ครั้ง').trim().slice(0, 30),
          frequency: formType === 'indirect' ? 'per_shift' : formFreq,
          defaultQty: Math.max(0, Math.min(1000, Number(formQty) || 0)),
          sortOrder: listLen + 1,
        };
        await onAddActivity(newItem, newItem.defaultQty);
      } else if (modalMode === 'edit' && editingItem) {
        const updatedItem: ActivityTemplateItem = {
          ...editingItem,
          title: cleanTitle,
          description: formDesc.trim().slice(0, 300),
          category: (formCategory || 'ทั่วไป').trim().slice(0, 80),
          stdMinutes: Math.max(1, Math.min(600, Number(formMinutes) || 10)),
          unitLabel: (formUnitLabel || 'ครั้ง').trim().slice(0, 30),
          frequency: formType === 'indirect' ? 'per_shift' : formFreq,
          defaultQty: Math.max(0, Math.min(1000, Number(formQty) || 0)),
        };
        await onUpdateActivity(updatedItem);
        onChangeQty(formType, updatedItem.templateId, updatedItem.defaultQty);
      }
      setModalMode(null);
    } finally {
      setModalSaving(false);
    }
  };

  const libraryItems = useMemo(() => {
    if (!libraryOpenType) return [];
    const existingIds = new Set(
      (libraryOpenType === 'indirect' ? indirectEntries : supportEntries).map(
        (e) => e.item.templateId,
      ),
    );
    return ALL_REFERENCE_ACTIVITY_LIBRARY.filter((item) => {
      if (item.activityType !== libraryOpenType) return false;
      if (librarySearch.trim()) {
        const q = librarySearch.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    }).map((item) => ({
      item,
      alreadyAdded: existingIds.has(item.templateId),
    }));
  }, [libraryOpenType, librarySearch, indirectEntries, supportEntries]);

  const handleAddFromLibrary = async (item: ActivityTemplateItem) => {
    await onAddActivity(
      {
        ...item,
        sortOrder:
          (item.activityType === 'indirect'
            ? indirectEntries.length
            : supportEntries.length) + 1,
      },
      item.defaultQty,
    );
  };

  return (
    <div className="space-y-6">
      {templateSavedMessage && (
        <div className="p-3 bg-emerald-50 eyecare:bg-emerald-100/70 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{templateSavedMessage}</span>
        </div>
      )}

      {/* Section 2: Indirect Nursing Care (งานรอง) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] bg-blue-50/75 eyecare:bg-blue-900/10 dark:bg-blue-950/35">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    ส่วนที่ 2: งานรอง (Indirect Nursing Care)
                  </h2>
                  <span className="text-xs font-mono-tabular text-blue-700 dark:text-blue-300 font-semibold">
                    · {indirectEntries.length} ประเภท
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  สูตร: ∑ (ปริมาณงานจริง × เวลามาตรฐานต่อหน่วย) ÷ 60 นาที · เช่น บันทึกชาร์จ, เตรียมยา, ประสานงาน, ส่งเวร
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="px-3.5 py-2 bg-[var(--bg-surface)] border border-blue-200/80 dark:border-blue-800/60 rounded-lg text-xs">
                <span className="text-[var(--text-muted)]">ค่างานรองรวม: </span>
                <strong className="font-mono-tabular text-sm text-blue-700 dark:text-blue-300">
                  {indirectTotalHours.toFixed(2)}
                </strong>{' '}
                <span className="text-[var(--text-muted)]">ชม./วัน</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLibrarySearch('');
                  setLibraryOpenType('indirect');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] rounded-lg transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                คลังประเภทงาน
              </button>

              <button
                type="button"
                disabled={savingTemplates === 'indirect'}
                onClick={() => onSaveTemplates('indirect')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-200 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savingTemplates === 'indirect'
                  ? 'กำลังบันทึก...'
                  : isAuthenticated
                    ? 'บันทึกชุดงานรอง'
                    : 'เข้าสู่ระบบเพื่อบันทึก'}
              </button>

              <button
                type="button"
                onClick={() => openAddModal('indirect')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มประเภทงานรอง
              </button>
            </div>
          </div>
        </div>

        {indirectEntries.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              ยังไม่มีรายการงานรอง (ฐานข้อมูลว่างพร้อมใช้งานจริง)
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              เริ่มต้นบันทึกค่างานรองโดยเพิ่มรายการใหม่ด้วยตนเอง หรือเลือกจากคลังประเภทงานมาตรฐาน
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => openAddModal('indirect')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มประเภทงานรอง
              </button>
              <button
                type="button"
                onClick={() => {
                  setLibrarySearch('');
                  setLibraryOpenType('indirect');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] rounded-lg transition-colors"
              >
                <Database className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                เลือกจากคลังประเภทงาน
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="py-3 px-4 w-10">#</th>
                  <th className="py-3 px-4 min-w-[260px]">ประเภทกิจกรรมงานรอง</th>
                  <th className="py-3 px-4 whitespace-nowrap">หมวดหมู่</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">เวลามาตรฐาน</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">
                    ปริมาณงานจริงในเวร
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ค่างาน (ชม.)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {indirectEntries.map((entry, idx) => {
                  const { item, qty } = entry;
                  const hours = computeActivityItemHours(item, qty);
                  const delKey = `indirect_${item.templateId}`;

                  return (
                    <tr
                      key={item.templateId}
                      className="hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-[var(--text-muted)] align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-[var(--text-primary)] leading-snug">
                          {item.title}
                        </div>
                        {item.description && (
                          <div className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-2">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-block text-xs font-medium border px-2.5 py-1 rounded-md ${getCategoryStyle(
                            item.category,
                            'indirect',
                          )}`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono-tabular text-[var(--text-primary)] whitespace-nowrap">
                        {item.stdMinutes} นาที/{item.unitLabel}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            aria-label="ลดปริมาณ"
                            onClick={() =>
                              onChangeQty(
                                'indirect',
                                item.templateId,
                                Math.max(0, qty - 1),
                              )
                            }
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--text-secondary)] transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={1000}
                            step={1}
                            value={qty}
                            onChange={(e) =>
                              onChangeQty(
                                'indirect',
                                item.templateId,
                                Math.max(0, Math.min(1000, Number(e.target.value) || 0)),
                              )
                            }
                            className="w-16 px-2 py-1.5 text-sm font-mono-tabular text-center bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                          />
                          <button
                            type="button"
                            aria-label="เพิ่มปริมาณ"
                            onClick={() =>
                              onChangeQty(
                                'indirect',
                                item.templateId,
                                Math.min(1000, qty + 1),
                              )
                            }
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-[var(--text-muted)] w-10 text-left truncate">
                            {item.unitLabel}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono-tabular font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap">
                        {hours.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        {confirmDeleteKey === delKey ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteActivity('indirect', item.templateId);
                                setConfirmDeleteKey(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded"
                            >
                              ลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2 py-1 text-xs text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="แก้ไขกิจกรรมงานรอง"
                              onClick={() => openEditModal(entry)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-blue-600 dark:hover:text-blue-300 hover:bg-[var(--bg-muted)] rounded-md transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="ลบกิจกรรมงานรอง"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 3: Support Work / Ward Management (งานสนับสนุน) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] bg-violet-50/75 eyecare:bg-violet-900/10 dark:bg-violet-950/35">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-600/15 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    ส่วนที่ 3: งานสนับสนุน (Support Work / Ward Management)
                  </h2>
                  <span className="text-xs font-mono-tabular text-violet-700 dark:text-violet-300 font-semibold">
                    · {supportEntries.length} ประเภท
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  สูตร: ∑ (ความถี่กิจกรรม × เวลาต่อครั้ง) แปลงเป็นชั่วโมงเฉลี่ยต่อวัน · เช่น บริหารวอร์ด, ตรวจรถช่วยชีวิต, IC, CQI/HA, ตรวจนับคลังยา
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="px-3.5 py-2 bg-[var(--bg-surface)] border border-violet-200/80 dark:border-violet-800/60 rounded-lg text-xs">
                <span className="text-[var(--text-muted)]">ค่างานสนับสนุนรวม: </span>
                <strong className="font-mono-tabular text-sm text-violet-700 dark:text-violet-300">
                  {supportTotalHours.toFixed(2)}
                </strong>{' '}
                <span className="text-[var(--text-muted)]">ชม./วัน</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLibrarySearch('');
                  setLibraryOpenType('support');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] rounded-lg transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                คลังประเภทงาน
              </button>

              <button
                type="button"
                disabled={savingTemplates === 'support'}
                onClick={() => onSaveTemplates('support')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-violet-700 dark:text-violet-200 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savingTemplates === 'support'
                  ? 'กำลังบันทึก...'
                  : isAuthenticated
                    ? 'บันทึกชุดงานสนับสนุน'
                    : 'เข้าสู่ระบบเพื่อบันทึก'}
              </button>

              <button
                type="button"
                onClick={() => openAddModal('support')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มประเภทงานสนับสนุน
              </button>
            </div>
          </div>
        </div>

        {supportEntries.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              ยังไม่มีรายการงานสนับสนุน (ฐานข้อมูลว่างพร้อมใช้งานจริง)
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              เริ่มต้นบันทึกค่างานสนับสนุนโดยเพิ่มรายการใหม่ด้วยตนเอง หรือเลือกจากคลังประเภทงานมาตรฐาน
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => openAddModal('support')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มประเภทงานสนับสนุน
              </button>
              <button
                type="button"
                onClick={() => {
                  setLibrarySearch('');
                  setLibraryOpenType('support');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-input)] rounded-lg transition-colors"
              >
                <Database className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                เลือกจากคลังประเภทงาน
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="py-3 px-4 w-10">#</th>
                  <th className="py-3 px-4 min-w-[240px]">
                    ประเภทกิจกรรมงานสนับสนุน / บริหารวอร์ด
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">หมวดหมู่</th>
                  <th className="py-3 px-4 whitespace-nowrap">รอบความถี่</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">
                    จำนวนครั้งตามรอบ
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    เวลาต่อครั้ง (นาที)
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    ค่างานเฉลี่ย (ชม./วัน)
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {supportEntries.map((entry, idx) => {
                  const { item, qty } = entry;
                  const hours = computeActivityItemHours(item, qty);
                  const freqMeta = FREQUENCY_META[item.frequency];
                  const delKey = `support_${item.templateId}`;

                  return (
                    <tr
                      key={item.templateId}
                      className="hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-[var(--text-muted)] align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-[var(--text-primary)] leading-snug">
                          {item.title}
                        </div>
                        {item.description && (
                          <div className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-2">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-block text-xs font-medium border px-2.5 py-1 rounded-md ${getCategoryStyle(
                            item.category,
                            'support',
                          )}`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                          {freqMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            aria-label="ลดจำนวนครั้ง"
                            onClick={() =>
                              onChangeQty(
                                'support',
                                item.templateId,
                                Math.max(0, qty - 1),
                              )
                            }
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--text-secondary)] transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={1000}
                            step={1}
                            value={qty}
                            onChange={(e) =>
                              onChangeQty(
                                'support',
                                item.templateId,
                                Math.max(0, Math.min(1000, Number(e.target.value) || 0)),
                              )
                            }
                            className="w-16 px-2 py-1.5 text-sm font-mono-tabular text-center bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-600"
                          />
                          <button
                            type="button"
                            aria-label="เพิ่มจำนวนครั้ง"
                            onClick={() =>
                              onChangeQty(
                                'support',
                                item.templateId,
                                Math.min(1000, qty + 1),
                              )
                            }
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs text-[var(--text-muted)] w-10 text-left truncate">
                            {item.unitLabel}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono-tabular text-[var(--text-primary)] whitespace-nowrap">
                        {item.stdMinutes} นาที
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono-tabular font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap">
                        {hours.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        {confirmDeleteKey === delKey ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteActivity('support', item.templateId);
                                setConfirmDeleteKey(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded"
                            >
                              ลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2 py-1 text-xs text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="แก้ไขกิจกรรมงานสนับสนุน"
                              onClick={() => openEditModal(entry)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-violet-600 dark:hover:text-violet-300 hover:bg-[var(--bg-muted)] rounded-md transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="ลบกิจกรรมงานสนับสนุน"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: Add / Edit Activity */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    formType === 'indirect'
                      ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                  }`}
                >
                  {formType === 'indirect' ? (
                    <ClipboardList className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {modalMode === 'add'
                    ? formType === 'indirect'
                      ? 'เพิ่มประเภทงานรอง (Indirect Care)'
                      : 'เพิ่มประเภทงานสนับสนุน (Support Work)'
                    : formType === 'indirect'
                      ? 'แก้ไขกิจกรรมงานรอง'
                      : 'แก้ไขกิจกรรมงานสนับสนุน'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  ชื่อกิจกรรม
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="เช่น ตรวจเช็คสายสวนหลอดเลือด Perm Cath"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  รายละเอียดโดยย่อ
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="ระบุขอบเขตงานหรือขั้นตอนปฏิบัติ..."
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    หมวดหมู่
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                  >
                    {(formType === 'indirect'
                      ? INDIRECT_CATEGORIES
                      : SUPPORT_CATEGORIES
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    เวลามาตรฐาน (นาทีต่อหน่วย/ครั้ง)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={600}
                    step={1}
                    value={formMinutes}
                    onChange={(e) =>
                      setFormMinutes(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    หน่วยนับ
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={formUnitLabel}
                    onChange={(e) => setFormUnitLabel(e.target.value)}
                    placeholder="ราย / เคส / ครั้ง"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                  />
                </div>

                {formType === 'support' && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      รอบความถี่
                    </label>
                    <select
                      value={formFreq}
                      onChange={(e) =>
                        setFormFreq(e.target.value as SupportFrequency)
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                    >
                      <option value="daily">ทุกวัน (Daily)</option>
                      <option value="weekly">ต่อสัปดาห์ (Weekly)</option>
                      <option value="monthly">ต่อเดือน (Monthly)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    ปริมาณตั้งต้น
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={1}
                    value={formQty}
                    onChange={(e) =>
                      setFormQty(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] hover:opacity-85 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {modalSaving ? 'กำลังบันทึก...' : 'บันทึกกิจกรรม'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Activity Template Library */}
      {libraryOpenType && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {libraryOpenType === 'indirect'
                      ? 'คลังประเภทงานรอง (แผนกไตเทียมและจิตเวช)'
                      : 'คลังประเภทงานสนับสนุน / บริหารวอร์ด'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    เลือกเพิ่มกิจกรรมมาตรฐานเข้าสู่ตารางค่างานของคุณได้ทันที
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpenType(null)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[var(--border-subtle)]">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="ค้นหากิจกรรมงานพยาบาล..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {libraryItems.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--text-muted)]">
                  ไม่พบรายการที่ตรงกับคำค้นหา
                </div>
              ) : (
                libraryItems.map(({ item, alreadyAdded }) => (
                  <div
                    key={item.templateId}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[var(--text-primary)]">
                        {item.title}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {item.description}
                      </div>
                      <div className="mt-1.5 text-[11px] text-[var(--text-muted)] font-mono-tabular">
                        {item.category} · {item.stdMinutes} นาที/{item.unitLabel}
                        {item.activityType === 'support'
                          ? ` · ${FREQUENCY_META[item.frequency].label}`
                          : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => void handleAddFromLibrary(item)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg shrink-0 transition-colors ${
                        alreadyAdded
                          ? 'bg-[var(--bg-muted)] text-[var(--text-muted)] cursor-default'
                          : 'bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {alreadyAdded ? 'เพิ่มแล้ว' : '+ เพิ่มรายการ'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
