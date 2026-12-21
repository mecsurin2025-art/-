import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonthsIso,
  computeDashboardMetrics,
  daysUntil,
  evaluateCalibrationMeasurement,
  formatThaiDate,
  getCalibrationDueState,
  isBorrowOverdue,
  sanitizeDocId,
  validateBorrowInput,
  validateCalibrationInput,
  validateEquipmentInput,
  validateRepairInput,
} from './medicalLogic';
import type { BorrowRecord, CalibrationRecord, Equipment, RepairTicket } from '../types/medical';

test('formatThaiDate converts ISO date to Buddhist Era short and full Thai format', () => {
  assert.equal(formatThaiDate('2026-12-20'), '20 ธ.ค. 2569');
  assert.equal(formatThaiDate('2026-01-05', true), '5 มกราคม 2569');
  assert.equal(formatThaiDate(''), '-');
});

test('daysUntil computes exact calendar day difference without timezone drift', () => {
  assert.equal(daysUntil('2026-12-25', '2026-12-20'), 5);
  assert.equal(daysUntil('2026-12-15', '2026-12-20'), -5);
  assert.equal(daysUntil('2026-12-20', '2026-12-20'), 0);
});

test('addMonthsIso handles year rollover and end-of-month clamping', () => {
  assert.equal(addMonthsIso('2026-10-15', 6), '2027-04-15');
  assert.equal(addMonthsIso('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonthsIso('2026-06-30', 12), '2027-06-30');
});

test('getCalibrationDueState classifies overdue, due_soon, and scheduled properly', () => {
  assert.equal(getCalibrationDueState('2026-12-10', '2026-12-20', 30), 'overdue');
  assert.equal(getCalibrationDueState('2027-01-05', '2026-12-20', 30), 'due_soon');
  assert.equal(getCalibrationDueState('2027-06-01', '2026-12-20', 30), 'scheduled');
  assert.equal(getCalibrationDueState('', '2026-12-20', 30), 'unknown');
});

test('evaluateCalibrationMeasurement calculates % error and checks electrical safety', () => {
  const pass = evaluateCalibrationMeasurement(100, 101.2, 2, true);
  assert.equal(pass.errorPercent, 1.2);
  assert.equal(pass.recommendedStatus, 'passed');

  const failTolerance = evaluateCalibrationMeasurement(100, 105, 2, true);
  assert.equal(failTolerance.errorPercent, 5);
  assert.equal(failTolerance.recommendedStatus, 'failed');

  const failSafety = evaluateCalibrationMeasurement(100, 100, 2, false);
  assert.equal(failSafety.recommendedStatus, 'failed');
});

test('isBorrowOverdue ignores returned items and flags past due active borrows', () => {
  assert.equal(isBorrowOverdue({ status: 'active', dueDate: '2026-12-18' }, '2026-12-20'), true);
  assert.equal(isBorrowOverdue({ status: 'active', dueDate: '2026-12-25' }, '2026-12-20'), false);
  assert.equal(isBorrowOverdue({ status: 'returned', dueDate: '2026-12-18' }, '2026-12-20'), false);
});

test('sanitizeDocId enforces Firestore safe ID pattern', () => {
  assert.equal(sanitizeDocId('MEC/SRN 2569#01'), 'MEC-SRN-2569-01');
  assert.match(sanitizeDocId('abc_123-def'), /^[a-zA-Z0-9_-]+$/);
});

test('validators catch empty or invalid payloads matching blueprint constraints', () => {
  const eqErrors = validateEquipmentInput({
    assetCode: 'A!',
    serialNumber: '',
    name: 'x',
    brand: '',
    model: '',
    department: '',
    purchasePrice: -100,
    calibrationIntervalMonths: 0,
    nextCalibrationDate: 'invalid',
  });
  assert.ok(eqErrors.assetCode);
  assert.ok(eqErrors.serialNumber);
  assert.ok(eqErrors.name);
  assert.ok(eqErrors.purchasePrice);
  assert.ok(eqErrors.calibrationIntervalMonths);
  assert.ok(eqErrors.nextCalibrationDate);

  const calErrors = validateCalibrationInput({
    equipmentId: '',
    mode: 'external',
    performedDate: '2026-12-20',
    nextDueDate: '2027-12-20',
    technicianName: '',
    agencyName: '',
    cost: -5,
  });
  assert.ok(calErrors.equipmentId);
  assert.ok(calErrors.technicianName);
  assert.ok(calErrors.agencyName);
  assert.ok(calErrors.cost);

  const borrowErrors = validateBorrowInput({
    equipmentId: 'eq1',
    department: 'ER',
    borrowerName: 'ก',
    borrowDate: '2026-12-20',
    dueDate: '2026-12-19',
  });
  assert.ok(borrowErrors.borrowerName);
  assert.ok(borrowErrors.dueDate);

  const repairErrors = validateRepairInput({
    equipmentId: '',
    reporterName: 'x',
    symptom: 'ab',
    urgency: 'critical',
    reportedDate: '2026-12-20',
  });
  assert.ok(repairErrors.equipmentId);
  assert.ok(repairErrors.reporterName);
  assert.ok(repairErrors.symptom);
});

test('computeDashboardMetrics aggregates counts accurately and excludes retired assets', () => {
  const eq: Equipment[] = [
    {
      id: 'eq1',
      assetCode: 'MEC-SRN-001',
      serialNumber: 'SN1',
      name: 'Monitor',
      brand: 'Mindray',
      model: 'ePM12',
      category: 'monitoring',
      riskLevel: 'high',
      department: 'ICU',
      status: 'ready',
      isPoolDevice: true,
      purchasePrice: 150000,
      calibrationIntervalMonths: 12,
      nextCalibrationDate: '2026-12-15',
      ownerId: 'demo',
    },
    {
      id: 'eq2',
      assetCode: 'MEC-SRN-002',
      serialNumber: 'SN2',
      name: 'Pump',
      brand: 'B.Braun',
      model: 'Compact',
      category: 'therapy',
      riskLevel: 'high',
      department: 'ER',
      status: 'borrowed',
      isPoolDevice: true,
      purchasePrice: 50000,
      calibrationIntervalMonths: 12,
      nextCalibrationDate: '2027-01-05',
      ownerId: 'demo',
    },
    {
      id: 'eq3',
      assetCode: 'MEC-SRN-003',
      serialNumber: 'SN3',
      name: 'Retired Unit',
      brand: 'Old',
      model: 'X',
      category: 'general',
      riskLevel: 'low',
      department: 'OPD',
      status: 'retired',
      isPoolDevice: false,
      purchasePrice: 999999,
      calibrationIntervalMonths: 12,
      nextCalibrationDate: '2025-01-01',
      ownerId: 'demo',
    },
  ];
  const cals: CalibrationRecord[] = [
    {
      id: 'c1',
      equipmentId: 'eq1',
      assetCode: 'MEC-SRN-001',
      equipmentName: 'Monitor',
      department: 'ICU',
      mode: 'inhouse',
      status: 'passed',
      performedDate: '2025-12-15',
      nextDueDate: '2026-12-15',
      technicianName: 'ช่างเอ',
      electricalSafetyPass: true,
      cost: 0,
      ownerId: 'demo',
    },
    {
      id: 'c2',
      equipmentId: 'eq2',
      assetCode: 'MEC-SRN-002',
      equipmentName: 'Pump',
      department: 'ER',
      mode: 'external',
      status: 'awaiting_cert',
      performedDate: '2026-12-10',
      nextDueDate: '2027-12-10',
      technicianName: 'ช่างบี',
      electricalSafetyPass: true,
      cost: 3500,
      ownerId: 'demo',
    },
  ];
  const borrows: BorrowRecord[] = [
    {
      id: 'b1',
      equipmentId: 'eq2',
      assetCode: 'MEC-SRN-002',
      equipmentName: 'Pump',
      department: 'ER',
      borrowerName: 'พยาบาลสุดา',
      borrowDate: '2026-12-01',
      dueDate: '2026-12-15',
      returnCondition: 'none',
      status: 'active',
      ownerId: 'demo',
    },
  ];
  const repairs: RepairTicket[] = [
    {
      id: 'r1',
      equipmentId: 'eq1',
      assetCode: 'MEC-SRN-001',
      equipmentName: 'Monitor',
      department: 'ICU',
      reporterName: 'พยาบาลสมศรี',
      symptom: 'แบตเตอรี่เสื่อม',
      urgency: 'urgent',
      repairType: 'inhouse',
      status: 'open',
      cost: 0,
      reportedDate: '2026-12-19',
      ownerId: 'demo',
    },
  ];

  const metrics = computeDashboardMetrics(eq, cals, borrows, repairs, '2026-12-20');
  assert.equal(metrics.totalEquipment, 2);
  assert.equal(metrics.readyCount, 1);
  assert.equal(metrics.borrowedCount, 1);
  assert.equal(metrics.calibrationOverdueCount, 1);
  assert.equal(metrics.calibrationDueSoonCount, 1);
  assert.equal(metrics.activeBorrowsCount, 1);
  assert.equal(metrics.overdueBorrowsCount, 1);
  assert.equal(metrics.openRepairsCount, 1);
  assert.equal(metrics.inhouseCalCount, 1);
  assert.equal(metrics.externalCalCount, 1);
  assert.equal(metrics.totalAssetValue, 200000);
  assert.equal(metrics.urgentEquipment[0].equipment.id, 'eq1');
});
