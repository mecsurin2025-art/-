import { SCHEMA_LIMITS, THAI_MONTHS_FULL, THAI_MONTHS_SHORT } from '../constants/thai';
import type {
  BorrowRecord,
  CalibrationMode,
  Equipment,
  CalibrationRecord,
  RepairTicket,
  RepairUrgency,
} from '../types/medical';

export type CalibrationDueState = 'overdue' | 'due_soon' | 'scheduled' | 'unknown';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const parts = iso.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatThaiDate(iso?: string, fullMonth = false): string {
  if (!iso) return '-';
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  const d = parsed.getUTCDate();
  const m = parsed.getUTCMonth();
  const beYear = parsed.getUTCFullYear() + 543;
  const monthLabel = fullMonth ? THAI_MONTHS_FULL[m] : THAI_MONTHS_SHORT[m];
  return `${d} ${monthLabel} ${beYear}`;
}

export function formatThaiCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return '0 บาท';
  return `${new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)} บาท`;
}

export function daysUntil(targetIso?: string, todayIso: string = getTodayIso()): number | null {
  if (!targetIso) return null;
  const target = parseIsoDate(targetIso);
  const today = parseIsoDate(todayIso);
  if (!target || !today) return null;
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function addMonthsIso(iso: string, months: number): string {
  const base = parseIsoDate(iso) ?? parseIsoDate(getTodayIso())!;
  const safeMonths = Math.max(1, Math.min(60, Math.round(months || 12)));
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const day = base.getUTCDate();

  const targetMonthTotal = month + safeMonths;
  const targetYear = year + Math.floor(targetMonthTotal / 12);
  const targetMonth = ((targetMonthTotal % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function getCalibrationDueState(
  nextDueDate?: string,
  todayIso: string = getTodayIso(),
  thresholdDays = 30
): CalibrationDueState {
  const diff = daysUntil(nextDueDate, todayIso);
  if (diff === null) return 'unknown';
  if (diff < 0) return 'overdue';
  if (diff <= thresholdDays) return 'due_soon';
  return 'scheduled';
}

export function evaluateCalibrationMeasurement(
  standardValue: number,
  measuredValue: number,
  tolerancePercent: number,
  electricalSafetyPass: boolean
): { errorPercent: number; recommendedStatus: 'passed' | 'failed' } {
  if (!Number.isFinite(standardValue) || !Number.isFinite(measuredValue)) {
    return { errorPercent: 0, recommendedStatus: electricalSafetyPass ? 'passed' : 'failed' };
  }
  const denom = Math.abs(standardValue);
  const rawError = denom === 0 ? Math.abs(measuredValue) * 100 : (Math.abs(measuredValue - standardValue) / denom) * 100;
  const errorPercent = Math.round(rawError * 100) / 100;
  const withinTolerance = errorPercent <= Math.max(0, tolerancePercent);
  return {
    errorPercent,
    recommendedStatus: electricalSafetyPass && withinTolerance ? 'passed' : 'failed',
  };
}

export function isBorrowOverdue(borrow: Pick<BorrowRecord, 'status' | 'dueDate'>, todayIso: string = getTodayIso()): boolean {
  if (borrow.status === 'returned') return false;
  const diff = daysUntil(borrow.dueDate, todayIso);
  return diff !== null && diff < 0;
}

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 80);
  return cleaned || `doc-${Date.now()}`;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateEquipmentInput(input: {
  assetCode: string;
  serialNumber: string;
  name: string;
  brand: string;
  model: string;
  department: string;
  purchasePrice: number;
  calibrationIntervalMonths: number;
  nextCalibrationDate: string;
  notes?: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const assetCode = input.assetCode.trim();
  if (assetCode.length < SCHEMA_LIMITS.ASSET_CODE_MIN || assetCode.length > SCHEMA_LIMITS.ASSET_CODE_MAX) {
    errors.assetCode = `กรุณาระบุรหัสครุภัณฑ์ ${SCHEMA_LIMITS.ASSET_CODE_MIN}-${SCHEMA_LIMITS.ASSET_CODE_MAX} ตัวอักษร`;
  } else if (!SCHEMA_LIMITS.ASSET_CODE_REGEX.test(assetCode)) {
    errors.assetCode = 'รหัสครุภัณฑ์ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข - _ / เท่านั้น';
  }
  if (!input.serialNumber.trim() || input.serialNumber.trim().length > SCHEMA_LIMITS.SERIAL_MAX) {
    errors.serialNumber = 'กรุณาระบุหมายเลขเครื่อง (S/N)';
  }
  if (input.name.trim().length < SCHEMA_LIMITS.NAME_MIN || input.name.trim().length > SCHEMA_LIMITS.NAME_MAX) {
    errors.name = 'กรุณาระบุชื่อเครื่องมือแพทย์ (อย่างน้อย 2 ตัวอักษร)';
  }
  if (!input.brand.trim() || input.brand.trim().length > SCHEMA_LIMITS.BRAND_MAX) {
    errors.brand = 'กรุณาระบุยี่ห้อ';
  }
  if (!input.model.trim() || input.model.trim().length > SCHEMA_LIMITS.MODEL_MAX) {
    errors.model = 'กรุณาระบุรุ่น';
  }
  if (!input.department.trim() || input.department.trim().length > SCHEMA_LIMITS.DEPARTMENT_MAX) {
    errors.department = 'กรุณาเลือกหน่วยงาน/หอผู้ป่วย';
  }
  if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0 || input.purchasePrice > SCHEMA_LIMITS.PRICE_MAX) {
    errors.purchasePrice = 'กรุณาระบุราคาจัดซื้อที่ถูกต้อง';
  }
  if (
    !Number.isFinite(input.calibrationIntervalMonths) ||
    input.calibrationIntervalMonths < SCHEMA_LIMITS.INTERVAL_MIN ||
    input.calibrationIntervalMonths > SCHEMA_LIMITS.INTERVAL_MAX
  ) {
    errors.calibrationIntervalMonths = 'รอบสอบเทียบต้องอยู่ระหว่าง 1–60 เดือน';
  }
  if (!parseIsoDate(input.nextCalibrationDate)) {
    errors.nextCalibrationDate = 'กรุณาระบุวันครบกำหนดสอบเทียบถัดไป';
  }
  if (input.notes && input.notes.length > SCHEMA_LIMITS.NOTES_MAX) {
    errors.notes = `หมายเหตุยาวเกิน ${SCHEMA_LIMITS.NOTES_MAX} ตัวอักษร`;
  }
  return errors;
}

export function validateCalibrationInput(input: {
  equipmentId: string;
  mode: CalibrationMode;
  performedDate: string;
  nextDueDate: string;
  technicianName: string;
  agencyName?: string;
  certificateNo?: string;
  cost: number;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.equipmentId) errors.equipmentId = 'กรุณาเลือกเครื่องมือแพทย์';
  if (!parseIsoDate(input.performedDate)) errors.performedDate = 'กรุณาระบุวันที่ดำเนินการ';
  if (!parseIsoDate(input.nextDueDate)) errors.nextDueDate = 'กรุณาระบุวันครบกำหนดครั้งถัดไป';
  if (!input.technicianName.trim()) errors.technicianName = 'กรุณาระบุชื่อผู้ดำเนินการ/ผู้ประสานงาน';
  if (input.mode === 'external' && !input.agencyName?.trim()) {
    errors.agencyName = 'กรุณาระบุหน่วยงาน/บริษัทที่ส่งสอบเทียบภายนอก';
  }
  if (!Number.isFinite(input.cost) || input.cost < 0 || input.cost > SCHEMA_LIMITS.COST_MAX) {
    errors.cost = 'กรุณาระบุค่าใช้จ่ายที่ถูกต้อง';
  }
  return errors;
}

export function validateBorrowInput(input: {
  equipmentId: string;
  department: string;
  borrowerName: string;
  borrowDate: string;
  dueDate: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.equipmentId) errors.equipmentId = 'กรุณาเลือกเครื่องมือแพทย์ที่พร้อมยืม';
  if (!input.department.trim()) errors.department = 'กรุณาเลือกหน่วยงานผู้ยืม';
  if (input.borrowerName.trim().length < 2) errors.borrowerName = 'กรุณาระบุชื่อผู้เบิก/ผู้ยืม';
  if (!parseIsoDate(input.borrowDate)) errors.borrowDate = 'กรุณาระบุวันที่ยืม';
  if (!parseIsoDate(input.dueDate)) {
    errors.dueDate = 'กรุณาระบุกำหนดวันคืน';
  } else if (parseIsoDate(input.borrowDate) && input.dueDate < input.borrowDate) {
    errors.dueDate = 'กำหนดวันคืนต้องไม่ก่อนวันที่ยืม';
  }
  return errors;
}

export function validateRepairInput(input: {
  equipmentId: string;
  reporterName: string;
  symptom: string;
  urgency: RepairUrgency;
  reportedDate: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.equipmentId) errors.equipmentId = 'กรุณาเลือกเครื่องมือแพทย์ที่ชำรุด';
  if (input.reporterName.trim().length < 2) errors.reporterName = 'กรุณาระบุชื่อผู้แจ้งซ่อม';
  if (input.symptom.trim().length < SCHEMA_LIMITS.SYMPTOM_MIN) {
    errors.symptom = 'กรุณาอธิบายอาการชำรุดอย่างน้อย 3 ตัวอักษร';
  } else if (input.symptom.length > SCHEMA_LIMITS.SYMPTOM_MAX) {
    errors.symptom = `อาการชำรุดยาวเกิน ${SCHEMA_LIMITS.SYMPTOM_MAX} ตัวอักษร`;
  }
  if (!parseIsoDate(input.reportedDate)) errors.reportedDate = 'กรุณาระบุวันที่แจ้งซ่อม';
  return errors;
}

export interface DashboardMetrics {
  totalEquipment: number;
  readyCount: number;
  borrowedCount: number;
  repairCount: number;
  calibrationOverdueCount: number;
  calibrationDueSoonCount: number;
  activeBorrowsCount: number;
  overdueBorrowsCount: number;
  openRepairsCount: number;
  inhouseCalCount: number;
  externalCalCount: number;
  totalAssetValue: number;
  urgentEquipment: Array<{ equipment: Equipment; state: CalibrationDueState; days: number }>;
  departmentBreakdown: Array<{
    department: string;
    ready: number;
    borrowed: number;
    issues: number;
    total: number;
  }>;
}

export function computeDashboardMetrics(
  equipment: Equipment[],
  calibrations: CalibrationRecord[],
  borrows: BorrowRecord[],
  repairs: RepairTicket[],
  todayIso: string = getTodayIso()
): DashboardMetrics {
  const activeEquipment = equipment.filter((e) => e.status !== 'retired');
  let readyCount = 0;
  let borrowedCount = 0;
  let repairCount = 0;
  let calibrationOverdueCount = 0;
  let calibrationDueSoonCount = 0;
  let totalAssetValue = 0;

  const urgentEquipment: DashboardMetrics['urgentEquipment'] = [];
  const deptMap = new Map<string, { ready: number; borrowed: number; issues: number; total: number }>();

  for (const item of activeEquipment) {
    totalAssetValue += Number.isFinite(item.purchasePrice) ? item.purchasePrice : 0;
    if (item.status === 'ready') readyCount += 1;
    if (item.status === 'borrowed') borrowedCount += 1;
    if (item.status === 'repair') repairCount += 1;

    const state = getCalibrationDueState(item.nextCalibrationDate, todayIso, 30);
    const days = daysUntil(item.nextCalibrationDate, todayIso);
    if (state === 'overdue') {
      calibrationOverdueCount += 1;
      urgentEquipment.push({ equipment: item, state, days: days ?? 0 });
    } else if (state === 'due_soon') {
      calibrationDueSoonCount += 1;
      urgentEquipment.push({ equipment: item, state, days: days ?? 0 });
    }

    const parenMatch = item.department.match(/\(([^)]+)\)/);
    const shortDept = item.department.includes('เครื่องมือส่วนกลาง')
      ? 'ศูนย์เครื่องมือแพทย์'
      : parenMatch
      ? parenMatch[1].trim()
      : item.department.trim();

    const bucket = deptMap.get(shortDept) ?? { ready: 0, borrowed: 0, issues: 0, total: 0 };
    bucket.total += 1;
    if (item.status === 'ready') {
      bucket.ready += 1;
    } else if (item.status === 'borrowed') {
      bucket.borrowed += 1;
    } else if (item.status === 'repair' || item.status === 'calibration' || state === 'overdue') {
      bucket.issues += 1;
    }
    deptMap.set(shortDept, bucket);
  }

  urgentEquipment.sort((a, b) => a.days - b.days);

  const activeBorrows = borrows.filter((b) => b.status === 'active');
  const overdueBorrowsCount = activeBorrows.filter((b) => isBorrowOverdue(b, todayIso)).length;
  const openRepairsCount = repairs.filter((r) => r.status !== 'closed').length;
  const inhouseCalCount = calibrations.filter((c) => c.mode === 'inhouse').length;
  const externalCalCount = calibrations.filter((c) => c.mode === 'external').length;

  const departmentBreakdown = Array.from(deptMap.entries())
    .map(([department, counts]) => ({ department, ...counts }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  return {
    totalEquipment: activeEquipment.length,
    readyCount,
    borrowedCount,
    repairCount,
    calibrationOverdueCount,
    calibrationDueSoonCount,
    activeBorrowsCount: activeBorrows.length,
    overdueBorrowsCount,
    openRepairsCount,
    inhouseCalCount,
    externalCalCount,
    totalAssetValue,
    urgentEquipment,
    departmentBreakdown,
  };
}
