export type EquipmentCategory =
  | 'life_support'
  | 'monitoring'
  | 'therapy'
  | 'diagnostic'
  | 'laboratory'
  | 'general';

export type RiskLevel = 'high' | 'medium' | 'low';

export type EquipmentStatus =
  | 'ready'
  | 'borrowed'
  | 'repair'
  | 'calibration'
  | 'retired';

export type CalibrationMode = 'inhouse' | 'external';

export type CalibrationStatus =
  | 'planned'
  | 'in_progress'
  | 'awaiting_cert'
  | 'passed'
  | 'failed';

export type ReturnCondition = 'none' | 'normal' | 'damaged';

export type BorrowStatus = 'active' | 'returned';

export type RepairUrgency = 'critical' | 'urgent' | 'normal';

export type RepairType = 'inhouse' | 'vendor';

export type RepairStatus =
  | 'open'
  | 'diagnosing'
  | 'waiting_parts'
  | 'ready_handover'
  | 'closed';

export type UserRole = 'staff' | 'technician' | 'admin';

export interface Equipment {
  id: string;
  assetCode: string;
  serialNumber: string;
  name: string;
  brand: string;
  model: string;
  category: EquipmentCategory;
  riskLevel: RiskLevel;
  department: string;
  status: EquipmentStatus;
  isPoolDevice: boolean;
  purchaseDate?: string;
  purchasePrice: number;
  warrantyUntil?: string;
  calibrationIntervalMonths: number;
  lastCalibrationDate?: string;
  nextCalibrationDate: string;
  notes?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalibrationRecord {
  id: string;
  equipmentId: string;
  assetCode: string;
  equipmentName: string;
  department: string;
  mode: CalibrationMode;
  status: CalibrationStatus;
  performedDate: string;
  nextDueDate: string;
  technicianName: string;
  referenceDevice?: string;
  electricalSafetyPass: boolean;
  standardValue?: number;
  measuredValue?: number;
  unit?: string;
  tolerancePercent?: number;
  errorPercent?: number;
  agencyName?: string;
  certificateNo?: string;
  poNumber?: string;
  cost: number;
  notes?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BorrowRecord {
  id: string;
  equipmentId: string;
  assetCode: string;
  equipmentName: string;
  department: string;
  borrowerName: string;
  borrowerPhone?: string;
  purpose?: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  returnCondition: ReturnCondition;
  status: BorrowStatus;
  notes?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RepairTicket {
  id: string;
  equipmentId: string;
  assetCode: string;
  equipmentName: string;
  department: string;
  reporterName: string;
  reporterPhone?: string;
  symptom: string;
  urgency: RepairUrgency;
  repairType: RepairType;
  status: RepairStatus;
  assignedTo?: string;
  diagnosis?: string;
  partsReplaced?: string;
  cost: number;
  reportedDate: string;
  completedDate?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  department: string;
  position?: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActiveTab =
  | 'dashboard'
  | 'equipment'
  | 'calibration'
  | 'borrow'
  | 'repair'
  | 'scanner'
  | 'settings';
