import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  CALIBRATION_MODE_LABELS,
  CALIBRATION_STATUS_META,
  CENTER_NAME,
  EXTERNAL_AGENCIES,
  HOSPITAL_NAME,
  REFERENCE_ANALYZERS,
} from '../constants/thai';
import type {
  CalibrationMode,
  CalibrationRecord,
  CalibrationStatus,
  Equipment,
} from '../types/medical';
import {
  addMonthsIso,
  evaluateCalibrationMeasurement,
  formatThaiCurrency,
  formatThaiDate,
  getTodayIso,
  sanitizeDocId,
  validateCalibrationInput,
  type ValidationErrors,
} from '../utils/medicalLogic';

interface CalibrationViewProps {
  equipment: Equipment[];
  calibrations: CalibrationRecord[];
  ownerId: string;
  initialEquipment?: Equipment | null;
  onClearInitialEquipment: () => void;
  onCreate: (
    record: CalibrationRecord,
    equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
  ) => Promise<void>;
  onUpdate: (
    id: string,
    updates: Partial<CalibrationRecord>,
    equipmentId?: string,
    equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
  ) => Promise<void>;
}

export function CalibrationView({
  equipment,
  calibrations,
  ownerId,
  initialEquipment,
  onClearInitialEquipment,
  onCreate,
  onUpdate,
}: CalibrationViewProps) {
  const [modeFilter, setModeFilter] = useState<'all' | CalibrationMode>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CalibrationStatus>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<CalibrationRecord | null>(null);

  // Form state
  const [selectedEqId, setSelectedEqId] = useState('');
  const [mode, setMode] = useState<CalibrationMode>('inhouse');
  const [status, setStatus] = useState<CalibrationStatus>('passed');
  const [performedDate, setPerformedDate] = useState(getTodayIso());
  const [nextDueDate, setNextDueDate] = useState(addMonthsIso(getTodayIso(), 12));
  const [technicianName, setTechnicianName] = useState('นายธนากร ศรีสุวรรณ');
  const [referenceDevice, setReferenceDevice] = useState<string>(REFERENCE_ANALYZERS[0]);
  const [electricalSafetyPass, setElectricalSafetyPass] = useState(true);
  const [standardValue, setStandardValue] = useState('100');
  const [measuredValue, setMeasuredValue] = useState('100');
  const [unit, setUnit] = useState('mmHg');
  const [tolerancePercent, setTolerancePercent] = useState('5');
  const [agencyName, setAgencyName] = useState<string>(EXTERNAL_AGENCIES[0]);
  const [certificateNo, setCertificateNo] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [cost, setCost] = useState('0');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const openModalFor = (item?: Equipment | null) => {
    const target = item ?? equipment[0];
    const today = getTodayIso();
    setSelectedEqId(target?.id ?? '');
    setMode('inhouse');
    setStatus('passed');
    setPerformedDate(today);
    setNextDueDate(addMonthsIso(today, target?.calibrationIntervalMonths ?? 12));
    setTechnicianName('นายธนากร ศรีสุวรรณ');
    setReferenceDevice(REFERENCE_ANALYZERS[0]);
    setElectricalSafetyPass(true);
    setStandardValue('100');
    setMeasuredValue('100');
    setUnit('mmHg');
    setTolerancePercent('5');
    setAgencyName(EXTERNAL_AGENCIES[0]);
    setCertificateNo('');
    setPoNumber('');
    setCost('0');
    setNotes('');
    setErrors({});
    setModalOpen(true);
  };

  useEffect(() => {
    if (initialEquipment) {
      openModalFor(initialEquipment);
      onClearInitialEquipment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEquipment]);

  const evalResult = useMemo(
    () =>
      evaluateCalibrationMeasurement(
        Number(standardValue),
        Number(measuredValue),
        Number(tolerancePercent),
        electricalSafetyPass
      ),
    [standardValue, measuredValue, tolerancePercent, electricalSafetyPass]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calibrations.filter((c) => {
      if (modeFilter !== 'all' && c.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.assetCode} ${c.equipmentName} ${c.department} ${c.technicianName} ${c.agencyName ?? ''} ${c.certificateNo ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [calibrations, modeFilter, statusFilter, search]);

  const inhouseCount = calibrations.filter((c) => c.mode === 'inhouse').length;
  const externalCount = calibrations.filter((c) => c.mode === 'external').length;
  const totalCost = calibrations.reduce((sum, c) => sum + (Number.isFinite(c.cost) ? c.cost : 0), 0);

  const handleEqChange = (eqId: string) => {
    setSelectedEqId(eqId);
    const eq = equipment.find((e) => e.id === eqId);
    if (eq) {
      setNextDueDate(addMonthsIso(performedDate, eq.calibrationIntervalMonths));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericCost = Number(cost);
    const validationErrors = validateCalibrationInput({
      equipmentId: selectedEqId,
      mode,
      performedDate,
      nextDueDate,
      technicianName,
      agencyName,
      certificateNo,
      cost: numericCost,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const eq = equipment.find((item) => item.id === selectedEqId);
    if (!eq) {
      setErrors({ equipmentId: 'ไม่พบข้อมูลเครื่องมือแพทย์ที่เลือก' });
      return;
    }

    setSubmitting(true);
    try {
      const id = `cal-${sanitizeDocId(eq.assetCode)}-${Date.now().toString(36)}`;
      const finalStatus = mode === 'inhouse' && (status === 'passed' || status === 'failed')
        ? status
        : status;

      const record: CalibrationRecord = {
        id,
        equipmentId: eq.id,
        assetCode: eq.assetCode,
        equipmentName: eq.name,
        department: eq.department,
        mode,
        status: finalStatus,
        performedDate,
        nextDueDate,
        technicianName: technicianName.trim(),
        referenceDevice: mode === 'inhouse' ? referenceDevice : undefined,
        electricalSafetyPass,
        standardValue: mode === 'inhouse' ? Number(standardValue) : undefined,
        measuredValue: mode === 'inhouse' ? Number(measuredValue) : undefined,
        unit: mode === 'inhouse' ? unit.trim() : undefined,
        tolerancePercent: mode === 'inhouse' ? Number(tolerancePercent) : undefined,
        errorPercent: mode === 'inhouse' ? evalResult.errorPercent : undefined,
        agencyName: mode === 'external' ? agencyName : undefined,
        certificateNo: mode === 'external' ? certificateNo.trim() || undefined : undefined,
        poNumber: mode === 'external' ? poNumber.trim() || undefined : undefined,
        cost: mode === 'external' ? numericCost : 0,
        notes: notes.trim() || undefined,
        ownerId,
      };

      const eqUpdates =
        finalStatus === 'passed'
          ? { lastCalibrationDate: performedDate, nextCalibrationDate: nextDueDate, status: 'ready' as const }
          : finalStatus === 'failed'
          ? { lastCalibrationDate: performedDate, nextCalibrationDate: nextDueDate, status: 'repair' as const }
          : { lastCalibrationDate: eq.lastCalibrationDate || performedDate, nextCalibrationDate: eq.nextCalibrationDate, status: 'calibration' as const };

      await onCreate(record, eqUpdates);
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPassed = async (record: CalibrationRecord) => {
    await onUpdate(
      record.id,
      { status: 'passed' },
      record.equipmentId,
      {
        lastCalibrationDate: record.performedDate,
        nextCalibrationDate: record.nextDueDate,
        status: 'ready',
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F2942]">
            ระบบสอบเทียบและบำรุงรักษาเชิงป้องกัน (PM)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            รองรับทั้งการสอบเทียบภายในศูนย์ฯ ({inhouseCount}) และส่งสอบเทียบภายนอก ({externalCount}) · ค่าใช้จ่ายสะสม {formatThaiCurrency(totalCost)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModalFor(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          บันทึกผลสอบเทียบ / PM
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full lg:w-auto">
          {([
            ['all', `ทั้งหมด (${calibrations.length})`, 'ทั้งหมด'],
            ['inhouse', `สอบเทียบภายใน / PM (${inhouseCount})`, 'ภายใน/PM'],
            ['external', `ส่งสอบเทียบภายนอก (${externalCount})`, 'ภายนอก'],
          ] as const).map(([key, desktopLabel, mobileLabel]) => (
            <button
              key={key}
              type="button"
              onClick={() => setModeFilter(key)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap text-center cursor-pointer ${
                modeFilter === key
                  ? 'bg-white text-[#0F2942] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              <span className="sm:hidden">{mobileLabel}</span>
              <span className="hidden sm:inline">{desktopLabel}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 flex-1 lg:max-w-lg">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="ค้นหาประวัติสอบเทียบ"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารหัสเครื่อง, ใบรับรอง หรือหน่วยงาน..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
            />
          </div>
          <select
            aria-label="กรองตามสถานะสอบเทียบ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CalibrationStatus)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
          >
            <option value="all">ทุกสถานะ</option>
            {Object.entries(CALIBRATION_STATUS_META).map(([k, meta]) => (
              <option key={k} value={k}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-medium text-[#0F2942]">ยังไม่มีรายการสอบเทียบตามเงื่อนไขที่เลือก</p>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            เพิ่มบันทึกการสอบเทียบภายในศูนย์ฯ หรือส่งสอบเทียบหน่วยงานภายนอกได้ทันที
          </p>
          <button
            type="button"
            onClick={() => openModalFor(null)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B6E6E] text-white text-sm font-medium rounded-lg hover:bg-[#085555] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            สร้างบันทึกแรก
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600 whitespace-nowrap">
                <th className="py-3 px-4">เครื่องมือแพทย์</th>
                <th className="py-3 px-4">รูปแบบ</th>
                <th className="py-3 px-4">รายละเอียด / ผลการวัด / ใบรับรอง</th>
                <th className="py-3 px-4">วันที่ทำ / ครบกำหนดถัดไป</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 max-w-[230px]">
                    <div className="font-medium text-[#0F2942] truncate">{rec.equipmentName}</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {rec.assetCode}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {CALIBRATION_MODE_LABELS[rec.mode]}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-[260px]">
                    {rec.mode === 'inhouse' ? (
                      <>
                        <div className="truncate">{rec.referenceDevice || rec.technicianName}</div>
                        <div className="text-slate-500 tabular-nums mt-0.5">
                          {rec.measuredValue !== undefined && rec.standardValue !== undefined
                            ? `วัดได้ ${rec.measuredValue} / มาตรฐาน ${rec.standardValue} ${rec.unit || ''} (คลาดเคลื่อน ${rec.errorPercent ?? 0}%)`
                            : `ความปลอดภัยไฟฟ้า: ${rec.electricalSafetyPass ? 'ผ่าน' : 'ไม่ผ่าน'}`}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="truncate">{rec.agencyName || '-'}</div>
                        <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                          ใบรับรอง: {rec.certificateNo || 'รอออกเอกสาร'} · {formatThaiCurrency(rec.cost)}
                        </div>
                      </>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap text-slate-600">
                    <div>{formatThaiDate(rec.performedDate)}</div>
                    <div className="text-slate-500 mt-0.5">
                      ถัดไป {formatThaiDate(rec.nextDueDate)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={CALIBRATION_STATUS_META[rec.status].colorClass}>
                      {CALIBRATION_STATUS_META[rec.status].label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    {(rec.status === 'planned' || rec.status === 'in_progress' || rec.status === 'awaiting_cert') && (
                      <button
                        type="button"
                        onClick={() => handleMarkPassed(rec)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ยืนยันผ่าน
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintTarget(rec)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0B6E6E] hover:underline cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      ใบรายงาน
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Calibration Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cal-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 id="cal-modal-title" className="text-lg font-semibold text-[#0F2942]">
                บันทึกผลการสอบเทียบ / บำรุงรักษาเชิงป้องกัน (PM)
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
              {/* Mode switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('inhouse')}
                  className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'inhouse'
                      ? 'bg-white text-[#0B6E6E] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  สอบเทียบภายใน / PM ศูนย์ฯ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('external');
                    setStatus('awaiting_cert');
                  }}
                  className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'external'
                      ? 'bg-white text-[#0B6E6E] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  ส่งสอบเทียบภายนอก (ISO 17025)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="cal-eq" className="block text-xs font-medium text-slate-700 mb-1">
                    เลือกเครื่องมือแพทย์ *
                  </label>
                  <select
                    id="cal-eq"
                    value={selectedEqId}
                    onChange={(e) => handleEqChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                  >
                    <option value="">-- เลือกเครื่องมือแพทย์ --</option>
                    {equipment.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.assetCode} — {eq.name} ({eq.department})
                      </option>
                    ))}
                  </select>
                  {errors.equipmentId && <p className="text-xs text-[#B91C1C] mt-1">{errors.equipmentId}</p>}
                </div>

                <div>
                  <label htmlFor="cal-date" className="block text-xs font-medium text-slate-700 mb-1">
                    วันที่ดำเนินการ *
                  </label>
                  <input
                    id="cal-date"
                    type="date"
                    value={performedDate}
                    onChange={(e) => setPerformedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.performedDate && <p className="text-xs text-[#B91C1C] mt-1">{errors.performedDate}</p>}
                </div>

                <div>
                  <label htmlFor="cal-next" className="block text-xs font-medium text-slate-700 mb-1">
                    วันครบกำหนดสอบเทียบครั้งถัดไป *
                  </label>
                  <input
                    id="cal-next"
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.nextDueDate && <p className="text-xs text-[#B91C1C] mt-1">{errors.nextDueDate}</p>}
                </div>

                <div>
                  <label htmlFor="cal-tech" className="block text-xs font-medium text-slate-700 mb-1">
                    ผู้ดำเนินการ / ผู้ประสานงาน *
                  </label>
                  <input
                    id="cal-tech"
                    type="text"
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.technicianName && <p className="text-xs text-[#B91C1C] mt-1">{errors.technicianName}</p>}
                </div>

                <div>
                  <label htmlFor="cal-status" className="block text-xs font-medium text-slate-700 mb-1">
                    สถานะ / ผลสรุป
                  </label>
                  <select
                    id="cal-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CalibrationStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                  >
                    {Object.entries(CALIBRATION_STATUS_META).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'inhouse' ? (
                  <>
                    <div className="sm:col-span-2">
                      <label htmlFor="cal-ref" className="block text-xs font-medium text-slate-700 mb-1">
                        เครื่องมือมาตรฐานอ้างอิง (Analyzer / Simulator)
                      </label>
                      <select
                        id="cal-ref"
                        value={referenceDevice}
                        onChange={(e) => setReferenceDevice(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                      >
                        {REFERENCE_ANALYZERS.map((ref) => (
                          <option key={ref} value={ref}>
                            {ref}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="cal-std" className="block text-xs font-medium text-slate-700 mb-1">
                        ค่ามาตรฐานอ้างอิง
                      </label>
                      <input
                        id="cal-std"
                        type="number"
                        step="0.1"
                        value={standardValue}
                        onChange={(e) => setStandardValue(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cal-meas" className="block text-xs font-medium text-slate-700 mb-1">
                        ค่าที่วัดได้จริง
                      </label>
                      <input
                        id="cal-meas"
                        type="number"
                        step="0.1"
                        value={measuredValue}
                        onChange={(e) => setMeasuredValue(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cal-unit" className="block text-xs font-medium text-slate-700 mb-1">
                        หน่วยวัด
                      </label>
                      <input
                        id="cal-unit"
                        type="text"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        placeholder="เช่น mmHg, mL, J, °C"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cal-tol" className="block text-xs font-medium text-slate-700 mb-1">
                        เกณฑ์คลาดเคลื่อนยอมรับได้ (%)
                      </label>
                      <input
                        id="cal-tol"
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={tolerancePercent}
                        onChange={(e) => setTolerancePercent(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                      <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={electricalSafetyPass}
                          onChange={(e) => setElectricalSafetyPass(e.target.checked)}
                          className="w-4 h-4 accent-[#0B6E6E]"
                        />
                        ผ่านการทดสอบความปลอดภัยทางไฟฟ้า (Electrical Safety)
                      </label>
                      <div className="font-mono tabular-nums">
                        คลาดเคลื่อน:{' '}
                        <span className="font-semibold text-[#0F2942]">
                          {evalResult.errorPercent}%
                        </span>{' '}
                        · ข้อเสนอแนะ:{' '}
                        <span
                          className={`font-semibold ${
                            evalResult.recommendedStatus === 'passed'
                              ? 'text-[#15803D]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {evalResult.recommendedStatus === 'passed' ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="sm:col-span-2">
                      <label htmlFor="cal-agency" className="block text-xs font-medium text-slate-700 mb-1">
                        หน่วยงาน / ห้องปฏิบัติการภายนอก *
                      </label>
                      <select
                        id="cal-agency"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                      >
                        {EXTERNAL_AGENCIES.map((ag) => (
                          <option key={ag} value={ag}>
                            {ag}
                          </option>
                        ))}
                      </select>
                      {errors.agencyName && <p className="text-xs text-[#B91C1C] mt-1">{errors.agencyName}</p>}
                    </div>

                    <div>
                      <label htmlFor="cal-cert" className="block text-xs font-medium text-slate-700 mb-1">
                        เลขที่ใบรับรอง (Certificate No.)
                      </label>
                      <input
                        id="cal-cert"
                        type="text"
                        value={certificateNo}
                        onChange={(e) => setCertificateNo(e.target.value)}
                        placeholder="เช่น RMSC9-2569-1084"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cal-po" className="block text-xs font-medium text-slate-700 mb-1">
                        เลขที่ใบสั่งจ้าง / PO
                      </label>
                      <input
                        id="cal-po"
                        type="text"
                        value={poNumber}
                        onChange={(e) => setPoNumber(e.target.value)}
                        placeholder="เช่น PO-69-0421"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cal-cost" className="block text-xs font-medium text-slate-700 mb-1">
                        ค่าใช้จ่ายสอบเทียบ (บาท)
                      </label>
                      <input
                        id="cal-cost"
                        type="number"
                        min={0}
                        value={cost}
                        onChange={(e) => setCost(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0B6E6E]"
                      />
                      {errors.cost && <p className="text-xs text-[#B91C1C] mt-1">{errors.cost}</p>}
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor="cal-notes" className="block text-xs font-medium text-slate-700 mb-1">
                    หมายเหตุ / รายละเอียดการบำรุงรักษา
                  </label>
                  <textarea
                    id="cal-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกผลสอบเทียบ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Report Summary Modal */}
      {printTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="รายงานผลการสอบเทียบ"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl p-6 space-y-5 print-card">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-medium text-[#0B6E6E]">
                  {CENTER_NAME} · {HOSPITAL_NAME}
                </div>
                <h2 className="text-lg font-semibold text-[#0F2942] mt-0.5">
                  ใบสรุปผลการสอบเทียบและบำรุงรักษาเครื่องมือแพทย์
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPrintTarget(null)}
                aria-label="ปิดรายงาน"
                className="no-print p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">รหัสครุภัณฑ์</dt>
                <dd className="font-mono font-semibold text-[#0F2942] mt-0.5">{printTarget.assetCode}</dd>
              </div>
              <div>
                <dt className="text-slate-500">รูปแบบการสอบเทียบ</dt>
                <dd className="font-medium text-[#0F2942] mt-0.5">{CALIBRATION_MODE_LABELS[printTarget.mode]}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">ชื่อเครื่องมือแพทย์</dt>
                <dd className="font-medium text-[#0F2942] mt-0.5">{printTarget.equipmentName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">วันที่ดำเนินการ</dt>
                <dd className="tabular-nums text-[#0F2942] mt-0.5">{formatThaiDate(printTarget.performedDate, true)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">ครบกำหนดครั้งถัดไป</dt>
                <dd className="tabular-nums text-[#0F2942] mt-0.5">{formatThaiDate(printTarget.nextDueDate, true)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">ผลการทดสอบความปลอดภัยไฟฟ้า</dt>
                <dd className="font-medium text-[#0F2942] mt-0.5">
                  {printTarget.electricalSafetyPass ? 'ผ่านเกณฑ์มาตรฐาน' : 'ไม่ผ่านเกณฑ์'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">สรุปผลการสอบเทียบ</dt>
                <dd className={`font-semibold mt-0.5 ${CALIBRATION_STATUS_META[printTarget.status].colorClass}`}>
                  {CALIBRATION_STATUS_META[printTarget.status].label}
                </dd>
              </div>
              {printTarget.mode === 'inhouse' ? (
                <>
                  <div className="col-span-2">
                    <dt className="text-slate-500">เครื่องมือมาตรฐานอ้างอิง</dt>
                    <dd className="text-[#0F2942] mt-0.5">{printTarget.referenceDevice || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">ค่ามาตรฐาน / ค่าที่วัดได้</dt>
                    <dd className="font-mono tabular-nums text-[#0F2942] mt-0.5">
                      {printTarget.standardValue ?? '-'} / {printTarget.measuredValue ?? '-'} {printTarget.unit ?? ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">ค่าความคลาดเคลื่อน</dt>
                    <dd className="font-mono tabular-nums text-[#0F2942] mt-0.5">
                      {printTarget.errorPercent ?? 0}% (เกณฑ์ ±{printTarget.tolerancePercent ?? 5}%)
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="col-span-2">
                    <dt className="text-slate-500">หน่วยงานสอบเทียบภายนอก</dt>
                    <dd className="text-[#0F2942] mt-0.5">{printTarget.agencyName || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">เลขที่ใบรับรอง</dt>
                    <dd className="font-mono text-[#0F2942] mt-0.5">{printTarget.certificateNo || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">ค่าใช้จ่าย</dt>
                    <dd className="font-mono tabular-nums text-[#0F2942] mt-0.5">
                      {formatThaiCurrency(printTarget.cost)}
                    </dd>
                  </div>
                </>
              )}
              <div className="col-span-2">
                <dt className="text-slate-500">ผู้ดำเนินการ / หมายเหตุ</dt>
                <dd className="text-[#0F2942] mt-0.5">
                  {printTarget.technicianName} {printTarget.notes ? `— ${printTarget.notes}` : ''}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5 no-print">
              <button
                type="button"
                onClick={() => setPrintTarget(null)}
                className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                พิมพ์ใบรายงาน
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
