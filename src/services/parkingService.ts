import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured } from './firebase';
import { demoStore } from './demoStore';
import { ParkingSlot, SlotStatus } from '../types';

export function subscribeParkingSlots(
  onUpdate: (slots: ParkingSlot[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    onUpdate(demoStore.getState().slots);
    return demoStore.subscribe(() => {
      onUpdate(demoStore.getState().slots);
    });
  }

  const q = query(collection(db, 'parkingSlots'), orderBy('slotId', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const slots: ParkingSlot[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          slotId: d.slotId || docSnap.id,
          slotName: d.slotName || docSnap.id,
          status: (d.status || 'Available') as SlotStatus,
          location: d.location || 'Zone A',
          hourlyRate: Number(d.hourlyRate) || 30,
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : String(d.createdAt || ''),
        };
      });
      onUpdate(slots);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function adminCreateSlot(input: {
  slotId: string;
  slotName: string;
  status: SlotStatus;
  location: string;
  hourlyRate: number;
}): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    demoStore.createSlot(input);
    return;
  }
  const fn = httpsCallable(functions, 'adminManageSlot');
  await fn({ action: 'create', ...input });
}

export async function adminUpdateSlot(
  slotId: string,
  updates: Partial<{
    slotName: string;
    status: SlotStatus;
    location: string;
    hourlyRate: number;
  }>
): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    demoStore.updateSlot(slotId, updates);
    return;
  }
  const fn = httpsCallable(functions, 'adminManageSlot');
  await fn({ action: 'update', slotId, ...updates });
}

export async function adminDeleteSlot(slotId: string): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    demoStore.deleteSlot(slotId);
    return;
  }
  const fn = httpsCallable(functions, 'adminManageSlot');
  await fn({ action: 'delete', slotId });
}
