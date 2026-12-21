import { Database, LogIn, LogOut, ShieldCheck, Upload } from 'lucide-react';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL, CENTER_NAME, HOSPITAL_NAME } from '../constants/thai';
import { isBootstrappedAdmin } from '../lib/firebase';

interface SettingsViewProps {
  user: User | null;
  isSeeded: boolean;
  seeding: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSeedFirestore: () => void;
}

const AVATAR_SRC = '/src/assets/images/biomed_engineer_avatar_1797834228298.jpg';

const COLLECTIONS = [
  { name: 'equipment', desc: 'ทะเบียนครุภัณฑ์และเครื่องมือแพทย์ พร้อมวันครบกำหนดสอบเทียบและสถานะ' },
  { name: 'calibrations', desc: 'ประวัติสอบเทียบทั้งภายใน (PM + ค่าการวัด) และส่งสอบเทียบภายนอก (ISO/IEC 17025)' },
  { name: 'borrows', desc: 'รายการยืม-คืนเครื่องมือส่วนกลาง ติดตามวันครบกำหนดและสภาพรับคืน' },
  { name: 'repairs', desc: 'ใบแจ้งซ่อม การวินิจฉัย ช่างผู้รับผิดชอบ อะไหล่ และค่าใช้จ่าย' },
  { name: 'users / private', desc: 'โปรไฟล์บุคลากรแบบแยกข้อมูลส่วนบุคคล (PII Isolation) ตามมาตรฐานความปลอดภัย' },
  { name: 'admins / settings', desc: 'รายชื่อผู้ดูแลระบบและตัวบันทึกสถานะการนำเข้าข้อมูลเริ่มต้น' },
];

export function SettingsView({
  user,
  isSeeded,
  seeding,
  onSignIn,
  onSignOut,
  onSeedFirestore,
}: SettingsViewProps) {
  const admin = isBootstrappedAdmin(user);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F2942]">บัญชีผู้ใช้และการตั้งค่าฐานข้อมูล</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          เชื่อมต่อระบบฐานข้อมูล Cloud Firestore สำหรับ{CENTER_NAME} {HOSPITAL_NAME}
        </p>
      </div>

      {/* Account Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src={user?.photoURL || AVATAR_SRC}
            alt={user?.displayName || 'ผู้ใช้งานศูนย์เครื่องมือแพทย์'}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div>
            <h2 className="text-base font-semibold text-[#0F2942]">
              {user ? user.displayName || user.email : 'โหมดสาธิต (ยังไม่เข้าสู่ระบบ Google)'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {user
                ? `${user.email} · ${admin ? 'ผู้ดูแลระบบศูนย์เครื่องมือแพทย์' : 'เจ้าหน้าที่โรงพยาบาล'}`
                : 'ข้อมูลตัวอย่างทำงานบนหน้าจอทันที เข้าสู่ระบบด้วย Google เพื่อบันทึกและซิงค์ขึ้น Firebase Firestore'}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              ออกจากระบบ
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              เข้าสู่ระบบด้วย Google
            </button>
          )}
        </div>
      </section>

      {/* Firestore Seed Action */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-[#0B6E6E] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="text-base font-semibold text-[#0F2942]">
              นำเข้าข้อมูลตัวอย่างโรงพยาบาลสุรินทร์สู่ Firestore
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              สร้างทะเบียนเครื่องมือแพทย์ 10 เครื่อง, ประวัติสอบเทียบภายในและภายนอก 6 รายการ, ประวัติยืม-คืน 3 รายการ และใบแจ้งซ่อม 3 รายการ เพื่อเริ่มทดลองใช้งานบนฐานข้อมูลจริงได้ทันที (ระบบจำกัดให้กดนำเข้าได้ครั้งเดียวเพื่อป้องกันข้อมูลซ้ำ)
            </p>
            <div className="mt-4">
              {!user ? (
                <p className="text-xs text-[#B45309]">
                  กรุณาเข้าสู่ระบบด้วยบัญชี Google ด้านบนก่อนนำเข้าข้อมูลสู่ฐานข้อมูลจริง
                </p>
              ) : isSeeded ? (
                <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  นำเข้าข้อมูลตัวอย่างเข้าสู่บัญชีนี้เรียบร้อยแล้ว
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onSeedFirestore}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {seeding ? 'กำลังนำเข้าข้อมูล...' : 'นำเข้าข้อมูลตัวอย่างเข้า Firestore'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Schema Overview */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F2942]">
            โครงสร้างฐานข้อมูล Firestore ที่ใช้งาน
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ออกแบบตามมาตรการความปลอดภัย Zero-Trust แยกข้อมูลส่วนบุคคล และล็อกสถานะงานที่ปิดแล้ว · บัญชีผู้ดูแลระบบเริ่มต้น: {ADMIN_EMAIL}
          </p>
        </div>
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {COLLECTIONS.map((col) => (
            <li key={col.name} className="py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm">
              <span className="font-mono text-xs font-medium text-[#0B6E6E] sm:w-44 shrink-0">
                /{col.name}
              </span>
              <span className="text-slate-600 text-xs">{col.desc}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
