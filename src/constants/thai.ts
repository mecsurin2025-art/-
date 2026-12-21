import type {
  CalibrationMode,
  CalibrationStatus,
  EquipmentCategory,
  EquipmentStatus,
  RepairStatus,
  RepairType,
  RepairUrgency,
  ReturnCondition,
  RiskLevel,
} from '../types/medical';

export const HOSPITAL_NAME = 'โรงพยาบาลสุรินทร์';
export const CENTER_NAME = 'ศูนย์เครื่องมือแพทย์';
export const ADMIN_EMAIL = 'mecsurin2025@gmail.com';

// Synced verbatim with firebase-blueprint.json
export const SCHEMA_LIMITS = {
  ASSET_CODE_REGEX: /^[A-Za-z0-9\-_/]+$/,
  DOC_ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ASSET_CODE_MIN: 3,
  ASSET_CODE_MAX: 40,
  SERIAL_MAX: 80,
  NAME_MIN: 2,
  NAME_MAX: 160,
  BRAND_MAX: 80,
  MODEL_MAX: 80,
  DEPARTMENT_MAX: 120,
  NOTES_MAX: 600,
  SYMPTOM_MIN: 3,
  SYMPTOM_MAX: 500,
  PRICE_MAX: 50000000,
  COST_MAX: 10000000,
  INTERVAL_MIN: 1,
  INTERVAL_MAX: 60,
} as const;

export const SURIN_DEPARTMENTS = [
  'ศูนย์เครื่องมือแพทย์ (เครื่องมือส่วนกลาง)',
  'หอผู้ป่วยหนักอายุรกรรม (ICU ผู้ใหญ่)',
  'หอผู้ป่วยหนักโรคหัวใจ (CCU)',
  'หอผู้ป่วยวิกฤตทารกแรกเกิด (NICU)',
  'แผนกอุบัติเหตุและฉุกเฉิน (ER)',
  'ห้องผ่าตัด (OR)',
  'ห้องคลอด (LR)',
  'หอผู้ป่วยในชาย 1',
  'หอผู้ป่วยในหญิง 2',
  'หอผู้ป่วยศัลยกรรมกระดูก',
  'หน่วยไตเทียม',
  'กลุ่มงานรังสีวิทยา',
  'กลุ่มงานเทคนิคการแพทย์',
  'แผนกผู้ป่วยนอก (OPD)',
] as const;

export const REFERENCE_ANALYZERS = [
  'Fluke ESA615 (เครื่องวิเคราะห์ความปลอดภัยทางไฟฟ้า)',
  'Fluke ProSim 8 (เครื่องจำลองสัญญาณชีพผู้ป่วย)',
  'Fluke VT650 (เครื่องทดสอบเครื่องช่วยหายใจ)',
  'Fluke IDA-5 (เครื่องทดสอบเครื่องควบคุมการให้สารน้ำ)',
  'Fluke Impulse 7000DP (เครื่องทดสอบเครื่องกระตุกหัวใจ)',
  'Gossen Metrawatt Seculife ST PRO',
] as const;

export const EXTERNAL_AGENCIES = [
  'ศูนย์วิทยาศาสตร์การแพทย์ที่ 9 นครราชสีมา',
  'กรมวิทยาศาสตร์การแพทย์ กระทรวงสาธารณสุข',
  'สถาบันมาตรวิทยาแห่งชาติ (มว.)',
  'บริษัท เมดิคอล คาลิเบรชั่น ไทย จำกัด (ISO/IEC 17025)',
  'บริษัท ฟิลิปส์ (ประเทศไทย) จำกัด',
  'บริษัท ดราเกอร์ เมดิคัล (ประเทศไทย) จำกัด',
] as const;

export const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  life_support: 'ช่วยชีวิต (Life Support)',
  monitoring: 'ติดตามสัญญาณชีพ',
  therapy: 'บำบัดและรักษา',
  diagnostic: 'ตรวจวินิจฉัย',
  laboratory: 'ห้องปฏิบัติการ',
  general: 'เครื่องมือแพทย์ทั่วไป',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  high: 'ความเสี่ยงสูง',
  medium: 'ความเสี่ยงปานกลาง',
  low: 'ความเสี่ยงต่ำ',
};

export const EQUIPMENT_STATUS_META: Record<
  EquipmentStatus,
  { label: string; colorClass: string; dotColor: string }
> = {
  ready: {
    label: 'พร้อมใช้งาน',
    colorClass: 'text-[#15803D]',
    dotColor: '#15803D',
  },
  borrowed: {
    label: 'กำลังถูกยืม',
    colorClass: 'text-[#0369A1]',
    dotColor: '#0369A1',
  },
  repair: {
    label: 'ส่งซ่อม/ชำรุด',
    colorClass: 'text-[#B91C1C]',
    dotColor: '#B91C1C',
  },
  calibration: {
    label: 'อยู่ระหว่างสอบเทียบ',
    colorClass: 'text-[#B45309]',
    dotColor: '#B45309',
  },
  retired: {
    label: 'แทงจำหน่าย',
    colorClass: 'text-[#64748B]',
    dotColor: '#64748B',
  },
};

export const CALIBRATION_MODE_LABELS: Record<CalibrationMode, string> = {
  inhouse: 'สอบเทียบภายใน / PM',
  external: 'ส่งสอบเทียบภายนอก',
};

export const CALIBRATION_STATUS_META: Record<
  CalibrationStatus,
  { label: string; colorClass: string }
> = {
  planned: { label: 'วางแผนแล้ว', colorClass: 'text-[#475569]' },
  in_progress: { label: 'กำลังดำเนินการ', colorClass: 'text-[#0369A1]' },
  awaiting_cert: { label: 'รอใบรับรอง', colorClass: 'text-[#B45309]' },
  passed: { label: 'ผ่านเกณฑ์', colorClass: 'text-[#15803D]' },
  failed: { label: 'ไม่ผ่านเกณฑ์', colorClass: 'text-[#B91C1C]' },
};

export const REPAIR_URGENCY_META: Record<
  RepairUrgency,
  { label: string; colorClass: string }
> = {
  critical: { label: 'ฉุกเฉินมาก', colorClass: 'text-[#B91C1C] font-semibold' },
  urgent: { label: 'เร่งด่วน', colorClass: 'text-[#B45309] font-medium' },
  normal: { label: 'ปกติ', colorClass: 'text-[#475569]' },
};

export const REPAIR_TYPE_LABELS: Record<RepairType, string> = {
  inhouse: 'ซ่อมเองภายในศูนย์ฯ',
  vendor: 'ส่งซ่อมบริษัทภายนอก',
};

export const REPAIR_STATUS_META: Record<
  RepairStatus,
  { label: string; colorClass: string }
> = {
  open: { label: 'รับแจ้งใหม่', colorClass: 'text-[#B91C1C]' },
  diagnosing: { label: 'กำลังตรวจเช็ก/ซ่อม', colorClass: 'text-[#0369A1]' },
  waiting_parts: { label: 'รออะไหล่', colorClass: 'text-[#B45309]' },
  ready_handover: { label: 'ซ่อมเสร็จรอส่งมอบ', colorClass: 'text-[#0B6E6E]' },
  closed: { label: 'ปิดงานแล้ว', colorClass: 'text-[#15803D]' },
};

export const RETURN_CONDITION_LABELS: Record<ReturnCondition, string> = {
  none: '-',
  normal: 'สภาพปกติ พร้อมใช้งาน',
  damaged: 'ชำรุด (ส่งแจ้งซ่อมต่อ)',
};

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;
