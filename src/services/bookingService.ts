import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured } from './firebase';
import { demoStore } from './demoStore';
import {
  ActivityLog,
  Booking,
  BookingStatus,
  CreateBookingPayload,
  SlotReservationBlock,
  UserProfile,
} from '../types';

function mapBookingDoc(id: string, d: Record<string, unknown>): Booking {
  const rawCreated = d.createdAt as { toDate?: () => Date } | string | undefined;
  const createdAt =
    rawCreated && typeof rawCreated === 'object' && typeof rawCreated.toDate === 'function'
      ? rawCreated.toDate().toISOString()
      : String(rawCreated || '');

  return {
    bookingId: String(d.bookingId || id),
    userId: String(d.userId || ''),
    userName: String(d.userName || ''),
    email: String(d.email || ''),
    phone: String(d.phone || ''),
    vehicleNumber: String(d.vehicleNumber || ''),
    vehicleType: String(d.vehicleType || 'Car'),
    slotId: String(d.slotId || ''),
    slotName: String(d.slotName || d.slotId || ''),
    bookingDate: String(d.bookingDate || ''),
    startHour: Number(d.startHour ?? parseInt(String(d.startTime || '0').split(':')[0], 10)),
    startTime: String(d.startTime || '00:00'),
    duration: Number(d.duration || 1),
    endTime: String(d.endTime || '01:00'),
    totalAmount: Number(d.totalAmount || 0),
    paymentStatus: String(d.paymentStatus || 'Pay at Parking (Demo)'),
    bookingStatus: (d.bookingStatus || 'Confirmed') as BookingStatus,
    createdAt,
    isDemo: false,
  };
}

export function subscribeUserBookings(
  userId: string,
  onUpdate: (bookings: Booking[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = demoStore
        .getState()
        .bookings.filter((b) => b.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    };
    emit();
    return demoStore.subscribe(emit);
  }

  const q = query(
    collection(db, 'bookings'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => mapBookingDoc(d.id, d.data())));
    },
    (err) => onError?.(err)
  );
}

export function subscribeAllBookings(
  onUpdate: (bookings: Booking[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const list = [...demoStore.getState().bookings].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      onUpdate(list);
    };
    emit();
    return demoStore.subscribe(emit);
  }

  const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => mapBookingDoc(d.id, d.data())));
    },
    (err) => onError?.(err)
  );
}

export function subscribeSlotReservationsByDate(
  date: string,
  onUpdate: (blocks: SlotReservationBlock[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const blocks = demoStore
        .getState()
        .reservationBlocks.filter((b) => b.date === date && b.status === 'Reserved');
      onUpdate(blocks);
    };
    emit();
    return demoStore.subscribe(emit);
  }

  const q = query(
    collection(db, 'slotReservations'),
    where('date', '==', date),
    where('status', '==', 'Reserved')
  );
  return onSnapshot(
    q,
    (snap) => {
      const blocks: SlotReservationBlock[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          reservationBlockId: d.reservationBlockId || docSnap.id,
          slotId: d.slotId,
          bookingId: d.bookingId,
          userId: d.userId,
          date: d.date,
          hour: Number(d.hour),
          status: d.status,
        };
      });
      onUpdate(blocks);
    },
    (err) => onError?.(err)
  );
}

export function subscribeAllUsers(
  onUpdate: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => onUpdate([...demoStore.getState().users]);
    emit();
    return demoStore.subscribe(emit);
  }

  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const users: UserProfile[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: d.uid || docSnap.id,
          fullName: d.fullName || '',
          email: d.email || '',
          phone: d.phone || '',
          vehicleNumber: d.vehicleNumber || '',
          role: d.role === 'admin' ? 'admin' : 'user',
          disabled: Boolean(d.disabled),
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : String(d.createdAt || ''),
        };
      });
      onUpdate(users);
    },
    (err) => onError?.(err)
  );
}

export function subscribeActivityLogs(
  userId: string | null,
  isAdmin: boolean,
  onUpdate: (logs: ActivityLog[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    const emit = () => {
      const logs = demoStore.getState().activityLogs;
      onUpdate(isAdmin ? logs : logs.filter((l) => l.userId === userId));
    };
    emit();
    return demoStore.subscribe(emit);
  }

  const q = isAdmin
    ? query(collection(db, 'activityLogs'), orderBy('timestamp', 'desc'))
    : query(
        collection(db, 'activityLogs'),
        where('userId', '==', userId || ''),
        orderBy('timestamp', 'desc')
      );

  return onSnapshot(q, (snap) => {
    const logs: ActivityLog[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        activityId: d.activityId || docSnap.id,
        userId: d.userId || '',
        action: d.action || '',
        description: d.description || '',
        timestamp: d.timestamp?.toDate ? d.timestamp.toDate().toISOString() : String(d.timestamp || ''),
      };
    });
    onUpdate(logs);
  });
}

export async function createBooking(
  userId: string,
  payload: CreateBookingPayload
): Promise<Booking> {
  if (!isFirebaseConfigured || !functions) {
    return demoStore.createBooking(userId, payload);
  }
  const fn = httpsCallable<CreateBookingPayload, { booking: Booking }>(functions, 'createBooking');
  const res = await fn(payload);
  return res.data.booking;
}

export async function cancelBooking(
  userId: string,
  bookingId: string,
  isAdmin: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    demoStore.cancelBooking(userId, bookingId, isAdmin);
    return;
  }
  const fn = httpsCallable<{ bookingId: string }, { success: boolean }>(functions, 'cancelBooking');
  await fn({ bookingId });
}

export async function adminSetUserAccess(targetUid: string, disabled: boolean): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    demoStore.setUserAccess(targetUid, disabled);
    return;
  }
  const fn = httpsCallable(functions, 'adminSetUserAccess');
  await fn({ targetUid, disabled });
}
