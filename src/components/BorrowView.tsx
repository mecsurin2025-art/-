import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowDownLeft, Plus, X } from 'lucide-react';
import { RETURN_CONDITION_LABELS, SURIN_DEPARTMENTS } from '../constants/thai';
import type { BorrowRecord, Equipment, ReturnCondition } from '../types/medical';
import {
  formatThaiDate,
  getTodayIso,
  isBorrowOverdue,
  sanitizeDocId,
  validateBorrowInput,
  type ValidationErrors,
} from '../utils/medicalLogic';

interface BorrowViewProps {
  equipment: Equipment[];
  borrows: BorrowRecord[];
  ownerId: string;
  initialEquipment?: Equipment | null;
  autoOpenCreate?: boolean;
  onClearInitial: () => void;
  onCreateBorrow: (record: BorrowRecord) => Promise<void>;
  onReturnBorrow: (
    borrowId: string,
    equipmentId: string,
    returnDate: string,
    returnCondition: ReturnCondition,
    notes: string
  ) => Promise<void>;
}

export function BorrowView({
  equipment,
  borrows,
  ownerId,
  initialEquipment,
  autoOpenCreate,
  onClearInitial,
  onCreateBorrow,
  onReturnBorrow,
}: BorrowViewProps) {
  const [tab, setTab] = useState<'active' | 'overdue' | 'returned'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [returning, setReturning] = useState<BorrowRecord | null>(null);

  // Borrow form
  const [selectedEqId, setSelectedEqId] = useState('');
  const [department, setDepartment] = useState<string>(SURIN_DEPARTMENTS[7]);
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerPhone, setBorrowerPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [borrowDate, setBorrowDate] = useState(getTodayIso());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Return form
  const [returnDate, setReturnDate] = useState(getTodayIso());
  const [returnCondition, setReturnCondition] = useState<ReturnCondition>('normal');
  const [returnNotes, setReturnNotes] = useState('');

  const readyDevices = useMemo(
    () =>
      equipment
        .filter((e) => e.status === 'ready')
        .sort((a, b) => Number(b.isPoolDevice) - Number(a.isPoolDevice)),
    [equipment]
  );

  const openCreateModal = (eq?: Equipment | null) => {
    const target = eq && eq.status === 'ready' ? eq : readyDevices[0];
    setSelectedEqId(target?.id ?? '');
    setDepartment(SURIN_DEPARTMENTS[7]);
    setBorrowerName('');
    setBorrowerPhone('');
    setPurpose('');
    setBorrowDate(getTodayIso());
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setDueDate(d.toISOString().slice(0, 10));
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

  const activeList = borrows.filter((b) => b.status === 'active');
  const overdueList = activeList.filter((b) => isBorrowOverdue(b));
  const returnedList = borrows.filter((b) => b.status === 'returned');

  const displayList =
    tab === 'active' ? activeList : tab === 'overdue' ? overdueList : returnedList;

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBorrowInput({
      equipmentId: selectedEqId,
      department,
      borrowerName,
      borrowDate,
      dueDate,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const eq = equipment.find((item) => item.id === selectedEqId);
    if (!eq) return;

    setSubmitting(true);
    try {
      await onCreateBorrow({
        id: `brw-${sanitizeDocId(eq.assetCode)}-${Date.now().toString(36)}`,
        equipmentId: eq.id,
        assetCode: eq.assetCode,
        equipmentName: eq.name,
        department,
        borrowerName: borrowerName.trim(),
        borrowerPhone: borrowerPhone.trim() || undefined,
        purpose: purpose.trim() || undefined,
        borrowDate,
        dueDate,
        returnCondition: 'none',
        status: 'active',
        ownerId,
      });
      setCreateOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!returning) return;
    setSubmitting(true);
    try {
      await onReturnBorrow(
        returning.id,
        returning.equipmentId,
        returnDate,
        returnCondition,
        returnNotes.trim()
      );
      setReturning(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F2942]">
            ระบบยืม-คืนเครื่องมือแพทย์ส่วนกลาง
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            พร้อมให้ยืม {readyDevices.length} เครื่อง · กำลังยืม {activeList.length} รายการ · เกินกำหนดคืน {overdueList.length} รายการ
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          บันทึกการยืมใหม่
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start w-fit">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'active' ? 'bg-white text-[#0F2942] shadow-xs' : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          กำลังยืมอยู่ ({activeList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('overdue')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'overdue' ? 'bg-white text-[#B91C1C] shadow-xs' : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          เกินกำหนดคืน ({overdueList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('returned')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'returned' ? 'bg-white text-[#0F2942] shadow-xs' : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          ประวัติคืนแล้ว ({returnedList.length})
        </button>
      </div>

      {displayList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-medium text-[#0F2942]">ไม่มีรายการยืม-คืนในหมวดนี้</p>
          <p className="text-sm text-slate-500 mt-1">
            เครื่องมือแพทย์ส่วนกลางที่พร้อมใช้งานสามารถเบิกยืมได้ทันที
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600 whitespace-nowrap">
                <th className="py-3 px-4">เครื่องมือแพทย์</th>
                <th className="py-3 px-4">หน่วยงานผู้ยืม / ผู้เบิก</th>
                <th className="py-3 px-4">วันที่ยืม</th>
                <th className="py-3 px-4">กำหนดคืน / วันที่คืน</th>
                <th className="py-3 px-4">สถานะ / สภาพคืน</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {displayList.map((rec) => {
                const overdue = isBorrowOverdue(rec);
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 max-w-[230px]">
                      <div className="font-medium text-[#0F2942] truncate">{rec.equipmentName}</div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                        {rec.assetCode}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div className="font-medium text-[#0F2942]">{rec.department}</div>
                      <div className="mt-0.5">
                        {rec.borrowerName}
                        {rec.borrowerPhone ? ` (โทร ${rec.borrowerPhone})` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {formatThaiDate(rec.borrowDate)}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                      <div className={overdue ? 'text-[#B91C1C] font-medium inline-flex items-center gap-1' : 'text-slate-600'}>
                        {overdue && <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                        {formatThaiDate(rec.dueDate)}
                      </div>
                      {rec.returnDate && (
                        <div className="text-slate-500 mt-0.5">คืนจริง {formatThaiDate(rec.returnDate)}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      {rec.status === 'returned' ? (
                        <span className={rec.returnCondition === 'damaged' ? 'text-[#B91C1C]' : 'text-[#15803D]'}>
                          {RETURN_CONDITION_LABELS[rec.returnCondition]}
                        </span>
                      ) : overdue ? (
                        <span className="text-[#B91C1C]">เกินกำหนดคืน</span>
                      ) : (
                        <span className="text-[#0369A1]">กำลังยืมใช้งาน</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {rec.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReturning(rec);
                            setReturnDate(getTodayIso());
                            setReturnCondition('normal');
                            setReturnNotes('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0B6E6E] border border-[#0B6E6E]/35 rounded-md hover:bg-[#0B6E6E]/8 cursor-pointer"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          รับคืนเครื่อง
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">เสร็จสิ้น</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* New Borrow Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="borrow-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="borrow-modal-title" className="text-lg font-semibold text-[#0F2942]">
                บันทึกการเบิกยืมเครื่องมือแพทย์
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
                <label htmlFor="brw-eq" className="block text-xs font-medium text-slate-700 mb-1">
                  เครื่องมือแพทย์ที่พร้อมยืม *
                </label>
                <select
                  id="brw-eq"
                  value={selectedEqId}
                  onChange={(e) => setSelectedEqId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                >
                  <option value="">-- เลือกเครื่องมือที่พร้อมใช้งาน --</option>
                  {readyDevices.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.assetCode} — {eq.name} {eq.isPoolDevice ? '(คลังกลาง)' : ''}
                    </option>
                  ))}
                </select>
                {errors.equipmentId && <p className="text-xs text-[#B91C1C] mt-1">{errors.equipmentId}</p>}
              </div>

              <div>
                <label htmlFor="brw-dept" className="block text-xs font-medium text-slate-700 mb-1">
                  หน่วยงาน / หอผู้ป่วยผู้ยืม *
                </label>
                <select
                  id="brw-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                >
                  {SURIN_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="brw-name" className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อผู้เบิก / ผู้รับมอบ *
                  </label>
                  <input
                    id="brw-name"
                    type="text"
                    value={borrowerName}
                    onChange={(e) => setBorrowerName(e.target.value)}
                    placeholder="เช่น พว.สุดารัตน์ บุญมี"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.borrowerName && <p className="text-xs text-[#B91C1C] mt-1">{errors.borrowerName}</p>}
                </div>
                <div>
                  <label htmlFor="brw-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์ติดต่อภายใน
                  </label>
                  <input
                    id="brw-phone"
                    type="text"
                    value={borrowerPhone}
                    onChange={(e) => setBorrowerPhone(e.target.value)}
                    placeholder="เช่น 4211"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
                <div>
                  <label htmlFor="brw-date" className="block text-xs font-medium text-slate-700 mb-1">
                    วันที่ยืม *
                  </label>
                  <input
                    id="brw-date"
                    type="date"
                    value={borrowDate}
                    onChange={(e) => setBorrowDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                </div>
                <div>
                  <label htmlFor="brw-due" className="block text-xs font-medium text-slate-700 mb-1">
                    กำหนดวันคืน *
                  </label>
                  <input
                    id="brw-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                  />
                  {errors.dueDate && <p className="text-xs text-[#B91C1C] mt-1">{errors.dueDate}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="brw-purpose" className="block text-xs font-medium text-slate-700 mb-1">
                  วัตถุประสงค์การใช้งาน
                </label>
                <input
                  id="brw-purpose"
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="เช่น ใช้เฝ้าระวังผู้ป่วยหลังผ่าตัด หรือทดแทนเครื่องที่ส่งซ่อม"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                />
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
                  {submitting ? 'กำลังบันทึก...' : 'ยืนยันการยืมเครื่อง'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returning && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="return-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="return-modal-title" className="text-lg font-semibold text-[#0F2942]">
                ตรวจรับคืนเครื่องมือแพทย์
              </h2>
              <button
                type="button"
                onClick={() => setReturning(null)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
              <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="font-mono text-slate-500">{returning.assetCode}</div>
                <div className="font-medium text-[#0F2942] mt-0.5">{returning.equipmentName}</div>
                <div className="text-slate-600 mt-0.5">
                  ยืมโดย {returning.borrowerName} ({returning.department})
                </div>
              </div>
              <div>
                <label htmlFor="ret-date" className="block text-xs font-medium text-slate-700 mb-1">
                  วันที่รับคืนจริง
                </label>
                <input
                  id="ret-date"
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
                />
              </div>
              <div>
                <label htmlFor="ret-cond" className="block text-xs font-medium text-slate-700 mb-1">
                  สภาพเครื่องมือเมื่อรับคืน
                </label>
                <select
                  id="ret-cond"
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as ReturnCondition)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
                >
                  <option value="normal">สภาพปกติ พร้อมใช้งานต่อ</option>
                  <option value="damaged">ชำรุด (เปลี่ยนสถานะเป็นส่งซ่อม)</option>
                </select>
              </div>
              <div>
                <label htmlFor="ret-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  หมายเหตุการตรวจรับ
                </label>
                <textarea
                  id="ret-notes"
                  rows={2}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="อุปกรณ์ประกอบครบถ้วน ทำความสะอาดเรียบร้อย"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReturning(null)}
                  className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting ? 'กำลังบันทึก...' : 'ยืนยันรับคืนเครื่อง'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
