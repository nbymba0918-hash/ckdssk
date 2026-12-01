import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Clock,
  Download,
  Droplets,
  HeartHandshake,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Sunrise,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  SHIFT_SHORT_LABELS,
  STATUS_META,
  UNIT_STANDARDS,
} from '../constants/standards';
import type {
  ClinicalUnit,
  ShiftType,
  StaffPosition,
  UserProfile,
  WorkloadRecord,
} from '../types/nursing';
import { evaluateStatus, round2 } from '../utils/calculations';
import { exportWorkloadToExcel } from '../utils/excelExport';

interface SupervisorTeamDashboardProps {
  currentUser: UserProfile | null;
  records: WorkloadRecord[];
  loading: boolean;
  onRequireAuth: () => void;
}

const UNIT_ICON_MAP: Record<
  ClinicalUnit,
  { icon: React.ComponentType<{ className?: string }>; boxClass: string }
> = {
  hemodialysis: {
    icon: Droplets,
    boxClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  },
  psych_ipd: {
    icon: BedDouble,
    boxClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  },
  psych_opd: {
    icon: HeartHandshake,
    boxClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  },
};

const SHIFT_ICON_MAP: Record<
  ShiftType,
  { icon: React.ComponentType<{ className?: string }>; colorClass: string }
> = {
  morning: { icon: Sunrise, colorClass: 'text-amber-600 dark:text-amber-300' },
  afternoon: { icon: Sun, colorClass: 'text-orange-600 dark:text-orange-300' },
  night: { icon: Moon, colorClass: 'text-indigo-600 dark:text-indigo-300' },
  full_day: { icon: Clock, colorClass: 'text-emerald-600 dark:text-emerald-300' },
};

export const SupervisorTeamDashboard: React.FC<SupervisorTeamDashboardProps> = ({
  currentUser,
  records,
  loading,
  onRequireAuth,
}) => {
  const [unitFilter, setUnitFilter] = useState<'all' | ClinicalUnit>('all');

  const isSupervisorOrAdmin =
    currentUser?.role === 'supervisor' || currentUser?.role === 'admin';

  const filteredRecords = useMemo(() => {
    if (!isSupervisorOrAdmin) return [];
    if (unitFilter === 'all') return records;
    return records.filter((r) => r.unit === unitFilter);
  }, [isSupervisorOrAdmin, records, unitFilter]);

  const unitSummaries = useMemo(() => {
    return (Object.keys(UNIT_STANDARDS) as ClinicalUnit[]).map((unitKey) => {
      const unitRows = records.filter((r) => r.unit === unitKey);
      const req = round2(unitRows.reduce((s, r) => s + r.requiredHours, 0));
      const act = round2(unitRows.reduce((s, r) => s + r.actualHours, 0));
      const pct = act > 0 ? round2((req / act) * 100) : 0;
      const status = evaluateStatus(pct, 'standard_110');
      return {
        unitKey,
        spec: UNIT_STANDARDS[unitKey],
        count: unitRows.length,
        patients: unitRows.reduce((s, r) => s + r.totalPatients, 0),
        requiredHours: req,
        actualHours: act,
        productivityPercent: pct,
        status,
      };
    });
  }, [records]);

  const shiftSummaries = useMemo(() => {
    return (['morning', 'afternoon', 'night', 'full_day'] as ShiftType[]).map(
      (shiftKey) => {
        const rows = filteredRecords.filter((r) => r.shift === shiftKey);
        const req = round2(rows.reduce((s, r) => s + r.requiredHours, 0));
        const act = round2(rows.reduce((s, r) => s + r.actualHours, 0));
        const pct = act > 0 ? round2((req / act) * 100) : 0;
        return {
          shiftKey,
          label: SHIFT_SHORT_LABELS[shiftKey],
          count: rows.length,
          requiredHours: req,
          actualHours: act,
          productivityPercent: pct,
          status: evaluateStatus(pct, 'standard_110'),
        };
      },
    );
  }, [filteredRecords]);

  const perStaffSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        name: string;
        position: StaffPosition;
        units: Set<ClinicalUnit>;
        shifts: number;
        patients: number;
        requiredHours: number;
        actualHours: number;
        otHours: number;
        overloadShifts: number;
      }
    >();

    for (const r of filteredRecords) {
      const entry = map.get(r.ownerUid) ?? {
        uid: r.ownerUid,
        name: r.staffName,
        position: r.staffPosition,
        units: new Set<ClinicalUnit>(),
        shifts: 0,
        patients: 0,
        requiredHours: 0,
        actualHours: 0,
        otHours: 0,
        overloadShifts: 0,
      };
      entry.units.add(r.unit);
      entry.shifts += 1;
      entry.patients += r.totalPatients;
      entry.requiredHours = round2(entry.requiredHours + r.requiredHours);
      entry.actualHours = round2(entry.actualHours + r.actualHours);
      entry.otHours = round2(entry.otHours + r.otHours);
      if (r.status === 'overload') entry.overloadShifts += 1;
      map.set(r.ownerUid, entry);
    }

    return Array.from(map.values())
      .map((item) => {
        const pct =
          item.actualHours > 0
            ? round2((item.requiredHours / item.actualHours) * 100)
            : 0;
        const status = evaluateStatus(pct, 'standard_110');
        return {
          ...item,
          unitList: Array.from(item.units)
            .map((u) => UNIT_STANDARDS[u].shortNameTh)
            .join(', '),
          productivityPercent: pct,
          status,
        };
      })
      .sort((a, b) => b.productivityPercent - a.productivityPercent);
  }, [filteredRecords]);

  if (!currentUser) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          มุมมองสำหรับหัวหน้างานบริหารจัดการอัตรากำลังทีม
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          กรุณาเข้าสู่ระบบด้วยบัญชีหัวหน้างานหรือผู้ดูแลระบบเพื่อดูค่างานของทุกคนในทีมและบริหารจัดการอัตรากำลัง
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

  if (!isSupervisorOrAdmin) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          จำกัดสิทธิ์เฉพาะหัวหน้างานและผู้ดูแลระบบ
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          บัญชีปัจจุบัน ({currentUser.displayName}) อยู่ในระดับ{' '}
          <strong>ผู้ปฏิบัติงาน (User)</strong> จึงสามารถบันทึกค่างานและดูแดชบอร์ดของตนเองได้เท่านั้น
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
                ระบบบริหารจัดการอัตรากำลัง · สิทธิ{currentUser.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'หัวหน้างาน (Supervisor)'}
              </p>
              <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                ภาพรวมค่างานทั้งทีม แผนกไตเทียมและจิตเวช โรงพยาบาลสังขละบุรี
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={unitFilter}
              onChange={(e) =>
                setUnitFilter(e.target.value as 'all' | ClinicalUnit)
              }
              className="px-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
            >
              <option value="all">ทุกหน่วยงาน (ไตเทียม + จิตเวช)</option>
              <option value="hemodialysis">เฉพาะหน่วยไตเทียม</option>
              <option value="psych_ipd">เฉพาะหอผู้ป่วยในจิตเวช</option>
              <option value="psych_opd">เฉพาะผู้ป่วยนอกจิตเวช</option>
            </select>

            <button
              type="button"
              disabled={filteredRecords.length === 0}
              onClick={() =>
                exportWorkloadToExcel(filteredRecords, {
                  reportTitle: 'รายงานสรุปค่างานทีมสำหรับหัวหน้างาน',
                  exportedBy: `${currentUser.displayName} (หัวหน้างาน)`,
                  isSupervisorReport: true,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ส่งออกรายงานทีม (.xlsx)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {unitSummaries.map((u) => {
          const meta = STATUS_META[u.status];
          const unitVisual = UNIT_ICON_MAP[u.unitKey];
          const UnitIcon = unitVisual.icon;
          return (
            <div
              key={u.unitKey}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${unitVisual.boxClass}`}>
                    <UnitIcon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {u.spec.shortNameTh}
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                  {u.spec.metricCode} · {u.count} เวร
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div className="text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
                  {u.count > 0 ? `${u.productivityPercent.toFixed(2)}%` : '—'}
                </div>
                {u.count > 0 && (
                  <span className={`text-xs font-semibold ${meta.textColor}`}>
                    {meta.shortLabel}
                  </span>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-mono-tabular">
                <span>Req: {u.requiredHours.toFixed(1)} ชม.</span>
                <span>Act: {u.actualHours.toFixed(1)} ชม.</span>
                <span>ผู้ป่วย: {u.patients}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          สรุปผลิตภาพจำแนกตามเวรปฏิบัติงาน
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shiftSummaries.map((s) => {
            const meta = STATUS_META[s.status];
            const shiftIconCfg = SHIFT_ICON_MAP[s.shiftKey];
            const ShiftIcon = shiftIconCfg.icon;
            return (
              <div
                key={s.shiftKey}
                className="p-4 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <ShiftIcon className={`w-3.5 h-3.5 ${shiftIconCfg.colorClass}`} />
                    {s.label}
                  </span>
                  <span className="font-mono-tabular">{s.count} รายการ</span>
                </div>
                <div className="mt-2 text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
                  {s.count > 0 ? `${s.productivityPercent.toFixed(2)}%` : '—'}
                </div>
                <div className="mt-1 text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {s.requiredHours.toFixed(1)} / {s.actualHours.toFixed(1)} ชม.
                  {s.count > 0 ? ` · ${meta.shortLabel}` : ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ค่างานรายบุคคลของสมาชิกในทีม (เพื่อบริหารจัดการอัตรากำลัง)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              แสดงภาระงานสะสมของบุคลากรแต่ละราย พร้อมข้อเสนอแนะการจัดสรรอัตรากำลังและ OT
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-[var(--bg-muted)] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : perStaffSummaries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-muted)]">
            ยังไม่มีข้อมูลบันทึกค่างานในหน่วยงานที่เลือก
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="py-3 px-4">ชื่อ-นามสกุล · ตำแหน่ง</th>
                  <th className="py-3 px-4">หน่วยงานที่บันทึก</th>
                  <th className="py-3 px-4 text-right">จำนวนเวร</th>
                  <th className="py-3 px-4 text-right">ผู้ป่วยรวม</th>
                  <th className="py-3 px-4 text-right">Required / Actual</th>
                  <th className="py-3 px-4 text-right">OT (ชม.)</th>
                  <th className="py-3 px-4 text-right">% Productivity</th>
                  <th className="py-3 px-4">แนวทางบริหารอัตรากำลัง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {perStaffSummaries.map((staff) => {
                  const meta = STATUS_META[staff.status];
                  const advice =
                    staff.status === 'overload'
                      ? 'ภาระงานล้นเกิน ควรเสริมทีมหรือเกลี่ยเคสช่วย'
                      : staff.status === 'under'
                        ? 'อัตรากำลังเหลือ สามารถช่วยสนับสนุนเวรอื่นได้'
                        : 'ภาระงานสมดุลและปลอดภัยตามมาตรฐาน';

                  return (
                    <tr key={staff.uid} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {staff.name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {staff.position}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {staff.unitList}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[var(--text-primary)]">
                        {staff.shifts}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[var(--text-primary)]">
                        {staff.patients}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap text-[var(--text-secondary)]">
                        {staff.requiredHours.toFixed(1)} /{' '}
                        {staff.actualHours.toFixed(1)} ชม.
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-amber-700 dark:text-amber-300">
                        {staff.otHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[var(--text-primary)]">
                        {staff.productivityPercent.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4">
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textColor}`}
                        >
                          {staff.status === 'optimal' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : staff.status === 'overload' ? (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{advice}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
