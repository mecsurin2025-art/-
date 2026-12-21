import { useState, type FormEvent } from 'react';
import { CalendarClock, QrCode, Repeat2, Search, Wrench } from 'lucide-react';
import { EQUIPMENT_STATUS_META, RISK_LABELS } from '../constants/thai';
import type { Equipment } from '../types/medical';
import { formatThaiDate } from '../utils/medicalLogic';
import { QrCodeView } from './QrCodeView';

interface ScannerViewProps {
  equipment: Equipment[];
  onSelectDetail: (item: Equipment) => void;
  onCalibrate: (item: Equipment) => void;
  onBorrow: (item: Equipment) => void;
  onRepair: (item: Equipment) => void;
}

export function ScannerView({
  equipment,
  onSelectDetail,
  onCalibrate,
  onBorrow,
  onRepair,
}: ScannerViewProps) {
  const [query, setQuery] = useState('');
  const [matched, setMatched] = useState<Equipment | null>(equipment[0] ?? null);
  const [notFound, setNotFound] = useState(false);

  const handleLookup = (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;
    const found = equipment.find(
      (e) =>
        e.assetCode.toLowerCase() === q ||
        e.serialNumber.toLowerCase() === q ||
        e.assetCode.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q)
    );
    if (found) {
      setMatched(found);
      setNotFound(false);
    } else {
      setMatched(null);
      setNotFound(true);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleLookup(query);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F2942]">
          สแกน / ค้นหาเครื่องมือด่วนด้วย QR
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          รองรับการใช้งานภาคสนามบนมือถือหรือเครื่องยิงบาร์โค้ด กรอกรหัสครุภัณฑ์หรือแตะป้ายตัวอย่างเพื่อดำเนินการทันที
        </p>
      </div>

      {/* Scanner Input Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <QrCode
            className="w-5 h-5 text-[#0B6E6E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="รหัสครุภัณฑ์หรือหมายเลขเครื่อง"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ยิงบาร์โค้ด หรือพิมพ์รหัส เช่น MEC-SRN-66001"
            className="w-full pl-11 pr-4 py-3 text-base border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B6E6E]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0B6E6E] hover:bg-[#085555] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          ค้นหาเครื่องมือ
        </button>
      </form>

      {notFound && (
        <div className="bg-red-50 border border-red-200 text-[#B91C1C] rounded-xl p-4 text-sm">
          ไม่พบเครื่องมือแพทย์ที่ตรงกับรหัส “{query}” กรุณาตรวจสอบรหัสครุภัณฑ์อีกครั้ง
        </div>
      )}

      {matched && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row gap-6 items-start">
          <QrCodeView value={matched.assetCode} size={136} label={`QR ${matched.assetCode}`} />
          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <div className="text-xs font-mono tabular-nums text-slate-500">
                {matched.assetCode} · S/N {matched.serialNumber}
              </div>
              <h2 className="text-xl font-semibold text-[#0F2942] mt-0.5">{matched.name}</h2>
              <div className="text-sm text-slate-600 mt-1 flex flex-wrap items-center gap-x-2">
                <span>{matched.brand} {matched.model}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${EQUIPMENT_STATUS_META[matched.status].colorClass}`}>
                  {EQUIPMENT_STATUS_META[matched.status].label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{RISK_LABELS[matched.riskLevel]}</span>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
              <div>หน่วยงานประจำ: <span className="font-medium text-[#0F2942]">{matched.department}</span></div>
              <div>
                ครบกำหนดสอบเทียบถัดไป:{' '}
                <span className="font-mono tabular-nums font-medium text-[#0F2942]">
                  {formatThaiDate(matched.nextCalibrationDate, true)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onCalibrate(matched)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg cursor-pointer"
              >
                <CalendarClock className="w-4 h-4" aria-hidden="true" />
                บันทึกสอบเทียบ/PM
              </button>
              {matched.status === 'ready' && (
                <button
                  type="button"
                  onClick={() => onBorrow(matched)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#0F2942] bg-white border border-slate-300 hover:border-[#0B6E6E] rounded-lg cursor-pointer"
                >
                  <Repeat2 className="w-4 h-4" aria-hidden="true" />
                  เบิกยืมเครื่อง
                </button>
              )}
              <button
                type="button"
                onClick={() => onRepair(matched)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <Wrench className="w-4 h-4" aria-hidden="true" />
                แจ้งซ่อมด่วน
              </button>
              <button
                type="button"
                onClick={() => onSelectDetail(matched)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:underline cursor-pointer"
              >
                ดูประวัติทั้งหมด
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Sample quick-tap QR labels for field testing */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#0F2942]">
          แตะเพื่อจำลองการสแกนป้าย QR ตัวอย่าง
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {equipment.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setQuery(item.assetCode);
                setMatched(item);
                setNotFound(false);
              }}
              className="bg-white border border-slate-200 hover:border-[#0B6E6E] rounded-xl p-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <QrCodeView value={item.assetCode} size={56} label={item.assetCode} />
              <div className="min-w-0">
                <div className="text-xs font-mono tabular-nums font-medium text-[#0B6E6E]">
                  {item.assetCode}
                </div>
                <div className="text-xs font-medium text-[#0F2942] truncate mt-0.5">
                  {item.name}
                </div>
                <div className={`text-[11px] mt-0.5 ${EQUIPMENT_STATUS_META[item.status].colorClass}`}>
                  {EQUIPMENT_STATUS_META[item.status].label}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
