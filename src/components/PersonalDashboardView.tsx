import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  HeartPulse,
  LayoutDashboard,
  Lock,
  Plus,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  SHIFT_SHORT_LABELS,
  STATUS_META,
  UNIT_STANDARDS,
} from '../constants/standards';
import type {
  ClinicalUnit,
  UserProfile,
  WorkloadRecord,
} from '../types/nursing';
import { evaluateStatus, round2 } from '../utils/calculations';
import { exportWorkloadToExcel } from '../utils/excelExport';

interface PersonalDashboardViewProps {
  currentUser: UserProfile | null;
  records: WorkloadRecord[];
  teamUsers: UserProfile[];
  loading: boolean;
  onGoToCalculator: () => void;
  onEditRecord: (record: WorkloadRecord) => void;
  onRequireAuth: () => void;
}

export const PersonalDashboardView: React.FC<PersonalDashboardViewProps> = ({
  currentUser,
  records,
  teamUsers,
  loading,
  onGoToCalculator,
  onEditRecord,
  onRequireAuth,
}) => {
  const isSupervisor =
    currentUser?.role === 'supervisor' || currentUser?.role === 'admin';
  const [selectedUid, setSelectedUid] = useState<string>('');
  const [unitFilter, setUnitFilter] = useState<'all' | ClinicalUnit>('all');

  const activeTargetUid =
    isSupervisor && selectedUid ? selectedUid : currentUser?.uid ?? '';

  const staffOptions = useMemo(() => {
    if (!isSupervisor || !currentUser) return [];
    const map = new Map<string, { uid: string; name: string; position: string }>();
    map.set(currentUser.uid, {
      uid: currentUser.uid,
      name: `${currentUser.displayName} (ข้อมูลของฉัน)`,
      position: currentUser.position,
    });
    for (const u of teamUsers) {
      if (!map.has(u.uid)) {
        map.set(u.uid, {
          uid: u.uid,
          name: u.displayName,
          position: u.position,
        });
      }
    }
    for (const r of records) {
      if (!map.has(r.ownerUid)) {
        map.set(r.ownerUid, {
          uid: r.ownerUid,
          name: r.staffName,
          position: r.staffPosition,
        });
      }
    }
    return Array.from(map.values());
  }, [isSupervisor, currentUser, teamUsers, records]);

  const personalRecords = useMemo(() => {
    if (!activeTargetUid) return [];
    return records.filter((r) => {
      if (r.ownerUid !== activeTargetUid) return false;
      if (unitFilter !== 'all' && r.unit !== unitFilter) return false;
      return true;
    });
  }, [records, activeTargetUid, unitFilter]);

  const stats = useMemo(() => {
    const count = personalRecords.length;
    const totalPatients = personalRecords.reduce(
      (s, r) => s + r.totalPatients,
      0,
    );
    const directHours = round2(
      personalRecords.reduce((s, r) => s + (r.directHours ?? r.requiredHours), 0),
    );
    const indirectHours = round2(
      personalRecords.reduce((s, r) => s + (r.indirectHours ?? 0), 0),
    );
    const supportHours = round2(
      personalRecords.reduce((s, r) => s + (r.supportHours ?? 0), 0),
    );
    const requiredHours = round2(
      personalRecords.reduce((s, r) => s + r.requiredHours, 0),
    );
    const actualHours = round2(
      personalRecords.reduce((s, r) => s + r.actualHours, 0),
    );
    const otHours = round2(
      personalRecords.reduce((s, r) => s + r.otHours, 0),
    );
    const avgProductivity =
      actualHours > 0 ? round2((requiredHours / actualHours) * 100) : 0;
    const status = evaluateStatus(avgProductivity, 'standard_110');

    const optimalShifts = personalRecords.filter((r) => r.status === 'optimal').length;
    const overloadShifts = personalRecords.filter((r) => r.status === 'overload').length;
    const underShifts = personalRecords.filter((r) => r.status === 'under').length;

    const totalCareSum = Math.max(0.01, directHours + indirectHours + supportHours);
    const directSharePct = round2((directHours / totalCareSum) * 100);
    const indirectSharePct = round2((indirectHours / totalCareSum) * 100);
    const supportSharePct = round2((supportHours / totalCareSum) * 100);

    return {
      count,
      totalPatients,
      directHours,
      indirectHours,
      supportHours,
      requiredHours,
      actualHours,
      otHours,
      avgProductivity,
      status,
      optimalShifts,
      overloadShifts,
      underShifts,
      directSharePct,
      indirectSharePct,
      supportSharePct,
    };
  }, [personalRecords]);

  // Last 10 shifts chronological for trend chart
  const trendRecords = useMemo(() => {
    return [...personalRecords]
      .sort((a, b) => a.workDate.localeCompare(b.workDate))
      .slice(-10);
  }, [personalRecords]);

  if (!currentUser) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          เข้าสู่ระบบเพื่อดูแดชบอร์ดค่างานส่วนบุคคลของคุณ
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          แดชบอร์ดจะรวบรวมสถิติงานหลัก (Direct Care) งานรอง (Indirect Care)
          และงานสนับสนุน (Support Work) พร้อมแนวโน้ม % Productivity รายเวรของคุณ
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRequireAuth}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
          >
            เข้าสู่ระบบด้วย Google
          </button>
          <button
            type="button"
            onClick={onGoToCalculator}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 rounded-lg transition-colors"
          >
            ทดลองคำนวณค่างาน
          </button>
        </div>
      </div>
    );
  }

  const targetPersonName =
    staffOptions.find((s) => s.uid === activeTargetUid)?.name ??
    currentUser.displayName;
  const statusMeta = STATUS_META[stats.status];

  return (
    <div className="space-y-6">
      {/* Personal Dashboard Header */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
                แดชบอร์ดสรุปค่างานรายบุคคลที่บันทึก
              </div>
              <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {activeTargetUid === currentUser.uid
                  ? `ภาพรวมค่างานของ ${currentUser.displayName}`
                  : `ภาพรวมค่างานของ ${targetPersonName}`}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                รวมชั่วโมงงานหลัก (Direct Care) · งานรอง (Indirect Care) · งานสนับสนุน (Support Work)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isSupervisor && staffOptions.length > 0 && (
              <select
                value={activeTargetUid}
                onChange={(e) => setSelectedUid(e.target.value)}
                className="px-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
              >
                {staffOptions.map((opt) => (
                  <option key={opt.uid} value={opt.uid}>
                    {opt.name} ({opt.position})
                  </option>
                ))}
              </select>
            )}

            <select
              value={unitFilter}
              onChange={(e) =>
                setUnitFilter(e.target.value as 'all' | ClinicalUnit)
              }
              className="px-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
            >
              <option value="all">ทุกหน่วยงาน</option>
              <option value="hemodialysis">หน่วยไตเทียม</option>
              <option value="psych_ipd">จิตเวช IPD</option>
              <option value="psych_opd">จิตเวช OPD</option>
            </select>

            <button
              type="button"
              onClick={onGoToCalculator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              บันทึกค่างานใหม่
            </button>

            <button
              type="button"
              disabled={personalRecords.length === 0}
              onClick={() =>
                exportWorkloadToExcel(personalRecords, {
                  reportTitle: `รายงานค่างานรายบุคคล (${targetPersonName})`,
                  exportedBy: `${currentUser.displayName} (${currentUser.position})`,
                  isSupervisorReport: false,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 border border-[var(--border-subtle)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ส่งออก Excel
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--text-muted)]">จำนวนเวรที่บันทึกสะสม</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {stats.count}{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">เวร</span>
            </div>
            <div className="mt-1 text-xs font-mono-tabular text-[var(--text-muted)]">
              ผู้ป่วยรวม {stats.totalPatients} ราย · เหมาะสม {stats.optimalShifts} เวร
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--text-muted)]">ชั่วโมงภาระงานรวม (Required)</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#0B6E4F] dark:text-emerald-400">
              {stats.requiredHours.toFixed(2)}{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">ชม.</span>
            </div>
            <div className="mt-1 text-[11px] font-mono-tabular text-[var(--text-muted)]">
              หลัก {stats.directHours.toFixed(1)} · รอง {stats.indirectHours.toFixed(1)} · สนับสนุน{' '}
              {stats.supportHours.toFixed(1)}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--text-muted)]">ชั่วโมงปฏิบัติงานจริง (Actual)</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {stats.actualHours.toFixed(2)}{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">ชม.</span>
            </div>
            <div className="mt-1 text-xs font-mono-tabular text-amber-700 dark:text-amber-300">
              รวม OT {stats.otHours.toFixed(1)} ชม.
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--text-muted)]">% Productivity เฉลี่ย</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {stats.count > 0 ? `${stats.avgProductivity.toFixed(2)}%` : '—'}
            </div>
            {stats.count > 0 && (
              <div
                className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${statusMeta.textColor}`}
              >
                {stats.status === 'optimal' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : stats.status === 'overload' ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{statusMeta.shortLabel}</span>
              </div>
            )}
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 2-Column Analytics: Composition & Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Workload Composition */}
        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            โครงสร้างภาระงานตามประเภทกิจกรรม
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            สัดส่วนชั่วโมงงานหลัก งานรอง และงานสนับสนุนสะสม
          </p>

          {stats.count === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              ยังไม่มีข้อมูลบันทึก
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Proportional Stacked Bar */}
              <div className="h-4 w-full bg-[var(--bg-muted)] rounded-full overflow-hidden flex">
                <div
                  className="bg-[#0B6E4F] dark:bg-emerald-500 h-full transition-all"
                  style={{ width: `${stats.directSharePct}%` }}
                  title={`งานหลัก ${stats.directSharePct}%`}
                />
                <div
                  className="bg-blue-600 dark:bg-blue-500 h-full transition-all"
                  style={{ width: `${stats.indirectSharePct}%` }}
                  title={`งานรอง ${stats.indirectSharePct}%`}
                />
                <div
                  className="bg-violet-600 dark:bg-violet-500 h-full transition-all"
                  style={{ width: `${stats.supportSharePct}%` }}
                  title={`งานสนับสนุน ${stats.supportSharePct}%`}
                />
              </div>

              <div className="divide-y divide-[var(--border-subtle)] text-sm">
                <div className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <HeartPulse className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">
                        ส่วนที่ 1: งานหลัก (Direct Care)
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        ดูแลผู้ป่วยตรงตามระดับความรุนแรง
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {stats.directHours.toFixed(2)} ชม.
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {stats.directSharePct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <ClipboardList className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">
                        ส่วนที่ 2: งานรอง (Indirect Care)
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        บันทึกชาร์จ เตรียมยา ส่งเวร ประสานงาน
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {stats.indirectHours.toFixed(2)} ชม.
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {stats.indirectSharePct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">
                        ส่วนที่ 3: งานสนับสนุน (Support Work)
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        บริหารวอร์ด ตรวจรถช่วยชีวิต IC / CQI
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {stats.supportHours.toFixed(2)} ชม.
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {stats.supportSharePct.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Recent Trend Bar Chart */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                แนวโน้ม % Productivity รายเวรล่าสุด (สูงสุด 10 เวร)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                แถบสีเขียวอ่อนแสดงช่วงมาตรฐานเหมาะสม 85% – 110%
              </p>
            </div>
            <div className="text-xs text-[var(--text-muted)] font-mono-tabular">
              เหมาะสม {stats.optimalShifts} · ล้นเกิน {stats.overloadShifts} · ต่ำกว่าเกณฑ์{' '}
              {stats.underShifts}
            </div>
          </div>

          {trendRecords.length === 0 ? (
            <div className="py-14 text-center text-sm text-[var(--text-muted)]">
              บันทึกค่างานอย่างน้อย 1 เวร เพื่อแสดงกราฟแนวโน้ม
            </div>
          ) : (
            <div className="mt-6">
              <div className="relative h-52 border-b border-[var(--border-subtle)] flex items-end gap-2 sm:gap-3 px-2">
                {/* Optimal Band 85% - 110% scaled on 0-160% */}
                <div
                  className="absolute left-0 right-0 bg-emerald-500/12 border-y border-emerald-500/25 pointer-events-none"
                  style={{
                    bottom: `${(85 / 160) * 100}%`,
                    height: `${((110 - 85) / 160) * 100}%`,
                  }}
                />

                {trendRecords.map((r) => {
                  const capped = Math.min(160, Math.max(0, r.productivityPercent));
                  const heightPct = (capped / 160) * 100;
                  const barColor =
                    r.status === 'overload'
                      ? 'bg-rose-600 dark:bg-rose-500'
                      : r.status === 'under'
                        ? 'bg-sky-600 dark:bg-sky-500'
                        : 'bg-[#0B6E4F] dark:bg-emerald-500';

                  return (
                    <div
                      key={r.recordId}
                      className="flex-1 flex flex-col items-center justify-end h-full min-w-[36px] group"
                    >
                      <span className="text-[10px] font-mono-tabular font-semibold text-[var(--text-secondary)] mb-1">
                        {r.productivityPercent.toFixed(0)}%
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t-md ${barColor} transition-all`}
                        style={{ height: `${Math.max(4, heightPct)}%` }}
                        title={`${r.workDate} (${SHIFT_SHORT_LABELS[r.shift]}): ${r.productivityPercent.toFixed(2)}%`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex items-start gap-2 sm:gap-3 px-2">
                {trendRecords.map((r) => (
                  <div
                    key={r.recordId}
                    className="flex-1 text-center min-w-[36px]"
                  >
                    <div className="text-[10px] font-mono-tabular text-[var(--text-secondary)] truncate">
                      {r.workDate.slice(5)}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {SHIFT_SHORT_LABELS[r.shift]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Personal Recorded Shifts Table */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ประวัติการบันทึกค่างานรายเวร ({personalRecords.length} รายการ)
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-[var(--bg-muted)] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : personalRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              ยังไม่มีรายการบันทึกค่างานของบุคคลนี้
            </p>
            <button
              type="button"
              onClick={onGoToCalculator}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              บันทึกเวรแรกตอนนี้
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="py-3 px-4">วันที่ · เวร</th>
                  <th className="py-3 px-4">หน่วยงาน</th>
                  <th className="py-3 px-4 text-right">ผู้ป่วย</th>
                  <th className="py-3 px-4 text-right">งานหลัก (ชม.)</th>
                  <th className="py-3 px-4 text-right">งานรอง (ชม.)</th>
                  <th className="py-3 px-4 text-right">สนับสนุน (ชม.)</th>
                  <th className="py-3 px-4 text-right">รวม / จริง</th>
                  <th className="py-3 px-4 text-right">% Productivity</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4 text-right">แก้ไข</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {personalRecords.map((r) => {
                  const meta = STATUS_META[r.status];
                  const canEdit = r.ownerUid === currentUser.uid;
                  return (
                    <tr key={r.recordId} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono-tabular font-medium text-[var(--text-primary)]">
                          {r.workDate}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {SHIFT_SHORT_LABELS[r.shift]}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                        {UNIT_STANDARDS[r.unit].shortNameTh}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[var(--text-primary)]">
                        {r.totalPatients}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#0B6E4F] dark:text-emerald-400">
                        {(r.directHours ?? r.requiredHours).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-blue-700 dark:text-blue-300">
                        {(r.indirectHours ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-violet-700 dark:text-violet-300">
                        {(r.supportHours ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {r.requiredHours.toFixed(1)}
                        </span>{' '}
                        <span className="text-[var(--text-muted)]">/</span>{' '}
                        {r.actualHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[var(--text-primary)]">
                        {r.productivityPercent.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${meta.textColor}`}>
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => onEditRecord(r)}
                            className="p-1.5 text-[var(--text-muted)] hover:text-[#0B6E4F] dark:hover:text-emerald-300 hover:bg-[var(--bg-muted)] rounded-md"
                            title="แก้ไขบันทึกนี้"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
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
    </div>
  );
};
