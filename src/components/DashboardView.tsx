import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Plus,
  QrCode,
  Repeat2,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  REPAIR_STATUS_META,
  REPAIR_URGENCY_META,
} from '../constants/thai';
import type {
  ActiveTab,
  BorrowRecord,
  CalibrationRecord,
  Equipment,
  RepairTicket,
} from '../types/medical';
import {
  computeDashboardMetrics,
  formatThaiCurrency,
  formatThaiDate,
  isBorrowOverdue,
} from '../utils/medicalLogic';

interface DashboardViewProps {
  equipment: Equipment[];
  calibrations: CalibrationRecord[];
  borrows: BorrowRecord[];
  repairs: RepairTicket[];
  onNavigate: (tab: ActiveTab) => void;
  onAddEquipment: () => void;
  onOpenCalibrationFor: (item: Equipment) => void;
  onSelectEquipment: (item: Equipment) => void;
  onQuickRepair: () => void;
  onQuickBorrow: () => void;
}

const LAB_BANNER_SRC = '/src/assets/images/surin_biomed_lab_1797834227933.jpg';

export function DashboardView({
  equipment,
  calibrations,
  borrows,
  repairs,
  onNavigate,
  onAddEquipment,
  onOpenCalibrationFor,
  onSelectEquipment,
  onQuickRepair,
  onQuickBorrow,
}: DashboardViewProps) {
  const metrics = computeDashboardMetrics(equipment, calibrations, borrows, repairs);
  const activeBorrows = borrows.filter((b) => b.status === 'active').slice(0, 4);
  const recentRepairs = repairs.filter((r) => r.status !== 'closed').slice(0, 4);

  const kpiItems = [
    {
      label: 'เครื่องมือทั้งหมด',
      value: metrics.totalEquipment,
      sub: `มูลค่ารวม ${formatThaiCurrency(metrics.totalAssetValue)}`,
      tone: 'text-[#0F2942]',
      action: () => onNavigate('equipment'),
    },
    {
      label: 'พร้อมใช้งาน',
      value: metrics.readyCount,
      sub: `${metrics.totalEquipment ? Math.round((metrics.readyCount / metrics.totalEquipment) * 100) : 0}% ของทั้งหมด`,
      tone: 'text-[#15803D]',
      action: () => onNavigate('equipment'),
    },
    {
      label: 'กำลังถูกยืม',
      value: metrics.activeBorrowsCount,
      sub:
        metrics.overdueBorrowsCount > 0
          ? `เกินกำหนดคืน ${metrics.overdueBorrowsCount} รายการ`
          : 'ไม่มีรายการเกินกำหนด',
      tone: metrics.overdueBorrowsCount > 0 ? 'text-[#B91C1C]' : 'text-[#0369A1]',
      action: () => onNavigate('borrow'),
    },
    {
      label: 'รอซ่อม / ดำเนินการ',
      value: metrics.openRepairsCount,
      sub: `เครื่องมือส่งซ่อม ${metrics.repairCount} เครื่อง`,
      tone: metrics.openRepairsCount > 0 ? 'text-[#B45309]' : 'text-[#0F2942]',
      action: () => onNavigate('repair'),
    },
    {
      label: 'สอบเทียบเกินกำหนด',
      value: metrics.calibrationOverdueCount,
      sub: `ครบกำหนดใน 30 วัน ${metrics.calibrationDueSoonCount} เครื่อง`,
      tone: metrics.calibrationOverdueCount > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]',
      action: () => onNavigate('calibration'),
    },
    {
      label: 'ประวัติสอบเทียบสะสม',
      value: calibrations.length,
      sub: `ภายใน ${metrics.inhouseCalCount} · ภายนอก ${metrics.externalCalCount}`,
      tone: 'text-[#0B6E6E]',
      action: () => onNavigate('calibration'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner with measured scrim and single focal primary CTA */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0F2942] min-h-[196px] flex items-end">
        <img
          src={LAB_BANNER_SRC}
          alt="ห้องปฏิบัติการสอบเทียบและบำรุงรักษา ศูนย์เครื่องมือแพทย์ โรงพยาบาลสุรินทร์"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F2942]/92 via-[#0F2942]/75 to-[#0F2942]/30"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full p-6 md:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium tracking-wide text-teal-200">
              โรงพยาบาลสุรินทร์ · งานบริหารจัดการครุภัณฑ์ทางการแพทย์
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold text-white leading-tight [text-wrap:balance]">
              ภาพรวมศูนย์เครื่องมือแพทย์และการสอบเทียบ
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-xl">
              ติดตามสถานะเครื่องมือพร้อมใช้งาน แผนสอบเทียบภายใน (PM) และส่งสอบเทียบภายนอก ISO/IEC 17025 รวมถึงงานยืม-คืนและแจ้งซ่อมได้จากที่เดียว
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onAddEquipment}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B6E6E] hover:bg-[#085555] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              ลงทะเบียนเครื่องมือใหม่
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/12 hover:bg-white/20 text-white border border-white/25 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              ค้นหาด้วย QR
            </button>
          </div>
        </div>
      </section>

      {/* Flat Hairline 6-Column KPI Grid */}
      <section
        aria-label="สรุปตัวชี้วัดศูนย์เครื่องมือแพทย์"
        className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden"
      >
        {kpiItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="bg-white hover:bg-slate-50 p-4 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B6E6E]"
          >
            <div className="text-xs text-slate-600 mb-1.5">{item.label}</div>
            <div className={`text-2xl font-semibold font-mono tabular-nums ${item.tone}`}>
              {item.value}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">{item.sub}</div>
          </button>
        ))}
      </section>

      {/* Quick Action Bar */}
      <section className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-medium text-slate-500 mr-1">ดำเนินการด่วน:</span>
        <button
          type="button"
          onClick={onQuickBorrow}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:border-[#0B6E6E] hover:text-[#0B6E6E] text-sm text-[#0F2942] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Repeat2 className="w-4 h-4" aria-hidden="true" />
          บันทึกยืม-คืนเครื่องมือ
        </button>
        <button
          type="button"
          onClick={onQuickRepair}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:border-[#0B6E6E] hover:text-[#0B6E6E] text-sm text-[#0F2942] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Wrench className="w-4 h-4" aria-hidden="true" />
          แจ้งซ่อมเครื่องมือชำรุด
        </button>
        <button
          type="button"
          onClick={() => onNavigate('calibration')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:border-[#0B6E6E] hover:text-[#0B6E6E] text-sm text-[#0F2942] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <CalendarClock className="w-4 h-4" aria-hidden="true" />
          จัดการแผนสอบเทียบ / PM
        </button>
      </section>

      {/* Main 2-column Analytics & Urgent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F2942]">
                ความพร้อมใช้เครื่องมือแยกตามหน่วยงาน
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                เปรียบเทียบจำนวนเครื่องมือพร้อมใช้งานกับเครื่องมือที่ต้องตรวจสอบหรือส่งซ่อม
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0B6E6E]" aria-hidden="true" />
                พร้อมใช้
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0369A1]" aria-hidden="true" />
                กำลังยืม
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" aria-hidden="true" />
                ซ่อม/สอบเทียบ
              </span>
            </div>
          </div>
          {metrics.departmentBreakdown.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex items-center justify-center text-sm text-slate-500">
              ยังไม่มีข้อมูลเครื่องมือแพทย์สำหรับแสดงกราฟ
            </div>
          ) : (
            <div className="flex-1 min-h-[260px] w-full">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={metrics.departmentBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    domain={[0, 'dataMax']}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="department"
                    width={136}
                    tick={{ fontSize: 12, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      `${val} เครื่อง`,
                      name === 'ready'
                        ? 'พร้อมใช้งาน'
                        : name === 'borrowed'
                        ? 'กำลังถูกยืม'
                        : 'ซ่อม/สอบเทียบ',
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="ready" stackId="a" fill="#0B6E6E" barSize={20} />
                  <Bar dataKey="borrowed" stackId="a" fill="#0369A1" barSize={20} />
                  <Bar dataKey="issues" stackId="a" fill="#D97706" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F2942]">
                แจ้งเตือนสอบเทียบเร่งด่วน
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รายการที่เกินกำหนดหรือครบกำหนดภายใน 30 วัน
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calibration')}
              className="text-xs font-medium text-[#0B6E6E] hover:text-[#085555] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              ดูทั้งหมด
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {metrics.urgentEquipment.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#15803D] mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0F2942]">ทุกเครื่องมืออยู่ในรอบสอบเทียบปกติ</p>
              <p className="text-xs text-slate-500 mt-1">ไม่มีเครื่องมือเกินกำหนดภายใน 30 วันนี้</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 flex-1">
              {metrics.urgentEquipment.slice(0, 5).map(({ equipment: item, state, days }) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectEquipment(item)}
                      className="text-sm font-medium text-[#0F2942] hover:text-[#0B6E6E] text-left truncate block w-full cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      <span className="font-mono tabular-nums">{item.assetCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>ครบกำหนด {formatThaiDate(item.nextCalibrationDate)}</span>
                    </div>
                    <div
                      className={`text-xs mt-1 inline-flex items-center gap-1 font-medium ${
                        state === 'overdue' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {state === 'overdue'
                        ? `เกินกำหนด ${Math.abs(days)} วัน`
                        : `เหลือเวลาอีก ${days} วัน`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCalibrationFor(item)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0B6E6E] hover:bg-[#0B6E6E]/8 border border-[#0B6E6E]/30 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    บันทึกสอบเทียบ
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom 2-column operational feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-[#0F2942]">รายการยืมเครื่องมือที่กำลังใช้งาน</h2>
            <button
              type="button"
              onClick={() => onNavigate('borrow')}
              className="text-xs font-medium text-[#0B6E6E] hover:text-[#085555] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              จัดการยืม-คืน
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {activeBorrows.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">ไม่มีเครื่องมือที่ถูกยืมอยู่ในขณะนี้</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activeBorrows.map((borrow) => {
                const overdue = isBorrowOverdue(borrow);
                return (
                  <li key={borrow.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#0F2942] truncate">
                        {borrow.equipmentName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                        <span className="font-mono tabular-nums">{borrow.assetCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{borrow.department}</span>
                        <span aria-hidden="true">·</span>
                        <span>{borrow.borrowerName}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-medium ${
                          overdue ? 'text-[#B91C1C]' : 'text-[#0369A1]'
                        }`}
                      >
                        {overdue ? 'เกินกำหนดคืน' : 'กำลังยืม'}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                        คืน {formatThaiDate(borrow.dueDate)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-[#0F2942]">ใบแจ้งซ่อมที่รอดำเนินการ</h2>
            <button
              type="button"
              onClick={() => onNavigate('repair')}
              className="text-xs font-medium text-[#0B6E6E] hover:text-[#085555] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              ดูงานซ่อมทั้งหมด
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {recentRepairs.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">ไม่มีใบแจ้งซ่อมค้างดำเนินการ</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentRepairs.map((ticket) => (
                <li key={ticket.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0F2942] truncate">
                      {ticket.equipmentName}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 truncate">{ticket.symptom}</div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      <span className="font-mono tabular-nums">{ticket.assetCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className={REPAIR_URGENCY_META[ticket.urgency].colorClass}>
                        {REPAIR_URGENCY_META[ticket.urgency].label}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-xs font-medium ${REPAIR_STATUS_META[ticket.status].colorClass}`}>
                      {REPAIR_STATUS_META[ticket.status].label}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {formatThaiDate(ticket.reportedDate)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
