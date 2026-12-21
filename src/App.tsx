import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  CalendarClock,
  ClipboardList,
  LogIn,
  Menu,
  QrCode,
  Repeat2,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { BorrowView } from './components/BorrowView';
import { CalibrationView } from './components/CalibrationView';
import { DashboardView } from './components/DashboardView';
import { EquipmentDetailDrawer } from './components/EquipmentDetailDrawer';
import { EquipmentModal } from './components/EquipmentModal';
import { EquipmentView } from './components/EquipmentView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RepairView } from './components/RepairView';
import { ScannerView } from './components/ScannerView';
import { SettingsView } from './components/SettingsView';
import { CENTER_NAME, HOSPITAL_NAME } from './constants/thai';
import { buildSeedData } from './data/seedData';
import {
  auth,
  createBorrowDoc,
  createCalibrationDoc,
  createRepairDoc,
  fetchWorkspaceData,
  removeEquipmentDoc,
  returnBorrowDoc,
  saveEquipmentDoc,
  seedSurinDemoDataToFirestore,
  signInWithGoogleHospital,
  signOutHospital,
  testConnection,
  updateCalibrationDoc,
  updateRepairDoc,
} from './lib/firebase';
import type {
  ActiveTab,
  BorrowRecord,
  CalibrationRecord,
  Equipment,
  RepairTicket,
  ReturnCondition,
} from './types/medical';

const AVATAR_SRC = '/src/assets/images/biomed_engineer_avatar_1797834228298.jpg';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: typeof Activity }> = [
  { id: 'dashboard', label: 'ภาพรวมศูนย์ฯ', shortLabel: 'ภาพรวม', icon: Activity },
  { id: 'equipment', label: 'ทะเบียนเครื่องมือ', shortLabel: 'ครุภัณฑ์', icon: ClipboardList },
  { id: 'calibration', label: 'สอบเทียบ & PM', shortLabel: 'สอบเทียบ', icon: CalendarClock },
  { id: 'borrow', label: 'ยืม-คืนเครื่องมือ', shortLabel: 'ยืม-คืน', icon: Repeat2 },
  { id: 'repair', label: 'แจ้งซ่อม / บำรุงรักษา', shortLabel: 'แจ้งซ่อม', icon: Wrench },
  { id: 'scanner', label: 'สแกน QR ค้นหาด่วน', shortLabel: 'สแกน QR', icon: QrCode },
  { id: 'settings', label: 'บัญชี & ฐานข้อมูล', shortLabel: 'ตั้งค่า', icon: Settings },
];

const DEMO_OWNER_ID = 'demo-surin-mec';

export function AppShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth & Sync state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [isSeeded, setIsSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Domain state (initialized immediately with authentic Surin Hospital preview data)
  const initialDemo = buildSeedData(DEMO_OWNER_ID);
  const [equipment, setEquipment] = useState<Equipment[]>(initialDemo.equipment);
  const [calibrations, setCalibrations] = useState<CalibrationRecord[]>(initialDemo.calibrations);
  const [borrows, setBorrows] = useState<BorrowRecord[]>(initialDemo.borrows);
  const [repairs, setRepairs] = useState<RepairTicket[]>(initialDemo.repairs);

  // Modals & Drawers
  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [editingEq, setEditingEq] = useState<Equipment | null>(null);
  const [detailEq, setDetailEq] = useState<Equipment | null>(null);
  const [calTargetEq, setCalTargetEq] = useState<Equipment | null>(null);
  const [borrowTargetEq, setBorrowTargetEq] = useState<Equipment | null>(null);
  const [autoOpenBorrow, setAutoOpenBorrow] = useState(false);
  const [repairTargetEq, setRepairTargetEq] = useState<Equipment | null>(null);
  const [autoOpenRepair, setAutoOpenRepair] = useState(false);

  // Quiet toast banner
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const loadLiveFirestore = useCallback(
    async (signedInUser: User) => {
      setLoadingData(true);
      try {
        const data = await fetchWorkspaceData(signedInUser);
        setEquipment(data.equipment);
        setCalibrations(data.calibrations);
        setBorrows(data.borrows);
        setRepairs(data.repairs);
        setIsSeeded(data.isSeeded);
      } catch (error) {
        showToast(
          error instanceof Error ? 'ไม่สามารถดึงข้อมูลจาก Firestore ได้ กรุณาลองใหม่' : 'เกิดข้อผิดพลาด',
          'error'
        );
      } finally {
        setLoadingData(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    testConnection().catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        loadLiveFirestore(currentUser);
      } else {
        const demo = buildSeedData(DEMO_OWNER_ID);
        setEquipment(demo.equipment);
        setCalibrations(demo.calibrations);
        setBorrows(demo.borrows);
        setRepairs(demo.repairs);
        setIsSeeded(false);
      }
    });
    return unsubscribe;
  }, [loadLiveFirestore]);

  const ownerId = user?.uid ?? DEMO_OWNER_ID;

  // Handlers supporting both live Firestore (when signed in) and seamless Preview mode
  const handleSignIn = async () => {
    try {
      const signedIn = await signInWithGoogleHospital();
      showToast(`เข้าสู่ระบบสำเร็จ: ${signedIn.displayName || signedIn.email}`);
    } catch {
      showToast('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ในขณะนี้', 'error');
    }
  };

  const handleSignOut = async () => {
    await signOutHospital();
    showToast('ออกจากระบบเรียบร้อยแล้ว');
  };

  const handleSeedFirestore = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSurinDemoDataToFirestore(user);
      await loadLiveFirestore(user);
      showToast('นำเข้าข้อมูลตัวอย่างโรงพยาบาลสุรินทร์สู่ Firestore สำเร็จ');
    } catch {
      showToast('นำเข้าข้อมูลไม่สำเร็จ กรุณาตรวจสอบสิทธิ์การใช้งาน', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveEquipment = async (item: Equipment, isNew: boolean) => {
    if (user) {
      await saveEquipmentDoc(item, isNew);
    }
    setEquipment((prev) =>
      isNew ? [item, ...prev] : prev.map((e) => (e.id === item.id ? item : e))
    );
    if (detailEq?.id === item.id) setDetailEq(item);
    showToast(isNew ? `ลงทะเบียน ${item.assetCode} เรียบร้อยแล้ว` : `บันทึกการแก้ไข ${item.assetCode} แล้ว`);
  };

  const handleDeleteEquipment = async (item: Equipment) => {
    if (user) {
      await removeEquipmentDoc(item.id);
    }
    setEquipment((prev) => prev.filter((e) => e.id !== item.id));
    setDetailEq(null);
    showToast(`ลบรายการ ${item.assetCode} ออกจากทะเบียนแล้ว`);
  };

  const handleCreateCalibration = async (
    record: CalibrationRecord,
    equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
  ) => {
    if (user) {
      await createCalibrationDoc(record, equipmentUpdates);
    }
    setCalibrations((prev) => [record, ...prev]);
    if (equipmentUpdates) {
      setEquipment((prev) =>
        prev.map((e) => (e.id === record.equipmentId ? { ...e, ...equipmentUpdates } : e))
      );
    }
    showToast(`บันทึกผลการสอบเทียบ ${record.assetCode} เรียบร้อยแล้ว`);
  };

  const handleUpdateCalibration = async (
    id: string,
    updates: Partial<CalibrationRecord>,
    equipmentId?: string,
    equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
  ) => {
    if (user) {
      await updateCalibrationDoc(id, updates, equipmentId, equipmentUpdates);
    }
    setCalibrations((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    if (equipmentId && equipmentUpdates) {
      setEquipment((prev) =>
        prev.map((e) => (e.id === equipmentId ? { ...e, ...equipmentUpdates } : e))
      );
    }
    showToast('อัปเดตผลการสอบเทียบเรียบร้อยแล้ว');
  };

  const handleCreateBorrow = async (record: BorrowRecord) => {
    if (user) {
      await createBorrowDoc(record);
    }
    setBorrows((prev) => [record, ...prev]);
    setEquipment((prev) =>
      prev.map((e) => (e.id === record.equipmentId ? { ...e, status: 'borrowed' } : e))
    );
    showToast(`บันทึกการยืม ${record.assetCode} เรียบร้อยแล้ว`);
  };

  const handleReturnBorrow = async (
    borrowId: string,
    equipmentId: string,
    returnDate: string,
    returnCondition: ReturnCondition,
    notes: string
  ) => {
    if (user) {
      await returnBorrowDoc(borrowId, equipmentId, returnDate, returnCondition, notes);
    }
    setBorrows((prev) =>
      prev.map((b) =>
        b.id === borrowId
          ? { ...b, status: 'returned', returnDate, returnCondition, notes }
          : b
      )
    );
    setEquipment((prev) =>
      prev.map((e) =>
        e.id === equipmentId
          ? { ...e, status: returnCondition === 'damaged' ? 'repair' : 'ready' }
          : e
      )
    );
    showToast('ตรวจรับคืนเครื่องมือแพทย์เรียบร้อยแล้ว');
  };

  const handleCreateRepair = async (ticket: RepairTicket) => {
    if (user) {
      await createRepairDoc(ticket);
    }
    setRepairs((prev) => [ticket, ...prev]);
    setEquipment((prev) =>
      prev.map((e) => (e.id === ticket.equipmentId ? { ...e, status: 'repair' } : e))
    );
    showToast(`เปิดใบแจ้งซ่อม ${ticket.assetCode} เรียบร้อยแล้ว`);
  };

  const handleUpdateRepair = async (
    id: string,
    equipmentId: string,
    updates: Partial<RepairTicket>,
    newEquipmentStatus?: Equipment['status']
  ) => {
    if (user) {
      await updateRepairDoc(id, equipmentId, updates, newEquipmentStatus);
    }
    setRepairs((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
    if (newEquipmentStatus) {
      setEquipment((prev) =>
        prev.map((e) => (e.id === equipmentId ? { ...e, status: newEquipmentStatus } : e))
      );
    }
    showToast('อัปเดตสถานะงานซ่อมเรียบร้อยแล้ว');
  };

  const openAddEquipment = () => {
    setEditingEq(null);
    setEqModalOpen(true);
  };

  const openCalibrationFor = (item: Equipment) => {
    setDetailEq(null);
    setCalTargetEq(item);
    setActiveTab('calibration');
  };

  const openBorrowFor = (item: Equipment) => {
    setDetailEq(null);
    setBorrowTargetEq(item);
    setActiveTab('borrow');
  };

  const openRepairFor = (item: Equipment) => {
    setDetailEq(null);
    setRepairTargetEq(item);
    setActiveTab('repair');
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen bg-[#F5F7F8] text-[#0F2942] flex">
      {/* Desktop Sidebar (252px) */}
      <aside className="hidden lg:flex lg:flex-col w-[252px] shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen no-print">
        <div className="px-5 py-5 border-b border-slate-100">
          <div className="text-base font-semibold text-[#0F2942] leading-tight">
            {CENTER_NAME}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{HOSPITAL_NAME}</div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B6E6E]/10 text-[#0B6E6E]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F2942]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {user ? (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="w-full flex items-center gap-3 text-left p-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <img
                src={user.photoURL || AVATAR_SRC}
                alt="โปรไฟล์ผู้ใช้งาน"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#0F2942] truncate">
                  {user.displayName || 'บุคลากร รพ.สุรินทร์'}
                </div>
                <div className="text-[11px] text-[#15803D] truncate">ซิงค์ Firestore แล้ว</div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0B6E6E] border border-[#0B6E6E]/35 rounded-lg hover:bg-[#0B6E6E]/8 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              เข้าสู่ระบบ Google เพื่อซิงค์
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40">
          <div className="w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#0F2942]">{CENTER_NAME}</div>
                <div className="text-xs text-slate-500">{HOSPITAL_NAME}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="ปิดเมนู"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                      active
                        ? 'bg-[#0B6E6E]/10 text-[#0B6E6E]'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <button
            type="button"
            aria-label="ปิดพื้นหลังเมนู"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 cursor-pointer"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate whitespace-nowrap">
              <span className="hidden sm:inline">{HOSPITAL_NAME}</span>
              <span className="hidden sm:inline mx-2">/</span>
              <span className="font-medium text-[#0F2942]">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user && authReady && (
              <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
                โหมดสาธิต · ข้อมูลตัวอย่าง
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                if (user) {
                  setActiveTab('settings');
                } else {
                  handleSignIn();
                }
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0B6E6E] hover:bg-[#085555] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'บัญชีและซิงค์' : 'เข้าสู่ระบบ'}
            </button>
          </div>
        </header>

        {/* Quiet Inline Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`no-print fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-2.5 rounded-lg border text-sm font-medium shadow-md ${
              toast.tone === 'error'
                ? 'bg-red-50 border-red-200 text-[#B91C1C]'
                : 'bg-white border-slate-200 text-[#0F2942]'
            }`}
          >
            {toast.message}
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-20 lg:pb-10 max-w-[1360px] w-full mx-auto">
          {loadingData ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-44 bg-slate-200/70 rounded-xl" />
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-24 bg-slate-200/70 rounded-xl" />
                ))}
              </div>
              <div className="h-64 bg-slate-200/70 rounded-xl" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  equipment={equipment}
                  calibrations={calibrations}
                  borrows={borrows}
                  repairs={repairs}
                  onNavigate={setActiveTab}
                  onAddEquipment={openAddEquipment}
                  onOpenCalibrationFor={openCalibrationFor}
                  onSelectEquipment={setDetailEq}
                  onQuickRepair={() => {
                    setAutoOpenRepair(true);
                    setActiveTab('repair');
                  }}
                  onQuickBorrow={() => {
                    setAutoOpenBorrow(true);
                    setActiveTab('borrow');
                  }}
                />
              )}
              {activeTab === 'equipment' && (
                <EquipmentView
                  equipment={equipment}
                  onAdd={openAddEquipment}
                  onSelect={setDetailEq}
                />
              )}
              {activeTab === 'calibration' && (
                <CalibrationView
                  equipment={equipment}
                  calibrations={calibrations}
                  ownerId={ownerId}
                  initialEquipment={calTargetEq}
                  onClearInitialEquipment={() => setCalTargetEq(null)}
                  onCreate={handleCreateCalibration}
                  onUpdate={handleUpdateCalibration}
                />
              )}
              {activeTab === 'borrow' && (
                <BorrowView
                  equipment={equipment}
                  borrows={borrows}
                  ownerId={ownerId}
                  initialEquipment={borrowTargetEq}
                  autoOpenCreate={autoOpenBorrow}
                  onClearInitial={() => {
                    setBorrowTargetEq(null);
                    setAutoOpenBorrow(false);
                  }}
                  onCreateBorrow={handleCreateBorrow}
                  onReturnBorrow={handleReturnBorrow}
                />
              )}
              {activeTab === 'repair' && (
                <RepairView
                  equipment={equipment}
                  repairs={repairs}
                  ownerId={ownerId}
                  initialEquipment={repairTargetEq}
                  autoOpenCreate={autoOpenRepair}
                  onClearInitial={() => {
                    setRepairTargetEq(null);
                    setAutoOpenRepair(false);
                  }}
                  onCreateRepair={handleCreateRepair}
                  onUpdateRepair={handleUpdateRepair}
                />
              )}
              {activeTab === 'scanner' && (
                <ScannerView
                  equipment={equipment}
                  onSelectDetail={setDetailEq}
                  onCalibrate={openCalibrationFor}
                  onBorrow={openBorrowFor}
                  onRepair={openRepairFor}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView
                  user={user}
                  isSeeded={isSeeded}
                  seeding={seeding}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  onSeedFirestore={handleSeedFirestore}
                />
              )}
            </>
          )}
        </main>

        {/* Compact Mobile Bottom Nav (height 56px -> ~6.6% of 844px viewport, total sticky ~13.2% < 15%) */}
        <nav
          aria-label="เมนูลัดมือถือ"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-5 no-print"
        >
          {NAV_ITEMS.filter((i) =>
            ['dashboard', 'equipment', 'calibration', 'borrow', 'scanner'].includes(i.id)
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#0B6E6E]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Equipment Add/Edit Modal */}
      <EquipmentModal
        open={eqModalOpen}
        editing={editingEq}
        ownerId={ownerId}
        onClose={() => setEqModalOpen(false)}
        onSave={handleSaveEquipment}
      />

      {/* Equipment Detail & QR Drawer */}
      <EquipmentDetailDrawer
        equipment={detailEq}
        calibrations={calibrations}
        borrows={borrows}
        repairs={repairs}
        onClose={() => setDetailEq(null)}
        onEdit={(item) => {
          setEditingEq(item);
          setEqModalOpen(true);
        }}
        onDelete={handleDeleteEquipment}
        onCalibrate={openCalibrationFor}
        onBorrow={openBorrowFor}
        onRepair={openRepairFor}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
