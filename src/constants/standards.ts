import type {
  CalculatorFormState,
  ClinicalUnit,
  ProductivityStatus,
  ShiftType,
  StaffPosition,
  ThresholdMode,
  UnitStandardSpec,
} from '../types/nursing';

export const BOOTSTRAP_ADMIN_EMAIL = 'nbymba0918@gmail.com';
export const ADMIN_USERNAME = 'admin';
export const ADMIN_AUTH_EMAIL = 'admin@ckdssk.sangkhlaburi.local';

export const STAFF_POSITION_OPTIONS: ReadonlyArray<{
  value: StaffPosition;
  label: string;
  shortLabel: string;
}> = [
  { value: 'RN', label: 'พยาบาลวิชาชีพ (RN)', shortLabel: 'RN' },
  { value: 'PN', label: 'ผู้ช่วยพยาบาล (PN)', shortLabel: 'PN' },
  { value: 'NA', label: 'ผู้ช่วยเหลือคนไข้ (NA)', shortLabel: 'NA' },
  { value: 'หัวหน้าหอผู้ป่วย', label: 'หัวหน้าหอผู้ป่วย', shortLabel: 'หัวหน้าหอผู้ป่วย' },
  { value: 'นักจิตวิทยา', label: 'นักจิตวิทยา', shortLabel: 'นักจิตวิทยา' },
  { value: 'นักวิชาการสาธารณสุข', label: 'นักวิชาการสาธารณสุข', shortLabel: 'นักวิชาการสาธารณสุข' },
  { value: 'เจ้าพนักงานสาธารณสุข', label: 'เจ้าพนักงานสาธารณสุข', shortLabel: 'เจ้าพนักงานสาธารณสุข' },
];

export const UNIT_STANDARDS: Record<ClinicalUnit, UnitStandardSpec> = {
  hemodialysis: {
    id: 'hemodialysis',
    nameTh: 'หน่วยไตเทียม (Hemodialysis Unit)',
    shortNameTh: 'หน่วยไตเทียม',
    serviceTypeLabel: 'ผู้ป่วยนอกเฉพาะทาง · Special OPD / Ambulatory Care',
    metricCode: 'NHPPV',
    metricDescription: 'คิดภาระงานต่อครั้งที่มารับบริการ (ชม./ครั้ง)',
    notes:
      'แม้การฟอกเลือด 1 รอบจะใช้เวลาตั้งเครื่อง 4 ชั่วโมง แต่พยาบาล 1 คนดูแลผู้ป่วยทั่วไปได้ 2–4 เตียงพร้อมกัน ค่ามาตรฐานเวลาการพยาบาลตรง (Direct + Indirect Care) เฉลี่ยอยู่ที่ 1.50–2.50 ชม./รอบ ยกเว้นเคสวิกฤต 1:1 ที่คิดเต็ม 4.00–5.00 ชม. ตามมาตรฐานสมาคมโรคไตแห่งประเทศไทยและสภาการพยาบาล กำหนดให้พยาบาลไตเทียม 1 คน ดูแลผู้ป่วยทั่วไปไม่เกิน 4 เตียง/รอบ (หรือ 1:1 ถึง 1:2 สำหรับผู้ป่วยวิกฤต)',
    categories: [
      {
        key: 'cat1',
        title: '1. ผู้ป่วยฟอกเลือดปกติ (Stable Chronic HD)',
        subtitle: 'ระดับความซับซ้อนทั่วไป',
        criteria:
          'สัญญาณชีพคงที่ ไม่มีภาวะแทรกซ้อนระหว่างฟอก ใช้เส้นเลือด AVF หรือ AVG ตามรอบปกติ',
        minHours: 1.5,
        maxHours: 2.0,
        defaultHours: 1.75,
        unitLabel: 'ชม./ครั้ง',
      },
      {
        key: 'cat2',
        title: '2. ผู้ป่วยฟอกเลือดที่มีความเสี่ยงปานกลาง',
        subtitle: 'ระดับความเสี่ยงปานกลาง',
        criteria:
          'ผู้ป่วยเริ่มฟอกเลือดใหม่ (First HD), ใช้สายสวนหลอดเลือดดำส่วนกลาง (DLC หรือ Perm Cath) ที่ต้องทำแผลและดูแลป้องกันการติดเชื้อเข้มข้น หรือผู้ป่วยสูงอายุ/มีโรคร่วมหลายระบบ',
        minHours: 2.5,
        maxHours: 3.0,
        defaultHours: 2.75,
        unitLabel: 'ชม./ครั้ง',
      },
      {
        key: 'cat3',
        title: '3. ผู้ป่วยฟอกเลือดวิกฤต / มีภาวะแทรกซ้อน (Acute / Critical HD)',
        subtitle: 'ดูแลใกล้ชิด 1:1 หรือ 1:2',
        criteria:
          'ผู้ป่วยในหอผู้ป่วยวิกฤต (ICU), สัญญาณชีพไม่คงที่, ภาวะน้ำเกินรุนแรง, เกิดภาวะความดันตกขณะฟอก (Intradialytic Hypotension) หรือต้องให้เลือด/ยาขณะฟอก',
        minHours: 4.0,
        maxHours: 5.0,
        defaultHours: 4.5,
        unitLabel: 'ชม./ครั้ง',
      },
    ],
  },
  psych_ipd: {
    id: 'psych_ipd',
    nameTh: 'หอผู้ป่วยในจิตเวช (Psychiatric IPD)',
    shortNameTh: 'จิตเวช IPD',
    serviceTypeLabel: 'ผู้ป่วยในจิตเวช · Inpatient Psychiatric Care',
    metricCode: 'NHPPD',
    metricDescription: 'คิดเป็นชั่วโมงการพยาบาลต่อวันนอน (ชม./ราย/วัน)',
    notes:
      'จำแนกประเภทผู้ป่วยจิตเวชตามเกณฑ์ความรุนแรงทางคลินิกและพฤติกรรม 4 ประเภท เพื่อคำนวณชั่วโมงการพยาบาลที่ต้องการต่อวันนอน (NHPPD)',
    categories: [
      {
        key: 'cat1',
        title: 'ประเภทที่ 1 (ผู้ป่วยฟื้นฟู / ดูแลตนเองได้)',
        subtitle: 'ความรุนแรงระดับ 1',
        criteria:
          'อาการทางจิตสงบ ไม่มีพฤติกรรมก้าวร้าวหรือทำร้ายตนเอง ทำกิจวัตรประจำวันได้เอง รอจำหน่ายหรืออยู่ในโปรแกรมฟื้นฟูสมรรถภาพ',
        minHours: 1.5,
        maxHours: 2.0,
        defaultHours: 2.0,
        unitLabel: 'ชม./ราย/วัน',
      },
      {
        key: 'cat2',
        title: 'ประเภทที่ 2 (ผู้ป่วยอาการปานกลาง)',
        subtitle: 'ความรุนแรงระดับ 2',
        criteria:
          'ยังมีอาการหลงผิดหรือประสาทหลอนเล็กน้อย อารมณ์แปรปรวนบ้าง ต้องกระตุ้นการทำกิจวัตรประจำวันและเฝ้าระวังการรับประทานยา',
        minHours: 2.5,
        maxHours: 3.5,
        defaultHours: 3.0,
        unitLabel: 'ชม./ราย/วัน',
      },
      {
        key: 'cat3',
        title: 'ประเภทที่ 3 (ผู้ป่วยอาการรุนแรง / เฝ้าระวังใกล้ชิด)',
        subtitle: 'ความรุนแรงระดับ 3',
        criteria:
          'มีพฤติกรรมก้าวร้าว วุ่นวาย เสี่ยงต่อการทำร้ายตนเอง/ผู้อื่น หรือเสี่ยงต่อการหลบหนี ต้องเฝ้าระวังอาการข้างเคียงจากยาจิตเวชขนาดสูง หรือผู้ป่วยหลังทำ ECT',
        minHours: 4.5,
        maxHours: 5.5,
        defaultHours: 5.0,
        unitLabel: 'ชม./ราย/วัน',
      },
      {
        key: 'cat4',
        title: 'ประเภทที่ 4 (ผู้ป่วยจิตเวชฉุกเฉิน / วิกฤต)',
        subtitle: 'ความรุนแรงระดับ 4 (สูงสุด 12.0 ชม.)',
        criteria:
          'อยู่ในภาวะคลุ้มคลั่งรุนแรง ต้องผูกยึด (Restraint) หรือแยกเดี่ยว (Seclusion) พยายามฆ่าตัวตายเฉียบพลัน หรือมีภาวะถอนพิษสารเสพติดรุนแรง (เช่น Delirium Tremens) ร่วมกับโรคทางกายวิกฤต',
        minHours: 7.5,
        maxHours: 10.0,
        absoluteMaxHours: 12.0,
        defaultHours: 8.0,
        unitLabel: 'ชม./ราย/วัน',
      },
    ],
  },
  psych_opd: {
    id: 'psych_opd',
    nameTh: 'แผนกผู้ป่วยนอกจิตเวช (Psychiatric OPD)',
    shortNameTh: 'จิตเวช OPD',
    serviceTypeLabel: 'ผู้ป่วยนอกจิตเวช · Outpatient Psychiatric Care',
    metricCode: 'NHPPV',
    metricDescription: 'คิดต่อครั้งที่มารับบริการ (รวมคัดกรอง ปรึกษา และสุขภาพจิตศึกษา)',
    notes:
      'รวมเวลาการคัดกรองความเสี่ยงทางจิต การให้การปรึกษา (Counseling) และสุขภาพจิตศึกษาต่อครั้งที่มารับบริการ',
    categories: [
      {
        key: 'cat1',
        title: '1. ผู้ป่วยเก่าอาการคงที่ (Follow-up Stable)',
        subtitle: '30–45 นาที/ครั้ง',
        criteria:
          'ติดตามอาการต่อเนื่อง อาการทางจิตคงที่ คัดกรองความเสี่ยงเบื้องต้น ประเมินความร่วมมือในการรับประทานยา และสุขภาพจิตศึกษา',
        minHours: 0.5,
        maxHours: 0.75,
        defaultHours: 0.5,
        unitLabel: 'ชม./ครั้ง',
      },
      {
        key: 'cat2',
        title: '2. ผู้ป่วยใหม่ / ภาวะวิกฤตสุขภาพจิต / ปรึกษารายบุคคลเข้มข้น',
        subtitle: '60–90 นาที/ครั้ง',
        criteria:
          'ผู้ป่วยใหม่ ผู้ป่วยที่มีภาวะวิกฤตสุขภาพจิต มีความเสี่ยงฆ่าตัวตาย หรือต้องให้การปรึกษารายบุคคลเข้มข้น (Intensive Counseling)',
        minHours: 1.0,
        maxHours: 1.5,
        defaultHours: 1.25,
        unitLabel: 'ชม./ครั้ง',
      },
    ],
  },
};

export const SHIFT_LABELS: Record<ShiftType, string> = {
  morning: 'เวรเช้า (08:00–16:00)',
  afternoon: 'เวรบ่าย (16:00–24:00)',
  night: 'เวรดึก (24:00–08:00)',
  full_day: 'เต็มวัน (รวม 3 เวร)',
};

export const SHIFT_SHORT_LABELS: Record<ShiftType, string> = {
  morning: 'เช้า',
  afternoon: 'บ่าย',
  night: 'ดึก',
  full_day: 'เต็มวัน (3 เวร)',
};

export const THRESHOLD_BANDS: Record<
  ThresholdMode,
  { label: string; minOptimal: number; maxOptimal: number }
> = {
  standard_110: {
    label: 'เกณฑ์มาตรฐาน (85% – 110%)',
    minOptimal: 85,
    maxOptimal: 110,
  },
  strict_105: {
    label: 'เกณฑ์เข้มงวด (85% – 105%)',
    minOptimal: 85,
    maxOptimal: 105,
  },
  extended_115: {
    label: 'เกณฑ์ยืดหยุ่น (85% – 115%)',
    minOptimal: 85,
    maxOptimal: 115,
  },
};

export const STATUS_META: Record<
  ProductivityStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    textColor: string;
    surfaceBg: string;
    borderColor: string;
  }
> = {
  under: {
    label: 'อัตรากำลังเกินภาระงาน (Under-productivity / Overstaffing)',
    shortLabel: 'ต่ำกว่าเกณฑ์ (< 85%)',
    description: 'บุคลากรมีเวลาว่างเหลือเกินความจำเป็น ควรพิจารณาเกลี่ยอัตรากำลังหรือมอบหมายงานพัฒนาคุณภาพเพิ่ม',
    textColor: 'text-sky-800 eyecare:text-sky-900 dark:text-sky-300',
    surfaceBg: 'bg-sky-50 eyecare:bg-sky-100/70 dark:bg-sky-950/40',
    borderColor: 'border-sky-200 eyecare:border-sky-300/70 dark:border-sky-800/70',
  },
  optimal: {
    label: 'ระดับเหมาะสม (Optimal Productivity)',
    shortLabel: 'เหมาะสม',
    description: 'บุคลากรทำงานได้สมดุลกับภาระงานและปลอดภัยตามมาตรฐานสภาการพยาบาลและกองการพยาบาล',
    textColor: 'text-emerald-800 eyecare:text-emerald-900 dark:text-emerald-300',
    surfaceBg: 'bg-emerald-50 eyecare:bg-emerald-100/65 dark:bg-emerald-950/40',
    borderColor: 'border-emerald-200 eyecare:border-emerald-300/70 dark:border-emerald-800/70',
  },
  overload: {
    label: 'ภาระงานล้นเกินอัตรากำลัง (Overload / Understaffing)',
    shortLabel: 'ภาระงานล้นเกิน',
    description: 'เสี่ยงต่อความคลาดเคลื่อนทางการพยาบาลและความเหนื่อยล้า ควรเสริมอัตรากำลังหรือจัด OT เพิ่มเติม',
    textColor: 'text-rose-800 eyecare:text-rose-900 dark:text-rose-300',
    surfaceBg: 'bg-rose-50 eyecare:bg-rose-100/70 dark:bg-rose-950/40',
    borderColor: 'border-rose-200 eyecare:border-rose-300/70 dark:border-rose-800/70',
  },
};

export function getDefaultFormState(
  unit: ClinicalUnit,
  workDate: string,
): CalculatorFormState {
  const spec = UNIT_STANDARDS[unit];
  const cat1 = spec.categories.find((c) => c.key === 'cat1');
  const cat2 = spec.categories.find((c) => c.key === 'cat2');
  const cat3 = spec.categories.find((c) => c.key === 'cat3');
  const cat4 = spec.categories.find((c) => c.key === 'cat4');

  return {
    recordScope: 'individual',
    unit,
    workDate,
    shift: 'morning',
    shiftHours: 8,
    rnCount: 1,
    naCount: 0,
    otHours: 0,
    patientsCat1: 0,
    stdHoursCat1: cat1?.defaultHours ?? 0,
    patientsCat2: 0,
    stdHoursCat2: cat2?.defaultHours ?? 0,
    patientsCat3: 0,
    stdHoursCat3: cat3?.defaultHours ?? 0,
    patientsCat4: 0,
    stdHoursCat4: cat4?.defaultHours ?? 0,
    thresholdMode: 'standard_110',
    notes: '',
  };
}
