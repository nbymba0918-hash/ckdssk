import { FREQUENCY_META } from '../constants/activityLibrary';
import { THRESHOLD_BANDS, UNIT_STANDARDS } from '../constants/standards';
import type {
  ActivityEntryInput,
  ActivityTemplateItem,
  CalculatorFormState,
  ProductivityStatus,
  StaffPosition,
  ThresholdMode,
  WorkloadRecord,
} from '../types/nursing';

export interface ProductivityComputation {
  totalPatients: number;
  directHours: number;
  indirectHours: number;
  supportHours: number;
  requiredHours: number;
  staffCount: number;
  actualHours: number;
  productivityPercent: number;
  status: ProductivityStatus;
  breakdown: {
    cat1Hours: number;
    cat2Hours: number;
    cat3Hours: number;
    cat4Hours: number;
    baseWorkingHours: number;
    otHours: number;
  };
  hemodialysisRatio: {
    applicable: boolean;
    generalPatients: number;
    criticalPatients: number;
    generalRatioPerRn: number | null;
    isGeneralOverLimit: boolean;
    isCriticalOverLimit: boolean;
    message: string;
  };
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function computeActivityItemHours(
  item: ActivityTemplateItem,
  qty: number,
): number {
  const safeQty = Math.max(0, Number(qty) || 0);
  const safeMin = Math.max(0, Number(item.stdMinutes) || 0);
  if (item.activityType === 'indirect') {
    return round2((safeQty * safeMin) / 60);
  }
  const divisor = FREQUENCY_META[item.frequency]?.divisor ?? 1;
  return round2((safeQty * safeMin) / 60 / divisor);
}

export function formatActivitySummary(
  entries: ActivityEntryInput[],
  maxLen = 1000,
): string {
  const lines = entries
    .filter((e) => (e.qty || 0) > 0)
    .map((e) => {
      const hrs = computeActivityItemHours(e.item, e.qty);
      return `${e.item.title} (${e.qty} ${e.item.unitLabel} = ${hrs.toFixed(2)} ชม.)`;
    });
  if (lines.length === 0) return '-';
  return lines.join(' | ').slice(0, maxLen);
}

export function evaluateStatus(
  productivityPercent: number,
  thresholdMode: ThresholdMode,
): ProductivityStatus {
  const band = THRESHOLD_BANDS[thresholdMode];
  if (productivityPercent < band.minOptimal) return 'under';
  if (productivityPercent > band.maxOptimal) return 'overload';
  return 'optimal';
}

export function calculateProductivity(
  form: CalculatorFormState,
  indirectEntries: ActivityEntryInput[] = [],
  supportEntries: ActivityEntryInput[] = [],
): ProductivityComputation {
  const spec = UNIT_STANDARDS[form.unit];
  const hasCat3 = spec.categories.some((c) => c.key === 'cat3');
  const hasCat4 = spec.categories.some((c) => c.key === 'cat4');

  const p1 = Math.max(0, Math.min(500, Math.floor(form.patientsCat1 || 0)));
  const p2 = Math.max(0, Math.min(500, Math.floor(form.patientsCat2 || 0)));
  const p3 = hasCat3 ? Math.max(0, Math.min(500, Math.floor(form.patientsCat3 || 0))) : 0;
  const p4 = hasCat4 ? Math.max(0, Math.min(500, Math.floor(form.patientsCat4 || 0))) : 0;

  const s1 = Math.max(0, Math.min(24, Number(form.stdHoursCat1) || 0));
  const s2 = Math.max(0, Math.min(24, Number(form.stdHoursCat2) || 0));
  const s3 = hasCat3 ? Math.max(0, Math.min(24, Number(form.stdHoursCat3) || 0)) : 0;
  const s4 = hasCat4 ? Math.max(0, Math.min(24, Number(form.stdHoursCat4) || 0)) : 0;

  const cat1Hours = round2(p1 * s1);
  const cat2Hours = round2(p2 * s2);
  const cat3Hours = round2(p3 * s3);
  const cat4Hours = round2(p4 * s4);

  const totalPatients = p1 + p2 + p3 + p4;
  const directHours = round2(cat1Hours + cat2Hours + cat3Hours + cat4Hours);

  const indirectHours = round2(
    indirectEntries.reduce(
      (sum, entry) => sum + computeActivityItemHours(entry.item, entry.qty),
      0,
    ),
  );
  const supportHours = round2(
    supportEntries.reduce(
      (sum, entry) => sum + computeActivityItemHours(entry.item, entry.qty),
      0,
    ),
  );

  const requiredHours = round2(directHours + indirectHours + supportHours);

  const shiftHours = Math.max(1, Math.min(24, Number(form.shiftHours) || 8));
  const otHours = Math.max(0, Math.min(200, Number(form.otHours) || 0));

  let rnCount = Math.max(0, Math.min(200, Math.floor(form.rnCount || 0)));
  let naCount = Math.max(0, Math.min(200, Math.floor(form.naCount || 0)));

  if (form.recordScope === 'individual') {
    if (rnCount + naCount === 0) {
      rnCount = 1;
    }
  }

  const staffCount = Math.max(1, rnCount + naCount);
  const baseWorkingHours = round2(staffCount * shiftHours);
  const actualHours = round2(baseWorkingHours + otHours);

  const productivityPercent =
    actualHours > 0 ? round2((requiredHours / actualHours) * 100) : 0;

  const status = evaluateStatus(productivityPercent, form.thresholdMode);

  let hemodialysisRatio: ProductivityComputation['hemodialysisRatio'] = {
    applicable: false,
    generalPatients: 0,
    criticalPatients: 0,
    generalRatioPerRn: null,
    isGeneralOverLimit: false,
    isCriticalOverLimit: false,
    message: '',
  };

  if (form.unit === 'hemodialysis') {
    const generalPatients = p1 + p2;
    const criticalPatients = p3;
    const effectiveRns = Math.max(0, rnCount);
    const rnNeededForCritical = criticalPatients * 0.5;
    const remainingRnForGeneral = Math.max(0, effectiveRns - rnNeededForCritical);
    const generalRatioPerRn =
      effectiveRns > 0 ? round2(generalPatients / effectiveRns) : null;
    const isCriticalOverLimit =
      criticalPatients > 0 && (effectiveRns === 0 || criticalPatients > effectiveRns * 2);
    const isGeneralOverLimit =
      generalPatients > 0 &&
      (remainingRnForGeneral <= 0 || generalPatients > remainingRnForGeneral * 4);

    let message = 'สัดส่วนพยาบาลต่อเตียงอยู่ในเกณฑ์มาตรฐานสมาคมโรคไตฯ (≤ 1:4 เตียงทั่วไป)';
    if (effectiveRns === 0 && totalPatients > 0) {
      message = 'แจ้งเตือน: ยังไม่ได้ระบุจำนวนพยาบาลวิชาชีพ (RN) สำหรับดูแลผู้ป่วยไตเทียม';
    } else if (isCriticalOverLimit) {
      message = `แจ้งเตือน: ผู้ป่วยวิกฤต ${criticalPatients} ราย เกินเกณฑ์ดูแล 1:1 ถึง 1:2 ต่อ RN (${effectiveRns} คน)`;
    } else if (isGeneralOverLimit) {
      message = `แจ้งเตือน: ภาระเตียงเกินเกณฑ์ 1:4 ต่อพยาบาลวิชาชีพ (เหลือ RN สำหรับเตียงทั่วไป ${round2(remainingRnForGeneral)} คน ต่อผู้ป่วย ${generalPatients} ราย)`;
    }

    hemodialysisRatio = {
      applicable: true,
      generalPatients,
      criticalPatients,
      generalRatioPerRn,
      isGeneralOverLimit,
      isCriticalOverLimit,
      message,
    };
  }

  return {
    totalPatients,
    directHours,
    indirectHours,
    supportHours,
    requiredHours,
    staffCount,
    actualHours,
    productivityPercent,
    status,
    breakdown: {
      cat1Hours,
      cat2Hours,
      cat3Hours,
      cat4Hours,
      baseWorkingHours,
      otHours,
    },
    hemodialysisRatio,
  };
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `rec_${Date.now()}`;
}

export function buildSanitizedWorkloadPayload(params: {
  recordId: string;
  ownerUid: string;
  staffName: string;
  staffPosition: StaffPosition;
  form: CalculatorFormState;
  indirectEntries: ActivityEntryInput[];
  supportEntries: ActivityEntryInput[];
}): Omit<WorkloadRecord, 'createdAt' | 'updatedAt'> {
  const {
    recordId,
    ownerUid,
    staffName,
    staffPosition,
    form,
    indirectEntries,
    supportEntries,
  } = params;
  const computed = calculateProductivity(form, indirectEntries, supportEntries);
  const spec = UNIT_STANDARDS[form.unit];
  const hasCat3 = spec.categories.some((c) => c.key === 'cat3');
  const hasCat4 = spec.categories.some((c) => c.key === 'cat4');

  const safeDate = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(form.workDate)
    ? form.workDate
    : new Date().toISOString().slice(0, 10);

  const safeName = staffName.trim().slice(0, 100) || 'บุคลากรพยาบาล';
  const safeNotes = (form.notes || '').trim().slice(0, 500);

  let rnCount = Math.max(0, Math.min(200, Math.floor(form.rnCount || 0)));
  let naCount = Math.max(0, Math.min(200, Math.floor(form.naCount || 0)));
  if (form.recordScope === 'individual' && rnCount + naCount === 0) {
    if (staffPosition === 'RN' || staffPosition === 'หัวหน้าหอผู้ป่วย') {
      rnCount = 1;
    } else {
      naCount = 1;
    }
  }

  return {
    recordId: sanitizeId(recordId),
    ownerUid: sanitizeId(ownerUid),
    staffName: safeName,
    staffPosition,
    recordScope: form.recordScope,
    unit: form.unit,
    workDate: safeDate,
    shift: form.shift,
    shiftHours: Math.max(1, Math.min(24, round2(Number(form.shiftHours) || 8))),
    staffCount: computed.staffCount,
    rnCount,
    naCount,
    otHours: Math.max(0, Math.min(200, round2(Number(form.otHours) || 0))),
    patientsCat1: Math.max(0, Math.min(500, Math.floor(form.patientsCat1 || 0))),
    stdHoursCat1: Math.max(0, Math.min(24, round2(Number(form.stdHoursCat1) || 0))),
    patientsCat2: Math.max(0, Math.min(500, Math.floor(form.patientsCat2 || 0))),
    stdHoursCat2: Math.max(0, Math.min(24, round2(Number(form.stdHoursCat2) || 0))),
    patientsCat3: hasCat3
      ? Math.max(0, Math.min(500, Math.floor(form.patientsCat3 || 0)))
      : 0,
    stdHoursCat3: hasCat3
      ? Math.max(0, Math.min(24, round2(Number(form.stdHoursCat3) || 0)))
      : 0,
    patientsCat4: hasCat4
      ? Math.max(0, Math.min(500, Math.floor(form.patientsCat4 || 0)))
      : 0,
    stdHoursCat4: hasCat4
      ? Math.max(0, Math.min(24, round2(Number(form.stdHoursCat4) || 0)))
      : 0,
    totalPatients: computed.totalPatients,
    directHours: Math.max(0, Math.min(10000, computed.directHours)),
    indirectHours: Math.max(0, Math.min(1000, computed.indirectHours)),
    supportHours: Math.max(0, Math.min(1000, computed.supportHours)),
    indirectSummary: formatActivitySummary(indirectEntries, 1000),
    supportSummary: formatActivitySummary(supportEntries, 1000),
    requiredHours: Math.max(0, Math.min(12000, computed.requiredHours)),
    actualHours: computed.actualHours,
    productivityPercent: computed.productivityPercent,
    status: computed.status,
    thresholdMode: form.thresholdMode,
    notes: safeNotes,
  };
}
