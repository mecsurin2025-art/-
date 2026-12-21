import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  EQUIPMENT_STATUS_META,
  RISK_LABELS,
  SURIN_DEPARTMENTS,
} from '../constants/thai';
import type { Equipment, EquipmentStatus, RiskLevel } from '../types/medical';
import {
  formatThaiDate,
  getCalibrationDueState,
} from '../utils/medicalLogic';

interface EquipmentViewProps {
  equipment: Equipment[];
  onAdd: () => void;
  onSelect: (item: Equipment) => void;
}

export function EquipmentView({ equipment, onAdd, onSelect }: EquipmentViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EquipmentStatus>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [poolOnly, setPoolOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (deptFilter !== 'all' && item.department !== deptFilter) return false;
      if (riskFilter !== 'all' && item.riskLevel !== riskFilter) return false;
      if (poolOnly && !item.isPoolDevice) return false;
      if (q) {
        const hay = `${item.assetCode} ${item.serialNumber} ${item.name} ${item.brand} ${item.model} ${item.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [equipment, search, statusFilter, deptFilter, riskFilter, poolOnly]);

  const handleExportCsv = () => {
    const headers = [
      'รหัสครุภัณฑ์',
      'S/N',
      'ชื่อเครื่องมือ',
      'ยี่ห้อ',
      'รุ่น',
      'ประเภท',
      'ความเสี่ยง',
      'หน่วยงาน',
      'สถานะ',
      'ครบกำหนดสอบเทียบ',
      'ราคาจัดซื้อ',
    ];
    const rows = filtered.map((e) => [
      e.assetCode,
      e.serialNumber,
      e.name,
      e.brand,
      e.model,
      CATEGORY_LABELS[e.category],
      RISK_LABELS[e.riskLevel],
      e.department,
      EQUIPMENT_STATUS_META[e.status].label,
      e.nextCalibrationDate,
      String(e.purchasePrice),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'surin-medical-equipment.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F2942]">ทะเบียนเครื่องมือแพทย์</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            รายการครุภัณฑ์ทั้งหมด {equipment.length} เครื่อง · แสดงผล {filtered.length} เครื่อง
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0F2942] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            ส่งออก CSV
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            ลงทะเบียนเครื่องมือ
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="ค้นหาเครื่องมือแพทย์"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาด้วยรหัสครุภัณฑ์, S/N, ชื่อเครื่อง, ยี่ห้อ หรือหน่วยงาน..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B6E6E]"
            />
          </div>
          <select
            aria-label="กรองตามหน่วยงาน"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E] lg:max-w-[230px]"
          >
            <option value="all">ทุกหน่วยงาน / หอผู้ป่วย</option>
            {SURIN_DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            aria-label="กรองตามความเสี่ยง"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'all' | RiskLevel)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B6E6E]"
          >
            <option value="all">ทุกระดับความเสี่ยง</option>
            {Object.entries(RISK_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="มุมมองตาราง"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#0F2942] shadow-xs' : 'text-slate-500 hover:text-[#0F2942]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="มุมมองการ์ด"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-[#0F2942] shadow-xs' : 'text-slate-500 hover:text-[#0F2942]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([
              ['all', 'ทั้งหมด'],
              ['ready', 'พร้อมใช้งาน'],
              ['borrowed', 'ถูกยืม'],
              ['repair', 'ส่งซ่อม'],
              ['calibration', 'สอบเทียบ'],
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
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={poolOnly}
              onChange={(e) => setPoolOnly(e.target.checked)}
              className="w-4 h-4 accent-[#0B6E6E]"
            />
            แสดงเฉพาะเครื่องมือส่วนกลาง (ยืม-คืนได้)
          </label>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-medium text-[#0F2942]">ไม่พบเครื่องมือแพทย์ที่ตรงกับเงื่อนไข</p>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            ลองปรับคำค้นหา ตัวกรอง หรือลงทะเบียนเครื่องมือแพทย์ใหม่เข้าสู่ระบบ
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B6E6E] text-white text-sm font-medium rounded-lg hover:bg-[#085555] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            ลงทะเบียนเครื่องมือเครื่องแรก
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600 whitespace-nowrap">
                <th className="py-3 px-4">รหัสครุภัณฑ์</th>
                <th className="py-3 px-4">ชื่อเครื่องมือ / รุ่น</th>
                <th className="py-3 px-4">หน่วยงาน</th>
                <th className="py-3 px-4">ความเสี่ยง</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4">ครบกำหนดสอบเทียบ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((item) => {
                const dueState = getCalibrationDueState(item.nextCalibrationDate);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#0F2942] whitespace-nowrap">
                      {item.assetCode}
                    </td>
                    <td className="py-3 px-4 max-w-[280px]">
                      <div className="font-medium text-[#0F2942] truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {item.brand} {item.model} · S/N {item.serialNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                      {item.department}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap text-slate-700">
                      {RISK_LABELS[item.riskLevel]}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span className={EQUIPMENT_STATUS_META[item.status].colorClass}>
                        {EQUIPMENT_STATUS_META[item.status].label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          dueState === 'overdue'
                            ? 'text-[#B91C1C] font-medium inline-flex items-center gap-1'
                            : dueState === 'due_soon'
                            ? 'text-[#B45309] font-medium'
                            : 'text-slate-600'
                        }
                      >
                        {dueState === 'overdue' && (
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {formatThaiDate(item.nextCalibrationDate)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="text-xs font-medium text-[#0B6E6E] hover:text-[#085555] hover:underline cursor-pointer"
                      >
                        ดูรายละเอียด / QR
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const dueState = getCalibrationDueState(item.nextCalibrationDate);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className="bg-white border border-slate-200 hover:border-[#0B6E6E] rounded-xl p-4 text-left transition-colors cursor-pointer flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-slate-500">{item.assetCode}</span>
                  <span className={`font-medium ${EQUIPMENT_STATUS_META[item.status].colorClass}`}>
                    {EQUIPMENT_STATUS_META[item.status].label}
                  </span>
                </div>
                <div className="font-medium text-[#0F2942] leading-snug">{item.name}</div>
                <div className="text-xs text-slate-500">
                  {item.brand} {item.model} · {RISK_LABELS[item.riskLevel]}
                </div>
                <div className="text-xs text-slate-600 mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="truncate">{item.department}</span>
                  <span
                    className={`tabular-nums shrink-0 ${
                      dueState === 'overdue'
                        ? 'text-[#B91C1C] font-medium'
                        : dueState === 'due_soon'
                        ? 'text-[#B45309] font-medium'
                        : 'text-slate-500'
                    }`}
                  >
                    {formatThaiDate(item.nextCalibrationDate)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
