import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as crypto from 'crypto';

admin.initializeApp();
const db = admin.firestore();

interface CreateBookingInput {
  slotId: string;
  bookingDate: string; // YYYY-MM-DD
  startHour: number;   // 0..23 integer
  duration: number;    // 1..12 integer
  userName: string;
  email: string;
  phone: string;
  vehicleNumber: string;
  vehicleType: string;
}

interface CancelBookingInput {
  bookingId: string;
}

interface AdminSlotInput {
  action: 'create' | 'update' | 'delete';
  slotId: string;
  slotName?: string;
  status?: 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';
  location?: string;
  hourlyRate?: number;
}

interface AdminUserAccessInput {
  targetUid: string;
  disabled: boolean;
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function getTodayDateString(): string {
  const now = new Date();
  const offsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + offsetMs);
  return ist.toISOString().slice(0, 10);
}

function assertAdmin(auth: { token: Record<string, unknown> } | undefined): void {
  if (!auth || auth.token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator privileges are required.');
  }
}

export const createBooking = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to book a parking slot.');
  }

  const uid = request.auth.uid;
  const data = request.data as CreateBookingInput;

  const slotId = String(data.slotId || '').trim();
  const bookingDate = String(data.bookingDate || '').trim();
  const startHour = Number(data.startHour);
  const duration = Number(data.duration);
  const userName = String(data.userName || '').trim();
  const email = String(data.email || '').trim();
  const phone = String(data.phone || '').trim();
  const vehicleNumber = String(data.vehicleNumber || '').trim().toUpperCase();
  const vehicleType = String(data.vehicleType || 'Car').trim();

  if (!slotId || !/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
    throw new HttpsError('invalid-argument', 'Valid parking slot and booking date (YYYY-MM-DD) are required.');
  }
  if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
    throw new HttpsError('invalid-argument', 'Start hour must be an integer between 0 and 23.');
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 12) {
    throw new HttpsError('invalid-argument', 'Duration must be an integer between 1 and 12 hours.');
  }
  if (startHour + duration > 24) {
    throw new HttpsError('invalid-argument', 'Booking duration cannot extend past 24:00 on the selected date.');
  }
  if (!userName || !email || !vehicleNumber) {
    throw new HttpsError('invalid-argument', 'Customer name, email, and vehicle registration number are required.');
  }

  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();
  if (userSnap.exists && userSnap.data()?.disabled === true) {
    throw new HttpsError('permission-denied', 'Your account is currently suspended.');
  }

  const dateCompact = bookingDate.replace(/-/g, '');
  const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const bookingId = `PS-${dateCompact}-${randomSuffix}`;

  const result = await db.runTransaction(async (tx) => {
    const slotRef = db.collection('parkingSlots').doc(slotId);
    const slotSnap = await tx.get(slotRef);

    if (!slotSnap.exists) {
      throw new HttpsError('not-found', `Parking slot ${slotId} does not exist.`);
    }

    const slotData = slotSnap.data()!;
    if (slotData.status === 'Maintenance') {
      throw new HttpsError('failed-precondition', `Slot ${slotData.slotName || slotId} is currently under maintenance.`);
    }
    if (slotData.status === 'Occupied') {
      throw new HttpsError('failed-precondition', `Slot ${slotData.slotName || slotId} is currently occupied.`);
    }

    const blockRefs: FirebaseFirestore.DocumentReference[] = [];
    for (let h = startHour; h < startHour + duration; h++) {
      const blockId = `${slotId}_${bookingDate}_${h}`;
      blockRefs.push(db.collection('slotReservations').doc(blockId));
    }

    const blockSnaps = await tx.getAll(...blockRefs);
    for (const snap of blockSnaps) {
      if (snap.exists && snap.data()?.status === 'Reserved') {
        throw new HttpsError(
          'already-exists',
          `Selected time slot conflicts with an existing reservation (${snap.data()?.hour}:00).`
        );
      }
    }

    const hourlyRate = Number(slotData.hourlyRate) || 30;
    const totalAmount = hourlyRate * duration;
    const startTime = formatHour(startHour);
    const endTime = formatHour(startHour + duration);
    const now = admin.firestore.FieldValue.serverTimestamp();

    const bookingRef = db.collection('bookings').doc(bookingId);
    const bookingRecord = {
      bookingId,
      userId: uid,
      userName,
      email,
      phone,
      vehicleNumber,
      vehicleType,
      slotId,
      slotName: slotData.slotName || slotId,
      bookingDate,
      startHour,
      startTime,
      duration,
      endTime,
      totalAmount,
      paymentStatus: 'Pay at Parking (Demo)',
      bookingStatus: 'Confirmed',
      createdAt: now,
    };

    tx.set(bookingRef, bookingRecord);

    for (let i = 0; i < duration; i++) {
      const hour = startHour + i;
      const blockId = `${slotId}_${bookingDate}_${hour}`;
      tx.set(blockRefs[i], {
        reservationBlockId: blockId,
        slotId,
        bookingId,
        userId: uid,
        date: bookingDate,
        hour,
        status: 'Reserved',
      });
    }

    if (bookingDate === getTodayDateString() && slotData.status === 'Available') {
      tx.update(slotRef, { status: 'Reserved' });
    }

    const activityRef = db.collection('activityLogs').doc();
    tx.set(activityRef, {
      activityId: activityRef.id,
      userId: uid,
      action: 'BOOKING_CREATED',
      description: `Reserved slot ${slotData.slotName || slotId} on ${bookingDate} (${startTime} - ${endTime})`,
      timestamp: now,
    });

    return {
      ...bookingRecord,
      createdAt: new Date().toISOString(),
    };
  });

  return { booking: result };
});

export const cancelBooking = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const isAdmin = request.auth.token.admin === true;
  const { bookingId } = request.data as CancelBookingInput;

  if (!bookingId) {
    throw new HttpsError('invalid-argument', 'bookingId is required.');
  }

  await db.runTransaction(async (tx) => {
    const bookingRef = db.collection('bookings').doc(bookingId);
    const bookingSnap = await tx.get(bookingRef);

    if (!bookingSnap.exists) {
      throw new HttpsError('not-found', 'Booking not found.');
    }

    const booking = bookingSnap.data()!;
    if (booking.userId !== uid && !isAdmin) {
      throw new HttpsError('permission-denied', 'You are not authorized to cancel this booking.');
    }

    if (booking.bookingStatus === 'Cancelled') {
      throw new HttpsError('failed-precondition', 'Booking is already cancelled.');
    }
    if (booking.bookingStatus === 'Completed') {
      throw new HttpsError('failed-precondition', 'Completed bookings cannot be cancelled.');
    }

    const startHour = Number(booking.startHour ?? parseInt(String(booking.startTime).split(':')[0], 10));
    const duration = Number(booking.duration);
    const slotId = String(booking.slotId);
    const bookingDate = String(booking.bookingDate);

    const blockRefs: FirebaseFirestore.DocumentReference[] = [];
    for (let h = startHour; h < startHour + duration; h++) {
      blockRefs.push(db.collection('slotReservations').doc(`${slotId}_${bookingDate}_${h}`));
    }

    const remainingTodayQuery = db
      .collection('slotReservations')
      .where('slotId', '==', slotId)
      .where('date', '==', getTodayDateString())
      .where('status', '==', 'Reserved');

    const [slotSnap, remainingTodaySnap] = await Promise.all([
      tx.get(db.collection('parkingSlots').doc(slotId)),
      tx.get(remainingTodayQuery),
    ]);

    tx.update(bookingRef, { bookingStatus: 'Cancelled' });

    for (const ref of blockRefs) {
      tx.set(
        ref,
        {
          status: 'Released',
        },
        { merge: true }
      );
    }

    if (slotSnap.exists && slotSnap.data()?.status === 'Reserved') {
      const releasedIds = new Set(blockRefs.map((r) => r.id));
      const stillReserved = remainingTodaySnap.docs.some((d) => !releasedIds.has(d.id));
      if (!stillReserved) {
        tx.update(slotSnap.ref, { status: 'Available' });
      }
    }

    const activityRef = db.collection('activityLogs').doc();
    tx.set(activityRef, {
      activityId: activityRef.id,
      userId: uid,
      action: 'BOOKING_CANCELLED',
      description: `Cancelled booking ${bookingId} for slot ${slotId}`,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return { success: true, bookingId };
});

export const adminManageSlot = onCall(async (request) => {
  assertAdmin(request.auth);
  const input = request.data as AdminSlotInput;
  const slotId = String(input.slotId || '').trim().toUpperCase();

  if (!slotId) {
    throw new HttpsError('invalid-argument', 'slotId is required.');
  }

  const slotRef = db.collection('parkingSlots').doc(slotId);
  const now = admin.firestore.FieldValue.serverTimestamp();

  if (input.action === 'delete') {
    await slotRef.delete();
  } else if (input.action === 'create') {
    const existing = await slotRef.get();
    if (existing.exists) {
      throw new HttpsError('already-exists', `Slot ${slotId} already exists.`);
    }
    await slotRef.set({
      slotId,
      slotName: input.slotName?.trim() || slotId,
      status: input.status || 'Available',
      location: input.location?.trim() || 'Zone A - Ground Level',
      hourlyRate: Number(input.hourlyRate) || 30,
      createdAt: now,
    });
  } else {
    const updates: Record<string, unknown> = {};
    if (input.slotName) updates.slotName = input.slotName.trim();
    if (input.status) updates.status = input.status;
    if (input.location) updates.location = input.location.trim();
    if (input.hourlyRate !== undefined) updates.hourlyRate = Number(input.hourlyRate);
    await slotRef.set(updates, { merge: true });
  }

  const activityRef = db.collection('activityLogs').doc();
  await activityRef.set({
    activityId: activityRef.id,
    userId: request.auth!.uid,
    action: `ADMIN_SLOT_${input.action.toUpperCase()}`,
    description: `Admin ${input.action} on slot ${slotId}`,
    timestamp: now,
  });

  return { success: true, slotId };
});

export const adminSetUserAccess = onCall(async (request) => {
  assertAdmin(request.auth);
  const { targetUid, disabled } = request.data as AdminUserAccessInput;

  if (!targetUid) {
    throw new HttpsError('invalid-argument', 'targetUid is required.');
  }
  if (targetUid === request.auth!.uid) {
    throw new HttpsError('failed-precondition', 'You cannot suspend your own administrator account.');
  }

  await admin.auth().updateUser(targetUid, { disabled: Boolean(disabled) });
  await db.collection('users').doc(targetUid).set(
    { disabled: Boolean(disabled) },
    { merge: true }
  );

  const activityRef = db.collection('activityLogs').doc();
  await activityRef.set({
    activityId: activityRef.id,
    userId: request.auth!.uid,
    action: 'ADMIN_USER_ACCESS',
    description: `Set user ${targetUid} disabled=${Boolean(disabled)}`,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true, targetUid, disabled: Boolean(disabled) };
});
