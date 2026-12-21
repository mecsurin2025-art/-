import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  REPAIR_STATUS_META,
  REPAIR_TYPE_LABELS,
  REPAIR_URGENCY_META,
} from '../constants/thai';
import type {
  Equipment,
  RepairStatus,
  RepairTicket,
  RepairType,
  RepairUrgency,
} from '../types/medical';
import {
  formatThaiCurrency,
  formatThaiDate,
  getTodayIso,
  sanitizeDocId,
  validateRepairInput,
  type ValidationErrors,
} from '../utils/medicalLogic';

interface RepairViewProps {
  equipment: Equipment[];
  repairs: RepairTicket[];
  ownerId: string;
  initialEquipment?: Equipment | null;
  autoOpenCreate?: boolean;
  onClearInitial: () => void;
  onCreateRepair: (ticket: RepairTicket) => Promise<void>;
  onUpdateRepair: (
    id: string,
    equipmentId: string,
    updates: Partial<RepairTicket>,
    newEquipmentStatus?: Equipment['status']
  ) => Promise<void>;
}

export function RepairView({
  equipment,
  repairs,
  ownerId,
  initialEquipment,
  autoOpenCreate,
  onClearInitial,
  onCreateRepair,
  onUpdateRepair,
}: RepairViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open_all' | RepairStatus>('open_all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [managing, setManaging] = useState<RepairTicket | null>(null);

  // Create form
  const [selectedEqId, setSelectedEqId] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [symptom, setSymptom] = useState('');
  const [urgency, setUrgency] = useState<RepairUrgency>('urgent');
  const [repairType, setRepairType] = useState<RepairType>('inhouse');
  const [reportedDate, setReportedDate] = useState(getTodayIso());
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Progress form
  const [mStatus, setMStatus] = useState<RepairStatus>('diagnosing');
  const [mType, setMType] = useState<RepairType>('inhouse');
  const [mAssigned, setMAssigned] = useState('');
  const [mDiagnosis, setMDiagnosis] = useState('');
  const [mParts, setMParts] = useState('');
  const [mCost, setMCost] = useState('0');

  const openCreateModal = (eq?: Equipment | null) => {
    setSelectedEqId(eq?.id ?? equipment[0]?.id ?? '');
    setReporterName('');
    setReporterPhone('');
    setSymptom('');
    setUrgency('urgent');
    setRepairType('inhouse');
    setReportedDate(getTodayIso());
    setErrors({});
    setCreateOpen(true);
  };

  useEffect(() => {
    if (initialEquipment || autoOpenCreate) {
      openCreateModal(initialEquipment);
      onClearInitial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEquipment, autoOpenCreate]);

  const openManageModal = (ticket: RepairTicket) => {
    setManaging(ticket);
    setMStatus(ticket.status);
    setMType(ticket.repairType);
    setMAssigned(ticket.assignedTo || 'นายอนุชา ใจดี');
    setMDiagnosis(ticket.diagnosis || '');
    setMParts(ticket.partsReplaced || '');
    setMCost(String(ticket.cost ?? 0));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repairs.filter((r) => {
      if (statusFilter === 'open_all' && r.status === 'closed') return false;
      if (statusFilter !== 'all' && statusFilter !== 'open_all' && r.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${r.assetCode} ${r.equipmentName} ${r.department} ${r.symptom} ${r.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [repairs, statusFilter, search]);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateRepairInput({
      equipmentId: selectedEqId,
      reporterName,
      symptom,
      urgency,
      reportedDate,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const eq = equipment.find((item) => item.id === selectedEqId);
    if (!eq) return;

    setSubmitting(true);
    try {
      await onCreateRepair({
        id: `rep-${sanitizeDocId(eq.assetCode)}-${Date.now().toString(36)}`,
        equipmentId: eq.id,
        assetCode: eq.assetCode,
        equipmentName: eq.name,
        department: eq.department,
        reporterName: reporterName.trim(),
        reporterPhone: reporterPhone.trim() || undefined,
        symptom: symptom.trim(),
        urgency,
        repairType,
        status: 'open',
        cost: 0,
        reportedDate,
        ownerId,
      });
      setCreateOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleManageSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!managing) return;
    setSubmitting(true);
    try {
      const completedDate = mStatus === 'closed' ? getTodayIso() : managing.completedDate;
      await onUpdateRepair(
        managing.id,
        managing.equipmentId,
        {
          status: mStatus,
          repairType: mType,
          assignedTo: mAssigned.trim() || undefined,
          diagnosis: mDiagnosis.trim() || undefined,
          partsReplaced: mParts.trim() || undefined,
          cost: Math.max(0, Number(mCost) || 0),
          completedDate,
        },
        mStatus === 'closed' ? 'ready' : 'repair'
      );
      setManaging(null);
    } finally {
      setSubmitting(false);
    }
  };

  const openCount = repairs.filter((r) => r.status !== 'closed').length;
  const closedCount = repairs.filter((r) => r.status === 'closed').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F2942]">
            ระบบแจ้งซ่อมและบำรุงรักษาแก้ไข
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            งานซ่อมค้างดำเนินการ {openCount} ใบงาน · ปิดงานแล้ว {closedCount} ใบงาน
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          แจ้งซ่อมเครื่องมือแพทย์
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {([
            ['open_all', `ค้างดำเนินการ (${openCount})`],
            ['all', `ทั้งหมด (${repairs.length})`],
            ['waiting_parts', 'รออะไหล่'],
            ['closed', `ปิดงานแล้ว (${closedCount})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === key
                  ? 'bg-white text-[#0F2942] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 lg:max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="ค้นหาใบแจ้งซ่อม"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหารหัสเครื่อง, อาการ หรือผู้แจ้ง..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-medium text-[#0F2942]">ไม่มีใบแจ้งซ่อมในรายการนี้</p>
          <p className="text-sm text-slate-500 mt-1">
            เครื่องมือทุกเครื่องที่ชำรุดสามารถเปิดใบแจ้งซ่อมและติดตามสถานะได้ที่นี่
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600 whitespace-nowrap">
                <th className="py-3 px-4">เครื่องมือแพทย์</th>
                <th className="py-3 px-4">อาการชำรุด / ผู้แจ้ง</th>
                <th className="py-3 px-4">ความเร่งด่วน</th>
                <th className="py-3 px-4">รูปแบบ / ค่าใช้จ่าย</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 max-w-[220px]">
                    <div className="font-medium text-[#0F2942] truncate">{ticket.equipmentName}</div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      {ticket.assetCode}
                    </div>
                  </td>
                  <td className="py-3 px-4 max-w-[260px]">
                    <div className="text-xs text-[#0F2942] line-clamp-2">{ticket.symptom}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ticket.reporterName} · {formatThaiDate(ticket.reportedDate)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span className={REPAIR_URGENCY_META[ticket.urgency].colorClass}>
                      {REPAIR_URGENCY_META[ticket.urgency].label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    <div>{REPAIR_TYPE_LABELS[ticket.repairType]}</div>
                    <div className="font-mono tabular-nums text-slate-500 mt-0.5">
                      {formatThaiCurrency(ticket.cost)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={REPAIR_STATUS_META[ticket.status].colorClass}>
                      {REPAIR_STATUS_META[ticket.status].label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openManageModal(ticket)}
                      className="text-xs font-medium text-[#0B6E6E] hover:text-[#085555] hover:underline cursor-pointer"
                    >
                      {ticket.status === 'closed' ? 'ดูสรุปงาน' : 'อัปเดตสถานะ'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Repair Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="repair-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="repair-modal-title" className="text-lg font-semibold text-[#0F2942]">
                เปิดใบแจ้งซ่อมเครื่องมือแพทย์
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="rep-eq" className="block text-xs font-medium text-slate-700 mb-1">
                  เครื่องมือแพทย์ที่ชำรุด *
                </label>
                <select
                  id="rep-eq"
                  value={selectedEqId}
                  onChange={(e) => setSelectedEqId(e.target.value)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-name" className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อผู้แจ้งซ่อม *
                  </label>
                  <input
                    id="rep-name"
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="เช่น พว.วราภรณ์ คำจันทร์"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.reporterName && <p className="text-xs text-[#B91C1C] mt-1">{errors.reporterName}</p>}
                </div>
                <div>
                  <label htmlFor="rep-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์ติดต่อภายใน
                  </label>
                  <input
                    id="rep-phone"
                    type="text"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="เช่น 4109"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
                <div>
                  <label htmlFor="rep-urgency" className="block text-xs font-medium text-slate-700 mb-1">
                    ระดับความเร่งด่วน
                  </label>
                  <select
                    id="rep-urgency"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as RepairUrgency)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                  >
                    {Object.entries(REPAIR_URGENCY_META).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rep-date" className="block text-xs font-medium text-slate-700 mb-1">
                    วันที่แจ้งซ่อม
                  </label>
                  <input
                    id="rep-date"
                    type="date"
                    value={reportedDate}
                    onChange={(e) => setReportedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rep-symptom" className="block text-xs font-medium text-slate-700 mb-1">
                  อาการชำรุดที่พบ *
                </label>
                <textarea
                  id="rep-symptom"
                  rows={3}
                  value={symptom}
                  onChange={(e) => setSymptom(e.target.value)}
                  placeholder="อธิบายอาการที่พบ เช่น หน้าจอดับ เปิดไม่ติด หรือค่าการวัดคลาดเคลื่อน"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                />
                {errors.symptom && <p className="text-xs text-[#B91C1C] mt-1">{errors.symptom}</p>}
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting ? 'กำลังบันทึก...' : 'ส่งใบแจ้งซ่อม'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Repair Modal */}
      {managing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-repair-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="manage-repair-title" className="text-lg font-semibold text-[#0F2942]">
                อัปเดตความคืบหน้างานซ่อม
              </h2>
              <button
                type="button"
                onClick={() => setManaging(null)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleManageSubmit} className="p-6 space-y-4">
              <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="font-mono text-slate-500">{managing.assetCode}</div>
                <div className="font-medium text-[#0F2942] mt-0.5">{managing.equipmentName}</div>
                <div className="text-slate-600 mt-1">อาการ: {managing.symptom}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mrep-status" className="block text-xs font-medium text-slate-700 mb-1">
                    สถานะงานซ่อม
                  </label>
                  <select
                    id="mrep-status"
                    value={mStatus}
                    onChange={(e) => setMStatus(e.target.value as RepairStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                  >
                    {Object.entries(REPAIR_STATUS_META).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="mrep-type" className="block text-xs font-medium text-slate-700 mb-1">
                    วิธีการซ่อม
                  </label>
                  <select
                    id="mrep-type"
                    value={mType}
                    onChange={(e) => setMType(e.target.value as RepairType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                  >
                    {Object.entries(REPAIR_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="mrep-tech" className="block text-xs font-medium text-slate-700 mb-1">
                    ช่างผู้รับผิดชอบ
                  </label>
                  <input
                    id="mrep-tech"
                    type="text"
                    value={mAssigned}
                    onChange={(e) => setMAssigned(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
                <div>
                  <label htmlFor="mrep-cost" className="block text-xs font-medium text-slate-700 mb-1">
                    ค่าใช้จ่ายรวม (บาท)
                  </label>
                  <input
                    id="mrep-cost"
                    type="number"
                    min={0}
                    value={mCost}
                    onChange={(e) => setMCost(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="mrep-diag" className="block text-xs font-medium text-slate-700 mb-1">
                  ผลการตรวจเช็ก / วินิจฉัยสาเหตุ
                </label>
                <textarea
                  id="mrep-diag"
                  rows={2}
                  value={mDiagnosis}
                  onChange={(e) => setMDiagnosis(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                />
              </div>

              <div>
                <label htmlFor="mrep-parts" className="block text-xs font-medium text-slate-700 mb-1">
                  อะไหล่ที่เปลี่ยน / รายการดำเนินการ
                </label>
                <input
                  id="mrep-parts"
                  type="text"
                  value={mParts}
                  onChange={(e) => setMParts(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setManaging(null)}
                  className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  ปิด
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting
                    ? 'กำลังบันทึก...'
                    : mStatus === 'closed'
                    ? 'บันทึกและปิดงาน (คืนสภาพพร้อมใช้)'
                    : 'บันทึกการอัปเดต'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
