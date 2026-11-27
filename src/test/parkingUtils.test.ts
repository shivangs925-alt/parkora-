import { describe, expect, it } from 'vitest';
import {
  calculateParkingTotal,
  formatCurrency,
  formatHour,
  getEffectiveSlotStatus,
  getMaxDurationForStartHour,
  hasTimeBlockConflict,
} from '../utils/parkingUtils';
import {
  isValidEmail,
  isValidPhone,
  isValidVehicleNumber,
  validatePassword,
} from '../utils/validation';
import { ParkingSlot, SlotReservationBlock } from '../types';

describe('parkingUtils', () => {
  it('calculates total parking price automatically at ₹30/hr', () => {
    expect(calculateParkingTotal(1)).toBe(30);
    expect(calculateParkingTotal(2)).toBe(60);
    expect(calculateParkingTotal(3)).toBe(90);
    expect(calculateParkingTotal(4)).toBe(120);
    expect(calculateParkingTotal(0)).toBe(0);
    expect(formatCurrency(120)).toBe('₹120');
  });

  it('formats hours on the hour and clamps max duration within same day', () => {
    expect(formatHour(9)).toBe('09:00');
    expect(formatHour(14)).toBe('14:00');
    expect(getMaxDurationForStartHour(10)).toBe(12);
    expect(getMaxDurationForStartHour(21)).toBe(3);
  });

  it('detects overlapping hourly time blocks accurately', () => {
    const blocks: SlotReservationBlock[] = [
      {
        reservationBlockId: 'P2_2026-12-01_10',
        slotId: 'P2',
        bookingId: 'PS-1',
        userId: 'u1',
        date: '2026-12-01',
        hour: 10,
        status: 'Reserved',
      },
      {
        reservationBlockId: 'P2_2026-12-01_11',
        slotId: 'P2',
        bookingId: 'PS-1',
        userId: 'u1',
        date: '2026-12-01',
        hour: 11,
        status: 'Reserved',
      },
      {
        reservationBlockId: 'P2_2026-12-01_14',
        slotId: 'P2',
        bookingId: 'PS-2',
        userId: 'u1',
        date: '2026-12-01',
        hour: 14,
        status: 'Released',
      },
    ];

    expect(hasTimeBlockConflict(blocks, 'P2', '2026-12-01', 9, 2)).toBe(true); // overlaps 10
    expect(hasTimeBlockConflict(blocks, 'P2', '2026-12-01', 11, 2)).toBe(true); // overlaps 11
    expect(hasTimeBlockConflict(blocks, 'P2', '2026-12-01', 12, 2)).toBe(false);
    expect(hasTimeBlockConflict(blocks, 'P2', '2026-12-01', 14, 2)).toBe(false); // Released ignored
  });

  it('computes effective slot status respecting Occupied and Maintenance', () => {
    const availableSlot: ParkingSlot = {
      slotId: 'P2',
      slotName: 'P2',
      status: 'Available',
      location: 'Zone A',
      hourlyRate: 30,
      createdAt: '',
    };
    const occupiedSlot: ParkingSlot = { ...availableSlot, slotId: 'P1', status: 'Occupied' };
    const maintSlot: ParkingSlot = { ...availableSlot, slotId: 'P3', status: 'Maintenance' };

    expect(getEffectiveSlotStatus(occupiedSlot, [], '2026-12-01', 10, 2)).toBe('Occupied');
    expect(getEffectiveSlotStatus(maintSlot, [], '2026-12-01', 10, 2)).toBe('Maintenance');
    expect(getEffectiveSlotStatus(availableSlot, [], '2026-12-01', 10, 2)).toBe('Available');
  });
});

describe('validation helpers', () => {
  it('validates email, phone, vehicle plates, and password length', () => {
    expect(isValidEmail('driver@parksmart.io')).toBe(true);
    expect(isValidEmail('bad-email')).toBe(false);
    expect(isValidPhone('+91 98765 43210')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
    expect(isValidVehicleNumber('MH12AB4821')).toBe(true);
    expect(isValidVehicleNumber('A')).toBe(false);
    expect(validatePassword('12345')).not.toBeNull();
    expect(validatePassword('123456')).toBeNull();
  });
});
