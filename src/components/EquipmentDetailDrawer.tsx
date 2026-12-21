import {
  CalendarClock,
  Pencil,
  Printer,
  Repeat2,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  CALIBRATION_MODE_LABELS,
  CALIBRATION_STATUS_META,
  CATEGORY_LABELS,
  CENTER_NAME,
  EQUIPMENT_STATUS_META,
  HOSPITAL_NAME,
  REPAIR_STATUS_META,
  RISK_LABELS,
} from '../constants/thai';
import type {
  BorrowRecord,
  CalibrationRecord,
  Equipment,
  RepairTicket,
} from '../types/medical';
import {
  formatThaiCurrency,
  formatThaiDate,
  getCalibrationDueState,
} from '../utils/medicalLogic';
import { QrCodeView } from './QrCodeView';

interface EquipmentDetailDrawerProps {
  equipment: Equipment | null;
  calibrations: CalibrationRecord[];
  borrows: BorrowRecord[];
  repairs: RepairTicket[];
  onClose: () => void;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
  onCalibrate: (item: Equipment) => void;
  onBorrow: (item: Equipment) => void;
  onRepair: (item: Equipment) => void;
}

export function EquipmentDetailDrawer({
  equipment,
  calibrations,
  borrows,
  repairs,
  onClose,
  onEdit,
  onDelete,
  onCalibrate,
  onBorrow,
  onRepair,
}: EquipmentDetailDrawerProps) {
  if (!equipment) return null;

  const itemCals = calibrations.filter((c) => c.equipmentId === equipment.id);
  const itemBorrows = borrows.filter((b) => b.equipmentId === equipment.id);
  const itemRepairs = repairs.filter((r) => r.equipmentId === equipment.id);
  const dueState = getCalibrationDueState(equipment.nextCalibrationDate);
  const statusMeta = EQUIPMENT_STATUS_META[equipment.status];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-label={`รายละเอียดเครื่องมือ ${equipment.name}`}
    >
      <div className="bg-white w-full max-w-xl h-full flex flex-col border-l border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 no-print">
          <div className="min-w-0">
            <div className="text-xs font-mono tabular-nums text-slate-500">
              {equipment.assetCode} · S/N {equipment.serialNumber}
            </div>
            <h2 className="text-lg font-semibold text-[#0F2942] mt-0.5 leading-snug">
              {equipment.name}
            </h2>
            <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-1.5">
              <span>{equipment.brand} {equipment.model}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${statusMeta.colorClass}`}>{statusMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{RISK_LABELS[equipment.riskLevel]}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดรายละเอียด"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => onCalibrate(equipment)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
              บันทึกสอบเทียบ/PM
            </button>
            {equipment.status === 'ready' && (
              <button
                type="button"
                onClick={() => onBorrow(equipment)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F2942] bg-white border border-slate-300 hover:border-[#0B6E6E] rounded-lg transition-colors cursor-pointer"
              >
                <Repeat2 className="w-3.5 h-3.5" aria-hidden="true" />
                ยืมเครื่องมือ
              </button>
            )}
            <button
              type="button"
              onClick={() => onRepair(equipment)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F2942] bg-white border border-slate-300 hover:border-[#B91C1C] rounded-lg transition-colors cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
              แจ้งซ่อม
            </button>
            <button
              type="button"
              onClick={() => onEdit(equipment)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F2942] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              แก้ไข
            </button>
            <button
              type="button"
              onClick={() => onDelete(equipment)}
              aria-label={`ลบ ${equipment.name}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              ลบ
            </button>
          </div>

          {/* Printable QR Asset Tag */}
          <div className="print-card border border-slate-200 rounded-xl p-4 bg-[#F8FAFB] flex flex-col sm:flex-row items-center gap-4">
            <QrCodeView value={equipment.assetCode} size={112} label={`ป้าย QR ${equipment.assetCode}`} />
            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="text-xs font-medium text-[#0B6E6E]">
                {CENTER_NAME} · {HOSPITAL_NAME}
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#0F2942] mt-0.5">
                {equipment.assetCode}
              </div>
              <div className="text-xs text-slate-600 mt-1 truncate">{equipment.name}</div>
              <div className="text-xs text-slate-500 mt-1">
                ครบกำหนดสอบเทียบถัดไป:{' '}
                <span
                  className={`font-medium tabular-nums ${
                    dueState === 'overdue'
                      ? 'text-[#B91C1C]'
                      : dueState === 'due_soon'
                      ? 'text-[#B45309]'
                      : 'text-[#0F2942]'
                  }`}
                >
                  {formatThaiDate(equipment.nextCalibrationDate)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F2942] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                พิมพ์ป้าย QR ครุภัณฑ์
              </button>
            </div>
          </div>

          {/* Specifications */}
          <section>
            <h3 className="text-sm font-semibold text-[#0F2942] mb-3">ข้อมูลจำเพาะและสถานที่ประจำ</h3>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs border-t border-slate-100 pt-3">
              <div>
                <dt className="text-slate-500">หน่วยงาน / หอผู้ป่วย</dt>
                <dd className="text-[#0F2942] font-medium mt-0.5">{equipment.department}</dd>
              </div>
              <div>
                <dt className="text-slate-500">ประเภทเครื่องมือ</dt>
                <dd className="text-[#0F2942] font-medium mt-0.5">{CATEGORY_LABELS[equipment.category]}</dd>
              </div>
              <div>
                <dt className="text-slate-500">เครื่องมือส่วนกลาง (ยืม-คืนได้)</dt>
                <dd className="text-[#0F2942] font-medium mt-0.5">
                  {equipment.isPoolDevice ? 'ใช่ (คลังกลางศูนย์ฯ)' : 'ไม่ (ประจำหน่วยงาน)'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">ราคาจัดซื้อ</dt>
                <dd className="text-[#0F2942] font-mono tabular-nums font-medium mt-0.5">
                  {formatThaiCurrency(equipment.purchasePrice)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">วันที่รับเข้า</dt>
                <dd className="text-[#0F2942] tabular-nums mt-0.5">{formatThaiDate(equipment.purchaseDate)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">วันหมดอายุรับประกัน</dt>
                <dd className="text-[#0F2942] tabular-nums mt-0.5">{formatThaiDate(equipment.warrantyUntil)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">รอบสอบเทียบ</dt>
                <dd className="text-[#0F2942] tabular-nums mt-0.5">
                  ทุก {equipment.calibrationIntervalMonths} เดือน
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">สอบเทียบล่าสุด</dt>
                <dd className="text-[#0F2942] tabular-nums mt-0.5">
                  {formatThaiDate(equipment.lastCalibrationDate)}
                </dd>
              </div>
            </dl>
            {equipment.notes && (
              <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-medium text-slate-700">หมายเหตุ: </span>
                {equipment.notes}
              </div>
            )}
          </section>

          {/* Calibration History */}
          <section className="no-print">
            <h3 className="text-sm font-semibold text-[#0F2942] mb-2">
              ประวัติการสอบเทียบและ PM ({itemCals.length})
            </h3>
            {itemCals.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">ยังไม่มีประวัติการสอบเทียบ</p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {itemCals.map((cal) => (
                  <li key={cal.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-[#0F2942]">
                        {CALIBRATION_MODE_LABELS[cal.mode]}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {formatThaiDate(cal.performedDate)} · {cal.mode === 'external' ? cal.agencyName : cal.technicianName}
                      </div>
                      {cal.certificateNo && (
                        <div className="text-slate-500 font-mono mt-0.5">
                          เลขที่ใบรับรอง: {cal.certificateNo}
                        </div>
                      )}
                    </div>
                    <span className={`font-medium whitespace-nowrap ${CALIBRATION_STATUS_META[cal.status].colorClass}`}>
                      {CALIBRATION_STATUS_META[cal.status].label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Repair History */}
          <section className="no-print">
            <h3 className="text-sm font-semibold text-[#0F2942] mb-2">
              ประวัติการแจ้งซ่อม ({itemRepairs.length})
            </h3>
            {itemRepairs.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">ยังไม่มีประวัติการแจ้งซ่อม</p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {itemRepairs.map((rep) => (
                  <li key={rep.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-[#0F2942]">{rep.symptom}</div>
                      <div className="text-slate-500 mt-0.5">
                        {formatThaiDate(rep.reportedDate)} · ผู้แจ้ง {rep.reporterName}
                      </div>
                    </div>
                    <span className={`font-medium whitespace-nowrap ${REPAIR_STATUS_META[rep.status].colorClass}`}>
                      {REPAIR_STATUS_META[rep.status].label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Borrow History */}
          <section className="no-print">
            <h3 className="text-sm font-semibold text-[#0F2942] mb-2">
              ประวัติการยืม-คืน ({itemBorrows.length})
            </h3>
            {itemBorrows.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">ยังไม่มีประวัติการยืม-คืน</p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {itemBorrows.map((brw) => (
                  <li key={brw.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-[#0F2942]">
                        {brw.department} · {brw.borrowerName}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        ยืม {formatThaiDate(brw.borrowDate)} · กำหนดคืน {formatThaiDate(brw.dueDate)}
                      </div>
                    </div>
                    <span className={`font-medium whitespace-nowrap ${brw.status === 'returned' ? 'text-[#15803D]' : 'text-[#0369A1]'}`}>
                      {brw.status === 'returned' ? 'คืนแล้ว' : 'กำลังยืม'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
