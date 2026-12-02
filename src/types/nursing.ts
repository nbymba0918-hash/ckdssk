export type ClinicalUnit = 'hemodialysis' | 'psych_ipd' | 'psych_opd';

export type ShiftType = 'morning' | 'afternoon' | 'night' | 'full_day';

export type RecordScope = 'individual' | 'unit_shift';

export type StaffPosition =
  | 'RN'
  | 'PN'
  | 'NA'
  | 'หัวหน้าหอผู้ป่วย'
  | 'นักจิตวิทยา'
  | 'นักวิชาการสาธารณสุข'
  | 'เจ้าพนักงานสาธารณสุข';

export type UserRole = 'admin' | 'supervisor' | 'user';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type ThresholdMode = 'standard_110' | 'strict_105' | 'extended_115';

export type ProductivityStatus = 'under' | 'optimal' | 'overload';

export type ThemeMode = 'light' | 'eyecare' | 'dark';

export type ActivityType = 'indirect' | 'support';

export type SupportFrequency = 'per_shift' | 'daily' | 'weekly' | 'monthly';

export interface ActivityTemplateItem {
  templateId: string;
  ownerUid?: string;
  activityType: ActivityType;
  title: string;
  description: string;
  category: string;
  stdMinutes: number;
  unitLabel: string;
  frequency: SupportFrequency;
  defaultQty: number;
  sortOrder: number;
  isPersisted?: boolean;
}

export interface ActivityEntryInput {
  item: ActivityTemplateItem;
  qty: number;
}

export interface StandardCategoryConfig {
  key: 'cat1' | 'cat2' | 'cat3' | 'cat4';
  title: string;
  subtitle: string;
  criteria: string;
  minHours: number;
  maxHours: number;
  absoluteMaxHours?: number;
  defaultHours: number;
  unitLabel: string;
}

export interface UnitStandardSpec {
  id: ClinicalUnit;
  nameTh: string;
  shortNameTh: string;
  serviceTypeLabel: string;
  metricCode: 'NHPPV' | 'NHPPD';
  metricDescription: string;
  categories: StandardCategoryConfig[];
  notes?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  position: StaffPosition;
  department: ClinicalUnit | 'all';
  role: UserRole;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkloadRecord {
  recordId: string;
  ownerUid: string;
  staffName: string;
  staffPosition: StaffPosition;
  recordScope: RecordScope;
  unit: ClinicalUnit;
  workDate: string; // YYYY-MM-DD
  shift: ShiftType;
  shiftHours: number;
  staffCount: number;
  rnCount: number;
  naCount: number;
  otHours: number;
  patientsCat1: number;
  stdHoursCat1: number;
  patientsCat2: number;
  stdHoursCat2: number;
  patientsCat3: number;
  stdHoursCat3: number;
  patientsCat4: number;
  stdHoursCat4: number;
  totalPatients: number;
  directHours?: number;
  indirectHours?: number;
  supportHours?: number;
  indirectSummary?: string;
  supportSummary?: string;
  requiredHours: number;
  actualHours: number;
  productivityPercent: number;
  status: ProductivityStatus;
  thresholdMode: ThresholdMode;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CalculatorFormState {
  recordScope: RecordScope;
  unit: ClinicalUnit;
  workDate: string;
  shift: ShiftType;
  shiftHours: number;
  rnCount: number;
  naCount: number;
  otHours: number;
  patientsCat1: number;
  stdHoursCat1: number;
  patientsCat2: number;
  stdHoursCat2: number;
  patientsCat3: number;
  stdHoursCat3: number;
  patientsCat4: number;
  stdHoursCat4: number;
  thresholdMode: ThresholdMode;
  notes: string;
}
