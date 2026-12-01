import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  SHIFT_SHORT_LABELS,
  STATUS_META,
  UNIT_STANDARDS,
} from '../constants/standards';
import { deleteWorkloadRecord } from '../services/firebaseService';
import type {
  ClinicalUnit,
  ProductivityStatus,
  ShiftType,
  UserProfile,
  WorkloadRecord,
} from '../types/nursing';
import { round2 } from '../utils/calculations';
import { exportWorkloadToExcel } from '../utils/excelExport';

interface RecordsReportViewProps {
  currentUser: UserProfile | null;
  records: WorkloadRecord[];
  loading: boolean;
  onEditRecord: (record: WorkloadRecord) => void;
  onDeletedRecord: (recordId: string) => void;
  onGoToCalculator: () => void;
  onRequireAuth: () => void;
}

export const RecordsReportView: React.FC<RecordsReportViewProps> = ({
  currentUser,
  records,
  loading,
  onEditRecord,
  onDeletedRecord,
  onGoToCalculator,
  onRequireAuth,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<'all' | ClinicalUnit>('all');
  const [shiftFilter, setShiftFilter] = useState<'all' | ShiftType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductivityStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const isSupervisor =
    currentUser?.role === 'supervisor' || currentUser?.role === 'admin';

  const visibleRecords = useMemo(() => {
    if (!currentUser) return [];
    const scoped = isSupervisor
      ? records
      : records.filter((r) => r.ownerUid === currentUser.uid);

    return scoped.filter((r) => {
      if (unitFilter !== 'all' && r.unit !== unitFilter) return false;
      if (shiftFilter !== 'all' && r.shift !== shiftFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateFrom && r.workDate < dateFrom) return false;
      if (dateTo && r.workDate > dateTo) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hitName = r.staffName.toLowerCase().includes(q);
        const hitNotes = (r.notes || '').toLowerCase().includes(q);
        if (!hitName && !hitNotes) return false;
      }
      return true;
    });
  }, [
    currentUser,
    isSupervisor,
    records,
    unitFilter,
    shiftFilter,
    statusFilter,
    dateFrom,
    dateTo,
    searchQuery,
  ]);

  const summary = useMemo(() => {
    const totalShifts = visibleRecords.length;
    const totalPatients = visibleRecords.reduce((s, r) => s + r.totalPatients, 0);
    const totalRequired = round2(
      visibleRecords.reduce((s, r) => s + r.requiredHours, 0),
    );
    const totalActual = round2(
      visibleRecords.reduce((s, r) => s + r.actualHours, 0),
    );
    const totalOt = round2(visibleRecords.reduce((s, r) => s + r.otHours, 0));
    const avgProductivity =
      totalActual > 0 ? round2((totalRequired / totalActual) * 100) : 0;
    return {
      totalShifts,
      totalPatients,
      totalRequired,
      totalActual,
      totalOt,
      avgProductivity,
    };
  }, [visibleRecords]);

  const handleDelete = async (recordId: string) => {
    if (!currentUser) return;
    setDeletingId(recordId);
    setErrorMsg('');
    try {
      await deleteWorkloadRecord(recordId);
      setConfirmDeleteId(null);
      setDeletingId(null);
      onDeletedRecord(recordId);
    } catch (err) {
      setDeletingId(null);
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถลบรายการได้');
    }
  };

  const handleExportExcel = () => {
    if (!currentUser || visibleRecords.length === 0) return;
    exportWorkloadToExcel(visibleRecords, {
      reportTitle: isSupervisor
        ? 'รายงานสรุปผลการปฏิบัติงานรายเวรรายบุคคล (ภาพรวมทีม)'
        : `รายงานสรุปผลการปฏิบัติงานส่วนบุคคล (${currentUser.displayName})`,
      exportedBy: `${currentUser.displayName} (${currentUser.position})`,
      isSupervisorReport: isSupervisor,
    });
  };

  if (!currentUser) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          เข้าสู่ระบบเพื่อดูรายงานรายเวรรายบุคคลและส่งออก Excel
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          ข้อมูลรายงานรายเวรจำกัดสิทธิ์สำหรับหัวหน้างานและผู้ดูแลระบบ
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

  if (!isSupervisor) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
          จำกัดสิทธิ์เฉพาะหัวหน้างานและผู้ดูแลระบบ
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          ผู้ใช้งานระดับ <strong>User</strong> สามารถเข้าถึงเฉพาะหน้าบันทึก/คำนวณค่างานและแดชบอร์ดของตนเองเท่านั้น
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
                {isSupervisor
                  ? 'สิทธิหัวหน้างาน · แสดงรายงานค่างานรายเวรของบุคลากรทุกคนในทีม'
                  : `สิทธิผู้ปฏิบัติงานรายบุคคล · แสดงเฉพาะบันทึกของ ${currentUser.displayName}`}
              </p>
              <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                รายงานสรุปผลการปฏิบัติงานรายเวรรายบุคคล
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onGoToCalculator}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              บันทึกค่างานใหม่
            </button>
            <button
              type="button"
              disabled={visibleRecords.length === 0}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ส่งออก Excel (.xlsx)
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="mt-5 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อผู้บันทึก หรือหมายเหตุ..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30 focus:border-[#0B6E4F]"
            />
          </div>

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

          <select
            value={shiftFilter}
            onChange={(e) =>
              setShiftFilter(e.target.value as 'all' | ShiftType)
            }
            className="px-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
          >
            <option value="all">ทุกเวร</option>
            <option value="morning">เวรเช้า</option>
            <option value="afternoon">เวรบ่าย</option>
            <option value="night">เวรดึก</option>
            <option value="full_day">เต็มวัน (3 เวร)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | ProductivityStatus)
            }
            className="px-3 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/30"
          >
            <option value="all">ทุกสถานะ</option>
            <option value="optimal">ระดับเหมาะสม (85–110%)</option>
            <option value="overload">ภาระงานล้นเกิน (&gt;110%)</option>
            <option value="under">อัตรากำลังเกิน (&lt;85%)</option>
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="ตั้งแต่วันที่"
              className="w-full px-2 py-2 text-xs font-mono-tabular bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
            />
            <span className="text-[var(--text-muted)] text-xs">-</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="ถึงวันที่"
              className="w-full px-2 py-2 text-xs font-mono-tabular bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-input)] rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">รายการที่บันทึก</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {summary.totalShifts}{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">เวร</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">ผู้ป่วยสะสมรวม</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {summary.totalPatients}{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">ราย/ครั้ง</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Required / Actual (OT)</div>
            <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {summary.totalRequired.toFixed(1)}{' '}
              <span className="text-[var(--text-muted)] font-normal">/</span>{' '}
              {summary.totalActual.toFixed(1)} ชม.
            </div>
            <div className="text-[11px] font-mono-tabular text-amber-700 dark:text-amber-300 mt-0.5">
              รวม OT {summary.totalOt.toFixed(1)} ชม.
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">% Productivity เฉลี่ยรวม</div>
            <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#0B6E4F] dark:text-emerald-400">
              {summary.avgProductivity.toFixed(2)}%
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-11 bg-[var(--bg-muted)] rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : visibleRecords.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-50" />
            <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
              ยังไม่มีข้อมูลการบันทึกค่างานตามเงื่อนไขที่เลือก
            </h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              เริ่มคำนวณและบันทึกค่างานรายเวรแรกของคุณ เพื่อติดตามภาระงานและส่งออกรายงาน Excel
            </p>
            <button
              type="button"
              onClick={onGoToCalculator}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              ไปยังหน้าคำนวณค่างาน
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="py-3 px-4 whitespace-nowrap">วันที่ · เวร</th>
                  <th className="py-3 px-4 whitespace-nowrap">ผู้บันทึก · รูปแบบ</th>
                  <th className="py-3 px-4 whitespace-nowrap">หน่วยงาน</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ผู้ป่วย</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">งานหลัก</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">งานรอง / สนับสนุน</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">รวม / จริง (ชม.)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">% Productivity</th>
                  <th className="py-3 px-4 whitespace-nowrap">การแปลผล</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleRecords.map((r) => {
                  const statusMeta = STATUS_META[r.status];
                  const isOwn = r.ownerUid === currentUser.uid;
                  const canDelete = isOwn || isSupervisor;
                  const directHrs = round2(r.directHours ?? r.requiredHours);
                  const indirectHrs = round2(r.indirectHours ?? 0);
                  const supportHrs = round2(r.supportHours ?? 0);

                  return (
                    <tr
                      key={r.recordId}
                      className="hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="font-mono-tabular font-medium text-[var(--text-primary)]">
                          {r.workDate}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {SHIFT_SHORT_LABELS[r.shift]} · {r.shiftHours} ชม.
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-[var(--text-primary)] whitespace-nowrap">
                          {r.staffName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {r.staffPosition} ·{' '}
                          {r.recordScope === 'individual' ? 'รายบุคคล' : 'ภาพรวมเวร'}{' '}
                          ({r.staffCount} คน)
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="text-[var(--text-primary)]">
                          {UNIT_STANDARDS[r.unit].shortNameTh}
                        </div>
                        <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                          {UNIT_STANDARDS[r.unit].metricCode}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top text-right font-mono-tabular text-[var(--text-primary)] whitespace-nowrap">
                        {r.totalPatients}
                      </td>

                      <td className="py-3 px-4 align-top text-right font-mono-tabular text-[#0B6E4F] dark:text-emerald-400 whitespace-nowrap">
                        {directHrs.toFixed(2)}
                      </td>

                      <td className="py-3 px-4 align-top text-right font-mono-tabular text-xs whitespace-nowrap">
                        <div className="text-blue-700 dark:text-blue-300">
                          รอง {indirectHrs.toFixed(2)}
                        </div>
                        <div className="text-violet-700 dark:text-violet-300">
                          สนับสนุน {supportHrs.toFixed(2)}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top text-right font-mono-tabular whitespace-nowrap">
                        <div className="text-[var(--text-primary)] font-semibold">
                          {r.requiredHours.toFixed(1)} / {r.actualHours.toFixed(1)}
                        </div>
                        {r.otHours > 0 && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300">
                            OT +{r.otHours}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top text-right font-mono-tabular font-bold text-[var(--text-primary)] whitespace-nowrap">
                        {r.productivityPercent.toFixed(2)}%
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusMeta.textColor}`}
                        >
                          {r.status === 'optimal' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : r.status === 'overload' ? (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{statusMeta.shortLabel}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        {confirmDeleteId === r.recordId ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === r.recordId}
                              onClick={() => void handleDelete(r.recordId)}
                              className="px-2 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-muted)] rounded"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {isOwn && (
                              <button
                                type="button"
                                title="แก้ไขข้อมูลของตนเอง"
                                onClick={() => onEditRecord(r)}
                                className="p-1.5 text-[var(--text-muted)] hover:text-[#0B6E4F] dark:hover:text-emerald-300 hover:bg-[var(--bg-muted)] rounded-md transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                title="ลบรายการ"
                                onClick={() => setConfirmDeleteId(r.recordId)}
                                className="p-1.5 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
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
      </div>
    </div>
  );
};
