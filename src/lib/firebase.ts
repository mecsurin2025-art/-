import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL } from '../constants/thai';
import { buildSeedData } from '../data/seedData';
import type {
  BorrowRecord,
  CalibrationRecord,
  Equipment,
  RepairTicket,
  ReturnCondition,
} from '../types/medical';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on nonexistent test/connection still confirms reachability.
    return true;
  }
}

export async function signInWithGoogleHospital(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function signOutHospital(): Promise<void> {
  await signOut(auth);
}

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);
}

async function ensureUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || user.email?.split('@')[0] || 'บุคลากรโรงพยาบาล').slice(0, 120),
        department: 'ศูนย์เครื่องมือแพทย์ (เครื่องมือส่วนกลาง)',
        position: isBootstrappedAdmin(user) ? 'ผู้ดูแลระบบศูนย์เครื่องมือแพทย์' : 'เจ้าหน้าที่โรงพยาบาลสุรินทร์',
        role: isBootstrappedAdmin(user) ? 'admin' : 'staff',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists() && user.email) {
      await setDoc(privRef, {
        uid: user.uid,
        email: user.email.slice(0, 160),
        phone: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fetchWorkspaceData(user: User): Promise<{
  equipment: Equipment[];
  calibrations: CalibrationRecord[];
  borrows: BorrowRecord[];
  repairs: RepairTicket[];
  isSeeded: boolean;
}> {
  const admin = isBootstrappedAdmin(user);
  const scope = (colName: string) =>
    admin
      ? query(collection(db, colName), limit(100))
      : query(collection(db, colName), where('ownerId', '==', user.uid), limit(100));

  try {
    const [eqSnap, calSnap, brwSnap, repSnap, metaSnap] = await Promise.all([
      getDocs(scope('equipment')),
      getDocs(scope('calibrations')),
      getDocs(scope('borrows')),
      getDocs(scope('repairs')),
      getDoc(doc(db, 'settings', `seed_${user.uid}`)),
    ]);

    return {
      equipment: eqSnap.docs.map((d) => ({ ...(d.data() as Omit<Equipment, 'id'>), id: d.id })),
      calibrations: calSnap.docs.map((d) => ({
        ...(d.data() as Omit<CalibrationRecord, 'id'>),
        id: d.id,
      })),
      borrows: brwSnap.docs.map((d) => ({ ...(d.data() as Omit<BorrowRecord, 'id'>), id: d.id })),
      repairs: repSnap.docs.map((d) => ({ ...(d.data() as Omit<RepairTicket, 'id'>), id: d.id })),
      isSeeded: metaSnap.exists(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'equipment/calibrations/borrows/repairs');
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as Partial<T>;
}

export async function seedSurinDemoDataToFirestore(user: User): Promise<void> {
  const sentinelId = `seed_${user.uid}`;
  const sentinelRef = doc(db, 'settings', sentinelId);
  try {
    const existing = await getDoc(sentinelRef);
    if (existing.exists()) return;

    const { equipment, calibrations, borrows, repairs } = buildSeedData(user.uid);
    const idPrefix = user.uid.slice(0, 8);

    // Batch 1: Create equipment first so Relational Integrity exists() passes on Batch 2
    const eqBatch = writeBatch(db);
    for (const item of equipment) {
      const { id, ...rest } = item;
      const newId = `${idPrefix}_${id}`;
      eqBatch.set(doc(db, 'equipment', newId), {
        ...stripUndefined(rest),
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await eqBatch.commit();

    // Batch 2: Create linked calibrations, borrows, repairs, and sentinel flag
    const linkedBatch = writeBatch(db);
    for (const cal of calibrations) {
      const { id, ...rest } = cal;
      linkedBatch.set(doc(db, 'calibrations', `${idPrefix}_${id}`), {
        ...stripUndefined(rest),
        equipmentId: `${idPrefix}_${rest.equipmentId}`,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const brw of borrows) {
      const { id, ...rest } = brw;
      linkedBatch.set(doc(db, 'borrows', `${idPrefix}_${id}`), {
        ...stripUndefined(rest),
        equipmentId: `${idPrefix}_${rest.equipmentId}`,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const rep of repairs) {
      const { id, ...rest } = rep;
      linkedBatch.set(doc(db, 'repairs', `${idPrefix}_${id}`), {
        ...stripUndefined(rest),
        equipmentId: `${idPrefix}_${rest.equipmentId}`,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    linkedBatch.set(sentinelRef, {
      seededBy: user.uid,
      version: 1,
      seededAt: serverTimestamp(),
    });
    await linkedBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/seed');
  }
}

export async function saveEquipmentDoc(item: Equipment, isNew: boolean): Promise<void> {
  const { id, createdAt: _c, updatedAt: _u, ...rest } = item;
  const path = `equipment/${id}`;
  try {
    const ref = doc(db, 'equipment', id);
    if (isNew) {
      await setDoc(ref, {
        ...stripUndefined(rest),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...stripUndefined(rest),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeEquipmentDoc(id: string): Promise<void> {
  const path = `equipment/${id}`;
  try {
    await deleteDoc(doc(db, 'equipment', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCalibrationDoc(
  record: CalibrationRecord,
  equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
): Promise<void> {
  const { id, createdAt: _c, updatedAt: _u, ...rest } = record;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'calibrations', id), {
      ...stripUndefined(rest),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (equipmentUpdates) {
      batch.update(doc(db, 'equipment', record.equipmentId), {
        ...equipmentUpdates,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `calibrations/${id}`);
  }
}

export async function updateCalibrationDoc(
  id: string,
  updates: Partial<CalibrationRecord>,
  equipmentId?: string,
  equipmentUpdates?: { lastCalibrationDate: string; nextCalibrationDate: string; status: Equipment['status'] }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'calibrations', id), {
      ...stripUndefined(updates as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    if (equipmentId && equipmentUpdates) {
      batch.update(doc(db, 'equipment', equipmentId), {
        ...equipmentUpdates,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `calibrations/${id}`);
  }
}

export async function createBorrowDoc(record: BorrowRecord): Promise<void> {
  const { id, createdAt: _c, updatedAt: _u, ...rest } = record;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'borrows', id), {
      ...stripUndefined(rest),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'equipment', record.equipmentId), {
      status: 'borrowed',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `borrows/${id}`);
  }
}

export async function returnBorrowDoc(
  borrowId: string,
  equipmentId: string,
  returnDate: string,
  returnCondition: ReturnCondition,
  notes: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'borrows', borrowId), {
      status: 'returned',
      returnDate,
      returnCondition,
      notes,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'equipment', equipmentId), {
      status: returnCondition === 'damaged' ? 'repair' : 'ready',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `borrows/${borrowId}`);
  }
}

export async function createRepairDoc(ticket: RepairTicket): Promise<void> {
  const { id, createdAt: _c, updatedAt: _u, ...rest } = ticket;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repairs', id), {
      ...stripUndefined(rest),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'equipment', ticket.equipmentId), {
      status: 'repair',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `repairs/${id}`);
  }
}

export async function updateRepairDoc(
  id: string,
  equipmentId: string,
  updates: Partial<RepairTicket>,
  newEquipmentStatus?: Equipment['status']
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'repairs', id), {
      ...stripUndefined(updates as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    if (newEquipmentStatus) {
      batch.update(doc(db, 'equipment', equipmentId), {
        status: newEquipmentStatus,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repairs/${id}`);
  }
}
