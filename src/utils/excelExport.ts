import * as XLSX from 'xlsx';
import {
  SHIFT_LABELS,
  STATUS_META,
  THRESHOLD_BANDS,
  UNIT_STANDARDS,
} from '../constants/standards';
import type { WorkloadRecord } from '../types/nursing';
import { round2 } from './calculations';

export function exportWorkloadToExcel(
  records: WorkloadRecord[],
  options: {
    reportTitle: string;
    exportedBy: string;
    isSupervisorReport: boolean;
  },
) {
  const wb = XLSX.utils.book_new();

  const totalRecords = records.length;
  const totalPatients = records.reduce((sum, r) => sum + r.totalPatients, 0);
  const totalDirect = round2(
    records.reduce((sum, r) => sum + (r.directHours ?? r.requiredHours), 0),
  );
  const totalIndirect = round2(
    records.reduce((sum, r) => sum + (r.indirectHours ?? 0), 0),
  );
  const totalSupport = round2(
    records.reduce((sum, r) => sum + (r.supportHours ?? 0), 0),
  );
  const totalRequired = round2(records.reduce((sum, r) => sum + r.requiredHours, 0));
  const totalActual = round2(records.reduce((sum, r) => sum + r.actualHours, 0));
  const totalOt = round2(records.reduce((sum, r) => sum + r.otHours, 0));
  const overallProductivity =
    totalActual > 0 ? round2((totalRequired / totalActual) * 100) : 0;

  const optimalCount = records.filter((r) => r.status === 'optimal').length;
  const overloadCount = records.filter((r) => r.status === 'overload').length;
  const underCount = records.filter((r) => r.status === 'under').length;

  const summaryRows = [
    { รายการ: 'หน่วยงาน', ข้อมูล: 'โรงพยาบาลสังขละบุรี (แผนกไตเทียมและจิตเวช)' },
    { รายการ: 'ประเภทรายงาน', ข้อมูล: options.reportTitle },
    { รายการ: 'ผู้ส่งออกรายงาน', ข้อมูล: options.exportedBy },
    {
      รายการ: 'วันที่ส่งออก',
      ข้อมูล: new Date().toLocaleString('th-TH', {
        dateStyle: 'long',
        timeStyle: 'short',
      }),
    },
    { รายการ: 'จำนวนรายการที่บันทึกทั้งหมด (เวร/วัน)', ข้อมูล: totalRecords },
    { รายการ: 'จำนวนผู้ป่วยสะสมรวม (ราย/ครั้ง)', ข้อมูล: totalPatients },
    { รายการ: 'ชั่วโมงงานหลักรวม (Direct Care Hours)', ข้อมูล: totalDirect },
    { รายการ: 'ชั่วโมงงานรองรวม (Indirect Care Hours)', ข้อมูล: totalIndirect },
    { รายการ: 'ชั่วโมงงานสนับสนุนรวม (Support Work Hours)', ข้อมูล: totalSupport },
    { รายการ: 'ชั่วโมงการพยาบาลที่ต้องการรวมทั้งหมด (Required Hours)', ข้อมูล: totalRequired },
    { รายการ: 'ชั่วโมงการทำงานจริงรวม (Actual Hours)', ข้อมูล: totalActual },
    { รายการ: 'ชั่วโมงล่วงเวลารวม (OT Hours)', ข้อมูล: totalOt },
    { รายการ: 'ร้อยละผลิตภาพทางการพยาบาลเฉลี่ยรวม (% Productivity)', ข้อมูล: overallProductivity },
    { รายการ: 'จำนวนเวรระดับเหมาะสม (Optimal)', ข้อมูล: optimalCount },
    { รายการ: 'จำนวนเวรภาระงานล้นเกิน (Overload)', ข้อมูล: overloadCount },
    { รายการ: 'จำนวนเวรอัตรากำลังเกินภาระงาน (Under)', ข้อมูล: underCount },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 52 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'สรุปภาพรวม');

  const detailRows = records.map((r, idx) => ({
    'ลำดับ': idx + 1,
    'วันที่ปฏิบัติงาน': r.workDate,
    'หน่วยงาน': UNIT_STANDARDS[r.unit].shortNameTh,
    'ตัวชี้วัด': UNIT_STANDARDS[r.unit].metricCode,
    'เวร': SHIFT_LABELS[r.shift],
    'รูปแบบการบันทึก': r.recordScope === 'individual' ? 'รายบุคคล' : 'ภาพรวมเวร',
    'ผู้บันทึก': r.staffName,
    'ตำแหน่ง': r.staffPosition,
    'จำนวน RN': r.rnCount,
    'จำนวน NA/PN': r.naCount,
    'บุคลากรรวม (คน)': r.staffCount,
    'ชั่วโมง/เวร': r.shiftHours,
    'OT (ชม.)': r.otHours,
    'ผู้ป่วยรวม (ราย)': r.totalPatients,
    'งานหลัก Direct (ชม.)': round2(r.directHours ?? r.requiredHours),
    'งานรอง Indirect (ชม.)': round2(r.indirectHours ?? 0),
    'งานสนับสนุน Support (ชม.)': round2(r.supportHours ?? 0),
    'Required รวม (ชม.)': r.requiredHours,
    'Actual Hours (ชม.)': r.actualHours,
    '% Productivity': r.productivityPercent,
    'เกณฑ์ที่ใช้': THRESHOLD_BANDS[r.thresholdMode].label,
    'ผลการประเมิน': STATUS_META[r.status].shortLabel,
    'รายละเอียดงานรอง': r.indirectSummary || '-',
    'รายละเอียดงานสนับสนุน': r.supportSummary || '-',
    'หมายเหตุ': r.notes || '-',
  }));

  const wsDetails = XLSX.utils.json_to_sheet(detailRows);
  wsDetails['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 16 },
    { wch: 10 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 15 },
    { wch: 24 },
    { wch: 22 },
    { wch: 40 },
    { wch: 40 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetails, 'รายงานรายเวรรายบุคคล');

  const byStaff = new Map<
    string,
    {
      name: string;
      position: string;
      shifts: number;
      patients: number;
      direct: number;
      indirect: number;
      support: number;
      required: number;
      actual: number;
      ot: number;
      overloadCount: number;
    }
  >();

  for (const r of records) {
    const key = `${r.ownerUid}__${r.staffName}`;
    const existing = byStaff.get(key) ?? {
      name: r.staffName,
      position: r.staffPosition,
      shifts: 0,
      patients: 0,
      direct: 0,
      indirect: 0,
      support: 0,
      required: 0,
      actual: 0,
      ot: 0,
      overloadCount: 0,
    };
    existing.shifts += 1;
    existing.patients += r.totalPatients;
    existing.direct = round2(existing.direct + (r.directHours ?? r.requiredHours));
    existing.indirect = round2(existing.indirect + (r.indirectHours ?? 0));
    existing.support = round2(existing.support + (r.supportHours ?? 0));
    existing.required = round2(existing.required + r.requiredHours);
    existing.actual = round2(existing.actual + r.actualHours);
    existing.ot = round2(existing.ot + r.otHours);
    if (r.status === 'overload') existing.overloadCount += 1;
    byStaff.set(key, existing);
  }

  const staffRows = Array.from(byStaff.values()).map((s, idx) => {
    const pct = s.actual > 0 ? round2((s.required / s.actual) * 100) : 0;
    return {
      'ลำดับ': idx + 1,
      'ชื่อ-นามสกุล': s.name,
      'ตำแหน่ง': s.position,
      'จำนวนเวรที่บันทึก': s.shifts,
      'ผู้ป่วยที่ดูแลรวม (ราย)': s.patients,
      'งานหลัก Direct (ชม.)': s.direct,
      'งานรอง Indirect (ชม.)': s.indirect,
      'งานสนับสนุน Support (ชม.)': s.support,
      'Required Hours รวม': s.required,
      'Actual Hours รวม': s.actual,
      'OT รวม (ชม.)': s.ot,
      '% Productivity เฉลี่ย': pct,
      'จำนวนเวรที่ภาระงานล้นเกิน': s.overloadCount,
    };
  });

  const wsStaff = XLSX.utils.json_to_sheet(staffRows);
  wsStaff['!cols'] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 16 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 22 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStaff, 'สรุปรายบุคคล');

  const todayStr = new Date().toISOString().slice(0, 10);
  const scopeTag = options.isSupervisorReport ? 'Team' : 'Personal';
  XLSX.writeFile(
    wb,
    `Sangkhlaburi_Nursing_Productivity_${scopeTag}_${todayStr}.xlsx`,
  );
}
