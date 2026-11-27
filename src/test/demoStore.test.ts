import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_UID, DEMO_USER_UID, demoStore } from '../services/demoStore';
import { getOffsetDateString } from '../utils/parkingUtils';

describe('demoStore booking engine & conflict protection', () => {
  beforeEach(() => {
    demoStore.reset();
  });

  it('seeds initial 6 slots with exact required statuses', () => {
    const slots = demoStore.getState().slots;
    expect(slots).toHaveLength(6);
    const statusById = Object.fromEntries(slots.map((s) => [s.slotId, s.status]));
    expect(statusById).toEqual({
      P1: 'Occupied',
      P2: 'Available',
      P3: 'Available',
      P4: 'Occupied',
      P5: 'Available',
      P6: 'Available',
    });
  });

  it('creates a booking, prevents overlapping double-booking, and releases blocks on cancellation', () => {
    const futureDate = getOffsetDateString(3);

    const booking = demoStore.createBooking(DEMO_USER_UID, {
      slotId: 'P2',
      bookingDate: futureDate,
      startHour: 9,
      duration: 3,
      userName: 'Aarav Sharma',
      email: 'user@parksmart.demo',
      phone: '9876543210',
      vehicleNumber: 'MH12AB4821',
      vehicleType: 'Car',
    });

    expect(booking.totalAmount).toBe(90);
    expect(booking.startTime).toBe('09:00');
    expect(booking.endTime).toBe('12:00');
    expect(booking.bookingStatus).toBe('Confirmed');

    // Attempt overlapping booking by a second user
    expect(() =>
      demoStore.createBooking('demo-user-002', {
        slotId: 'P2',
        bookingDate: futureDate,
        startHour: 11,
        duration: 2,
        userName: 'Priya Nair',
        email: 'priya@parksmart.demo',
        phone: '9811122334',
        vehicleNumber: 'KA01MX9021',
        vehicleType: 'EV',
      })
    ).toThrow(/already has a reservation/i);

    // Cancel booking and verify blocks are released so another user can book
    demoStore.cancelBooking(DEMO_USER_UID, booking.bookingId, false);
    const updated = demoStore.getState().bookings.find((b) => b.bookingId === booking.bookingId);
    expect(updated?.bookingStatus).toBe('Cancelled');

    const secondBooking = demoStore.createBooking('demo-user-002', {
      slotId: 'P2',
      bookingDate: futureDate,
      startHour: 11,
      duration: 2,
      userName: 'Priya Nair',
      email: 'priya@parksmart.demo',
      phone: '9811122334',
      vehicleNumber: 'KA01MX9021',
      vehicleType: 'EV',
    });
    expect(secondBooking.totalAmount).toBe(60);
  });

  it('prevents booking Occupied or Maintenance slots and supports admin slot CRUD', () => {
    const futureDate = getOffsetDateString(4);

    expect(() =>
      demoStore.createBooking(DEMO_USER_UID, {
        slotId: 'P1',
        bookingDate: futureDate,
        startHour: 10,
        duration: 1,
        userName: 'Aarav',
        email: 'user@parksmart.demo',
        phone: '9876543210',
        vehicleNumber: 'MH12AB4821',
        vehicleType: 'Car',
      })
    ).toThrow(/occupied/i);

    demoStore.updateSlot('P6', { status: 'Maintenance' });
    expect(() =>
      demoStore.createBooking(DEMO_USER_UID, {
        slotId: 'P6',
        bookingDate: futureDate,
        startHour: 10,
        duration: 1,
        userName: 'Aarav',
        email: 'user@parksmart.demo',
        phone: '9876543210',
        vehicleNumber: 'MH12AB4821',
        vehicleType: 'Car',
      })
    ).toThrow(/maintenance/i);

    demoStore.setCurrentUid(DEMO_ADMIN_UID);
    demoStore.createSlot({
      slotId: 'P7',
      slotName: 'P7',
      status: 'Available',
      location: 'Zone C',
      hourlyRate: 40,
    });
    expect(demoStore.getState().slots).toHaveLength(7);
  });
});
