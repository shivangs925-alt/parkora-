import {
  ActivityLog,
  Booking,
  CreateBookingPayload,
  ParkingSlot,
  SlotReservationBlock,
  SlotStatus,
  UserProfile,
} from '../types';
import {
  calculateParkingTotal,
  formatHour,
  generateBookingId,
  getOffsetDateString,
  getTodayDateString,
  hasTimeBlockConflict,
} from '../utils/parkingUtils';

const STORAGE_KEY = 'parksmart_demo_state_v1';
const DEMO_AUTH_KEY = 'parksmart_demo_current_uid';

export interface DemoState {
  users: UserProfile[];
  slots: ParkingSlot[];
  bookings: Booking[];
  reservationBlocks: SlotReservationBlock[];
  activityLogs: ActivityLog[];
}

export const DEMO_USER_UID = 'demo-user-001';
export const DEMO_ADMIN_UID = 'demo-admin-001';

function buildInitialDemoState(): DemoState {
  const today = getTodayDateString();
  const yesterday = getOffsetDateString(-1);
  const twoDaysAgo = getOffsetDateString(-2);
  const threeDaysAgo = getOffsetDateString(-3);
  const tomorrow = getOffsetDateString(1);

  const users: UserProfile[] = [
    {
      uid: DEMO_USER_UID,
      fullName: 'Aarav Sharma',
      email: 'user@parksmart.demo',
      phone: '+91 98765 43210',
      vehicleNumber: 'MH12AB4821',
      role: 'user',
      disabled: false,
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
    {
      uid: 'demo-user-002',
      fullName: 'Priya Nair',
      email: 'priya@parksmart.demo',
      phone: '+91 98111 22334',
      vehicleNumber: 'KA01MX9021',
      role: 'user',
      disabled: false,
      createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    },
    {
      uid: DEMO_ADMIN_UID,
      fullName: 'Vikram Mehta (Admin)',
      email: 'admin@parksmart.demo',
      phone: '+91 90000 11111',
      vehicleNumber: 'DL01PS0001',
      role: 'admin',
      disabled: false,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
  ];

  // Exact initial demonstration data required by specification:
  // P1: Occupied, P2: Available, P3: Available, P4: Occupied, P5: Available, P6: Available
  const slots: ParkingSlot[] = [
    {
      slotId: 'P1',
      slotName: 'P1',
      status: 'Occupied',
      location: 'Zone A — Ground Entry',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      slotId: 'P2',
      slotName: 'P2',
      status: 'Available',
      location: 'Zone A — Ground Entry',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      slotId: 'P3',
      slotName: 'P3',
      status: 'Available',
      location: 'Zone A — Central Deck',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      slotId: 'P4',
      slotName: 'P4',
      status: 'Occupied',
      location: 'Zone B — Central Deck',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      slotId: 'P5',
      slotName: 'P5',
      status: 'Available',
      location: 'Zone B — EV Ready Bay',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      slotId: 'P6',
      slotName: 'P6',
      status: 'Available',
      location: 'Zone B — Express Exit',
      hourlyRate: 30,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
  ];

  const bookings: Booking[] = [
    {
      bookingId: `PS-${threeDaysAgo.replace(/-/g, '')}-A102`,
      userId: DEMO_USER_UID,
      userName: 'Aarav Sharma',
      email: 'user@parksmart.demo',
      phone: '+91 98765 43210',
      vehicleNumber: 'MH12AB4821',
      vehicleType: 'Car',
      slotId: 'P2',
      slotName: 'P2',
      bookingDate: threeDaysAgo,
      startHour: 10,
      startTime: '10:00',
      duration: 3,
      endTime: '13:00',
      totalAmount: 90,
      paymentStatus: 'Pay at Parking (Demo)',
      bookingStatus: 'Completed',
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      isDemo: true,
    },
    {
      bookingId: `PS-${twoDaysAgo.replace(/-/g, '')}-B419`,
      userId: DEMO_USER_UID,
      userName: 'Aarav Sharma',
      email: 'user@parksmart.demo',
      phone: '+91 98765 43210',
      vehicleNumber: 'MH12AB4821',
      vehicleType: 'Car',
      slotId: 'P5',
      slotName: 'P5',
      bookingDate: twoDaysAgo,
      startHour: 14,
      startTime: '14:00',
      duration: 2,
      endTime: '16:00',
      totalAmount: 60,
      paymentStatus: 'Pay at Parking (Demo)',
      bookingStatus: 'Completed',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      isDemo: true,
    },
    {
      bookingId: `PS-${yesterday.replace(/-/g, '')}-C774`,
      userId: 'demo-user-002',
      userName: 'Priya Nair',
      email: 'priya@parksmart.demo',
      phone: '+91 98111 22334',
      vehicleNumber: 'KA01MX9021',
      vehicleType: 'EV',
      slotId: 'P5',
      slotName: 'P5',
      bookingDate: yesterday,
      startHour: 9,
      startTime: '09:00',
      duration: 4,
      endTime: '13:00',
      totalAmount: 120,
      paymentStatus: 'Pay at Parking (Demo)',
      bookingStatus: 'Completed',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      isDemo: true,
    },
    {
      bookingId: `PS-${tomorrow.replace(/-/g, '')}-D208`,
      userId: DEMO_USER_UID,
      userName: 'Aarav Sharma',
      email: 'user@parksmart.demo',
      phone: '+91 98765 43210',
      vehicleNumber: 'MH12AB4821',
      vehicleType: 'Car',
      slotId: 'P3',
      slotName: 'P3',
      bookingDate: tomorrow,
      startHour: 11,
      startTime: '11:00',
      duration: 2,
      endTime: '13:00',
      totalAmount: 60,
      paymentStatus: 'Pay at Parking (Demo)',
      bookingStatus: 'Confirmed',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      isDemo: true,
    },
  ];

  // Reserve tomorrow's 11:00 and 12:00 blocks for P3 so conflict checking works visibly
  const reservationBlocks: SlotReservationBlock[] = [
    {
      reservationBlockId: `P3_${tomorrow}_11`,
      slotId: 'P3',
      bookingId: `PS-${tomorrow.replace(/-/g, '')}-D208`,
      userId: DEMO_USER_UID,
      date: tomorrow,
      hour: 11,
      status: 'Reserved',
    },
    {
      reservationBlockId: `P3_${tomorrow}_12`,
      slotId: 'P3',
      bookingId: `PS-${tomorrow.replace(/-/g, '')}-D208`,
      userId: DEMO_USER_UID,
      date: tomorrow,
      hour: 12,
      status: 'Reserved',
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      activityId: 'act-1',
      userId: DEMO_USER_UID,
      action: 'BOOKING_CREATED',
      description: `Simulated reservation on P3 for ${tomorrow} (11:00 - 13:00)`,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      activityId: 'act-2',
      userId: DEMO_USER_UID,
      action: 'BOOKING_COMPLETED',
      description: `Completed parking session at slot P5 on ${twoDaysAgo}`,
      timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      activityId: 'act-3',
      userId: DEMO_ADMIN_UID,
      action: 'SYSTEM_INIT',
      description: `Demo parking grid initialized for ${today} (6 slots)`,
      timestamp: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
  ];

  return { users, slots, bookings, reservationBlocks, activityLogs };
}

type Listener = () => void;

class DemoStore {
  private state: DemoState;
  private listeners = new Set<Listener>();

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): DemoState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (Array.isArray(parsed.slots) && parsed.slots.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh demo seed
    }
    const initial = buildInitialDemoState();
    this.persist(initial);
    return initial;
  }

  private persist(nextState: DemoState): void {
    this.state = nextState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
    this.listeners.forEach((fn) => fn());
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): DemoState {
    return this.state;
  }

  reset(): void {
    const initial = buildInitialDemoState();
    this.persist(initial);
  }

  getCurrentUid(): string | null {
    try {
      return localStorage.getItem(DEMO_AUTH_KEY);
    } catch {
      return null;
    }
  }

  setCurrentUid(uid: string | null): void {
    try {
      if (uid) {
        localStorage.setItem(DEMO_AUTH_KEY, uid);
      } else {
        localStorage.removeItem(DEMO_AUTH_KEY);
      }
    } catch {
      // Ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  getUserByUid(uid: string): UserProfile | undefined {
    return this.state.users.find((u) => u.uid === uid);
  }

  loginDemo(email: string): UserProfile {
    const normalized = email.trim().toLowerCase();
    const existing = this.state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!existing) {
      throw new Error('No demo account found with that email. Use Quick Demo Sign-In or create a new demo account.');
    }
    if (existing.disabled) {
      throw new Error('This account has been suspended by an administrator.');
    }
    this.setCurrentUid(existing.uid);
    return existing;
  }

  registerDemo(input: {
    fullName: string;
    email: string;
    phone: string;
    vehicleNumber?: string;
  }): UserProfile {
    const normalized = input.email.trim().toLowerCase();
    if (this.state.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists in Demo Mode.');
    }
    const newUser: UserProfile = {
      uid: `demo-user-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: normalized,
      phone: input.phone.trim(),
      vehicleNumber: (input.vehicleNumber || '').trim().toUpperCase(),
      role: 'user',
      disabled: false,
      createdAt: new Date().toISOString(),
    };
    this.persist({
      ...this.state,
      users: [...this.state.users, newUser],
    });
    this.setCurrentUid(newUser.uid);
    return newUser;
  }

  updateUserProfile(uid: string, updates: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'vehicleNumber'>>): UserProfile {
    const idx = this.state.users.findIndex((u) => u.uid === uid);
    if (idx === -1) throw new Error('User not found.');
    const updated: UserProfile = {
      ...this.state.users[idx],
      ...updates,
      vehicleNumber: (updates.vehicleNumber ?? this.state.users[idx].vehicleNumber).toUpperCase(),
    };
    const nextUsers = [...this.state.users];
    nextUsers[idx] = updated;
    this.persist({ ...this.state, users: nextUsers });
    return updated;
  }

  setUserAccess(targetUid: string, disabled: boolean): void {
    const nextUsers = this.state.users.map((u) =>
      u.uid === targetUid ? { ...u, disabled } : u
    );
    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: this.getCurrentUid() || DEMO_ADMIN_UID,
      action: 'ADMIN_USER_ACCESS',
      description: `${disabled ? 'Suspended' : 'Restored'} access for user ${targetUid}`,
      timestamp: new Date().toISOString(),
    };
    this.persist({
      ...this.state,
      users: nextUsers,
      activityLogs: [log, ...this.state.activityLogs],
    });
  }

  createBooking(uid: string, payload: CreateBookingPayload): Booking {
    const slot = this.state.slots.find((s) => s.slotId === payload.slotId);
    if (!slot) {
      throw new Error(`Parking slot ${payload.slotId} does not exist.`);
    }
    if (slot.status === 'Maintenance') {
      throw new Error(`Slot ${slot.slotName} is currently under maintenance.`);
    }
    if (slot.status === 'Occupied') {
      throw new Error(`Slot ${slot.slotName} is currently occupied.`);
    }
    if (payload.startHour + payload.duration > 24) {
      throw new Error('Booking duration cannot extend past 24:00 on the selected date.');
    }

    if (
      hasTimeBlockConflict(
        this.state.reservationBlocks,
        payload.slotId,
        payload.bookingDate,
        payload.startHour,
        payload.duration
      )
    ) {
      throw new Error(
        `Slot ${slot.slotName} already has a reservation overlapping ${formatHour(payload.startHour)} - ${formatHour(
          payload.startHour + payload.duration
        )} on ${payload.bookingDate}.`
      );
    }

    const bookingId = generateBookingId(payload.bookingDate);
    const totalAmount = calculateParkingTotal(payload.duration, slot.hourlyRate);
    const startTime = formatHour(payload.startHour);
    const endTime = formatHour(payload.startHour + payload.duration);

    const newBooking: Booking = {
      bookingId,
      userId: uid,
      userName: payload.userName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      vehicleNumber: payload.vehicleNumber.trim().toUpperCase(),
      vehicleType: payload.vehicleType,
      slotId: slot.slotId,
      slotName: slot.slotName,
      bookingDate: payload.bookingDate,
      startHour: payload.startHour,
      startTime,
      duration: payload.duration,
      endTime,
      totalAmount,
      paymentStatus: 'Pay at Parking (Demo - Simulated)',
      bookingStatus: 'Confirmed',
      createdAt: new Date().toISOString(),
      isDemo: true,
    };

    const newBlocks: SlotReservationBlock[] = [];
    for (let h = payload.startHour; h < payload.startHour + payload.duration; h++) {
      newBlocks.push({
        reservationBlockId: `${slot.slotId}_${payload.bookingDate}_${h}`,
        slotId: slot.slotId,
        bookingId,
        userId: uid,
        date: payload.bookingDate,
        hour: h,
        status: 'Reserved',
      });
    }

    // Remove any previously released block docs with same IDs so state stays clean
    const newBlockIds = new Set(newBlocks.map((b) => b.reservationBlockId));
    const filteredBlocks = this.state.reservationBlocks.filter(
      (b) => !newBlockIds.has(b.reservationBlockId)
    );

    const today = getTodayDateString();
    const nextSlots = this.state.slots.map((s) =>
      s.slotId === slot.slotId && payload.bookingDate === today && s.status === 'Available'
        ? { ...s, status: 'Reserved' as SlotStatus }
        : s
    );

    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: uid,
      action: 'BOOKING_CREATED',
      description: `Simulated booking ${bookingId} for ${slot.slotName} on ${payload.bookingDate} (${startTime} - ${endTime})`,
      timestamp: new Date().toISOString(),
    };

    this.persist({
      ...this.state,
      slots: nextSlots,
      bookings: [newBooking, ...this.state.bookings],
      reservationBlocks: [...filteredBlocks, ...newBlocks],
      activityLogs: [log, ...this.state.activityLogs],
    });

    return newBooking;
  }

  cancelBooking(uid: string, bookingId: string, isAdmin: boolean): void {
    const booking = this.state.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) throw new Error('Booking not found.');
    if (booking.userId !== uid && !isAdmin) {
      throw new Error('You are not authorized to cancel this booking.');
    }
    if (booking.bookingStatus === 'Cancelled') {
      throw new Error('Booking is already cancelled.');
    }
    if (booking.bookingStatus === 'Completed') {
      throw new Error('Completed bookings cannot be cancelled.');
    }

    const nextBookings = this.state.bookings.map((b) =>
      b.bookingId === bookingId ? { ...b, bookingStatus: 'Cancelled' as const } : b
    );

    const nextBlocks = this.state.reservationBlocks.map((block) =>
      block.bookingId === bookingId ? { ...block, status: 'Released' as const } : block
    );

    const today = getTodayDateString();
    const hasRemainingToday = nextBlocks.some(
      (block) =>
        block.slotId === booking.slotId &&
        block.date === today &&
        block.status === 'Reserved'
    );

    const nextSlots = this.state.slots.map((s) =>
      s.slotId === booking.slotId && s.status === 'Reserved' && !hasRemainingToday
        ? { ...s, status: 'Available' as SlotStatus }
        : s
    );

    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: uid,
      action: 'BOOKING_CANCELLED',
      description: `Cancelled simulated booking ${bookingId} (${booking.slotName || booking.slotId})`,
      timestamp: new Date().toISOString(),
    };

    this.persist({
      ...this.state,
      slots: nextSlots,
      bookings: nextBookings,
      reservationBlocks: nextBlocks,
      activityLogs: [log, ...this.state.activityLogs],
    });
  }

  createSlot(input: Omit<ParkingSlot, 'createdAt'>): void {
    const normalizedId = input.slotId.trim().toUpperCase();
    if (this.state.slots.some((s) => s.slotId === normalizedId)) {
      throw new Error(`Slot ${normalizedId} already exists.`);
    }
    const newSlot: ParkingSlot = {
      ...input,
      slotId: normalizedId,
      slotName: input.slotName.trim() || normalizedId,
      createdAt: new Date().toISOString(),
    };
    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: this.getCurrentUid() || DEMO_ADMIN_UID,
      action: 'ADMIN_SLOT_CREATE',
      description: `Added parking slot ${newSlot.slotName}`,
      timestamp: new Date().toISOString(),
    };
    this.persist({
      ...this.state,
      slots: [...this.state.slots, newSlot],
      activityLogs: [log, ...this.state.activityLogs],
    });
  }

  updateSlot(slotId: string, updates: Partial<Omit<ParkingSlot, 'slotId' | 'createdAt'>>): void {
    const nextSlots = this.state.slots.map((s) =>
      s.slotId === slotId ? { ...s, ...updates } : s
    );
    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: this.getCurrentUid() || DEMO_ADMIN_UID,
      action: 'ADMIN_SLOT_UPDATE',
      description: `Updated slot ${slotId}${updates.status ? ` status to ${updates.status}` : ''}`,
      timestamp: new Date().toISOString(),
    };
    this.persist({
      ...this.state,
      slots: nextSlots,
      activityLogs: [log, ...this.state.activityLogs],
    });
  }

  deleteSlot(slotId: string): void {
    const nextSlots = this.state.slots.filter((s) => s.slotId !== slotId);
    const log: ActivityLog = {
      activityId: `act-${Date.now()}`,
      userId: this.getCurrentUid() || DEMO_ADMIN_UID,
      action: 'ADMIN_SLOT_DELETE',
      description: `Deleted slot ${slotId}`,
      timestamp: new Date().toISOString(),
    };
    this.persist({
      ...this.state,
      slots: nextSlots,
      activityLogs: [log, ...this.state.activityLogs],
    });
  }
}

export const demoStore = new DemoStore();
