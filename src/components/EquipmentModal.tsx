import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  EQUIPMENT_STATUS_META,
  RISK_LABELS,
  SURIN_DEPARTMENTS,
} from '../constants/thai';
import type {
  Equipment,
  EquipmentCategory,
  EquipmentStatus,
  RiskLevel,
} from '../types/medical';
import {
  addMonthsIso,
  getTodayIso,
  sanitizeDocId,
  validateEquipmentInput,
  type ValidationErrors,
} from '../utils/medicalLogic';

interface EquipmentModalProps {
  open: boolean;
  editing: Equipment | null;
  ownerId: string;
  onClose: () => void;
  onSave: (item: Equipment, isNew: boolean) => Promise<void>;
}

export function EquipmentModal({
  open,
  editing,
  ownerId,
  onClose,
  onSave,
}: EquipmentModalProps) {
  const [assetCode, setAssetCode] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('monitoring');
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('high');
  const [department, setDepartment] = useState<string>(SURIN_DEPARTMENTS[0]);
  const [status, setStatus] = useState<EquipmentStatus>('ready');
  const [isPoolDevice, setIsPoolDevice] = useState(true);
  const [purchaseDate, setPurchaseDate] = useState(getTodayIso());
  const [purchasePrice, setPurchasePrice] = useState('0');
  const [warrantyUntil, setWarrantyUntil] = useState('');
  const [calibrationIntervalMonths, setCalibrationIntervalMonths] = useState('12');
  const [lastCalibrationDate, setLastCalibrationDate] = useState('');
  const [nextCalibrationDate, setNextCalibrationDate] = useState(addMonthsIso(getTodayIso(), 12));
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setAssetCode(editing.assetCode);
      setSerialNumber(editing.serialNumber);
      setName(editing.name);
      setBrand(editing.brand);
      setModel(editing.model);
      setCategory(editing.category);
      setRiskLevel(editing.riskLevel);
      setDepartment(editing.department);
      setStatus(editing.status);
      setIsPoolDevice(editing.isPoolDevice);
      setPurchaseDate(editing.purchaseDate || getTodayIso());
      setPurchasePrice(String(editing.purchasePrice ?? 0));
      setWarrantyUntil(editing.warrantyUntil || '');
      setCalibrationIntervalMonths(String(editing.calibrationIntervalMonths ?? 12));
      setLastCalibrationDate(editing.lastCalibrationDate || '');
      setNextCalibrationDate(editing.nextCalibrationDate);
      setNotes(editing.notes || '');
    } else {
      const today = getTodayIso();
      setAssetCode('');
      setSerialNumber('');
      setName('');
      setBrand('');
      setModel('');
      setCategory('monitoring');
      setRiskLevel('high');
      setDepartment(SURIN_DEPARTMENTS[0]);
      setStatus('ready');
      setIsPoolDevice(true);
      setPurchaseDate(today);
      setPurchasePrice('0');
      setWarrantyUntil('');
      setCalibrationIntervalMonths('12');
      setLastCalibrationDate('');
      setNextCalibrationDate(addMonthsIso(today, 12));
      setNotes('');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(purchasePrice);
    const numericInterval = Number(calibrationIntervalMonths);
    const validationErrors = validateEquipmentInput({
      assetCode,
      serialNumber,
      name,
      brand,
      model,
      department,
      purchasePrice: numericPrice,
      calibrationIntervalMonths: numericInterval,
      nextCalibrationDate,
      notes,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const id = editing ? editing.id : `eq-${sanitizeDocId(assetCode)}-${Date.now().toString(36)}`;
      await onSave(
        {
          id,
          assetCode: assetCode.trim(),
          serialNumber: serialNumber.trim(),
          name: name.trim(),
          brand: brand.trim(),
          model: model.trim(),
          category,
          riskLevel,
          department,
          status,
          isPoolDevice,
          purchaseDate: purchaseDate || undefined,
          purchasePrice: numericPrice,
          warrantyUntil: warrantyUntil || undefined,
          calibrationIntervalMonths: numericInterval,
          lastCalibrationDate: lastCalibrationDate || undefined,
          nextCalibrationDate,
          notes: notes.trim() || undefined,
          ownerId: editing ? editing.ownerId : ownerId,
        },
        !editing
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="equipment-modal-title" className="text-lg font-semibold text-[#0F2942]">
            {editing ? 'แก้ไขข้อมูลเครื่องมือแพทย์' : 'ลงทะเบียนเครื่องมือแพทย์ใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="eq-assetCode" className="block text-xs font-medium text-slate-700 mb-1">
                รหัสครุภัณฑ์ / รหัสศูนย์ฯ *
              </label>
              <input
                id="eq-assetCode"
                type="text"
                value={assetCode}
                onChange={(e) => setAssetCode(e.target.value)}
                placeholder="เช่น MEC-SRN-69001"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
              {errors.assetCode && <p className="text-xs text-[#B91C1C] mt-1">{errors.assetCode}</p>}
            </div>

            <div>
              <label htmlFor="eq-serial" className="block text-xs font-medium text-slate-700 mb-1">
                หมายเลขเครื่อง (Serial Number) *
              </label>
              <input
                id="eq-serial"
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="เช่น SN-2026-8812"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
              {errors.serialNumber && <p className="text-xs text-[#B91C1C] mt-1">{errors.serialNumber}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="eq-name" className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อเครื่องมือแพทย์ *
              </label>
              <input
                id="eq-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น เครื่องติดตามสัญญาณชีพผู้ป่วยข้างเตียง"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
              />
              {errors.name && <p className="text-xs text-[#B91C1C] mt-1">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="eq-brand" className="block text-xs font-medium text-slate-700 mb-1">
                ยี่ห้อ (Brand) *
              </label>
              <input
                id="eq-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="เช่น Mindray, Dräger, Philips"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
              />
              {errors.brand && <p className="text-xs text-[#B91C1C] mt-1">{errors.brand}</p>}
            </div>

            <div>
              <label htmlFor="eq-model" className="block text-xs font-medium text-slate-700 mb-1">
                รุ่น (Model) *
              </label>
              <input
                id="eq-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="เช่น ePM 12M"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
              />
              {errors.model && <p className="text-xs text-[#B91C1C] mt-1">{errors.model}</p>}
            </div>

            <div>
              <label htmlFor="eq-category" className="block text-xs font-medium text-slate-700 mb-1">
                ประเภทเครื่องมือ
              </label>
              <select
                id="eq-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eq-risk" className="block text-xs font-medium text-slate-700 mb-1">
                ระดับความเสี่ยง (มาตรฐาน HA)
              </label>
              <select
                id="eq-risk"
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value as RiskLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] bg-white"
              >
                {Object.entries(RISK_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eq-department" className="block text-xs font-medium text-slate-700 mb-1">
                หน่วยงาน / หอผู้ป่วยประจำ *
              </label>
              <select
                id="eq-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] bg-white"
              >
                {SURIN_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {errors.department && <p className="text-xs text-[#B91C1C] mt-1">{errors.department}</p>}
            </div>

            <div>
              <label htmlFor="eq-status" className="block text-xs font-medium text-slate-700 mb-1">
                สถานะการใช้งาน
              </label>
              <select
                id="eq-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] bg-white"
              >
                {Object.entries(EQUIPMENT_STATUS_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eq-price" className="block text-xs font-medium text-slate-700 mb-1">
                ราคาจัดซื้อ (บาท) *
              </label>
              <input
                id="eq-price"
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono tabular-nums"
              />
              {errors.purchasePrice && <p className="text-xs text-[#B91C1C] mt-1">{errors.purchasePrice}</p>}
            </div>

            <div>
              <label htmlFor="eq-interval" className="block text-xs font-medium text-slate-700 mb-1">
                รอบสอบเทียบ (เดือน) *
              </label>
              <input
                id="eq-interval"
                type="number"
                min={1}
                max={60}
                value={calibrationIntervalMonths}
                onChange={(e) => setCalibrationIntervalMonths(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono tabular-nums"
              />
              {errors.calibrationIntervalMonths && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.calibrationIntervalMonths}</p>
              )}
            </div>

            <div>
              <label htmlFor="eq-lastCal" className="block text-xs font-medium text-slate-700 mb-1">
                วันที่สอบเทียบล่าสุด
              </label>
              <input
                id="eq-lastCal"
                type="date"
                value={lastCalibrationDate}
                onChange={(e) => setLastCalibrationDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
            </div>

            <div>
              <label htmlFor="eq-nextCal" className="block text-xs font-medium text-slate-700 mb-1">
                ครบกำหนดสอบเทียบถัดไป *
              </label>
              <input
                id="eq-nextCal"
                type="date"
                value={nextCalibrationDate}
                onChange={(e) => setNextCalibrationDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
              {errors.nextCalibrationDate && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.nextCalibrationDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="eq-purchaseDate" className="block text-xs font-medium text-slate-700 mb-1">
                วันที่รับเข้า
              </label>
              <input
                id="eq-purchaseDate"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
            </div>

            <div>
              <label htmlFor="eq-warranty" className="block text-xs font-medium text-slate-700 mb-1">
                วันหมดอายุรับประกัน
              </label>
              <input
                id="eq-warranty"
                type="date"
                value={warrantyUntil}
                onChange={(e) => setWarrantyUntil(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E] font-mono"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2 pt-1">
              <input
                id="eq-pool"
                type="checkbox"
                checked={isPoolDevice}
                onChange={(e) => setIsPoolDevice(e.target.checked)}
                className="w-4 h-4 accent-[#0B6E6E] rounded"
              />
              <label htmlFor="eq-pool" className="text-sm text-slate-700 cursor-pointer">
                เป็นเครื่องมือส่วนกลางสำหรับให้หอผู้ป่วยยืม-คืน
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="eq-notes" className="block text-xs font-medium text-slate-700 mb-1">
                หมายเหตุ / อุปกรณ์ประกอบ
              </label>
              <textarea
                id="eq-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="เช่น สาย ECG, Cuff NIBP, แบตเตอรี่สำรอง"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
              />
              {errors.notes && <p className="text-xs text-[#B91C1C] mt-1">{errors.notes}</p>}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'กำลังบันทึก...' : editing ? 'บันทึกการแก้ไข' : 'ลงทะเบียนเครื่องมือ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
