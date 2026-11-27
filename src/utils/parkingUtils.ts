import { ParkingSlot, SlotReservationBlock, SlotStatus } from '../types';

export const DEFAULT_HOURLY_RATE = 30;

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function calculateParkingTotal(durationHours: number, hourlyRate: number = DEFAULT_HOURLY_RATE): number {
  if (!Number.isFinite(durationHours) || durationHours <= 0) return 0;
  return Math.round(durationHours * hourlyRate);
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateString(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getReservedHoursForSlot(
  blocks: SlotReservationBlock[],
  slotId: string,
  date: string
): Set<number> {
  const reserved = new Set<number>();
  for (const block of blocks) {
    if (block.slotId === slotId && block.date === date && block.status === 'Reserved') {
      reserved.add(block.hour);
    }
  }
  return reserved;
}

export function hasTimeBlockConflict(
  blocks: SlotReservationBlock[],
  slotId: string,
  date: string,
  startHour: number,
  duration: number
): boolean {
  const reservedHours = getReservedHoursForSlot(blocks, slotId, date);
  for (let h = startHour; h < startHour + duration; h++) {
    if (reservedHours.has(h)) {
      return true;
    }
  }
  return false;
}

/**
 * Computes effective slot status for a selected date/time window.
 * Base status Occupied / Maintenance always overrides availability.
 * If base status is Available or Reserved, checks actual hourly reservation blocks
 * for the requested window when a window is specified.
 */
export function getEffectiveSlotStatus(
  slot: ParkingSlot,
  blocks: SlotReservationBlock[],
  date?: string,
  startHour?: number,
  duration?: number
): SlotStatus {
  if (slot.status === 'Maintenance' || slot.status === 'Occupied') {
    return slot.status;
  }
  if (date !== undefined && startHour !== undefined && duration !== undefined) {
    if (hasTimeBlockConflict(blocks, slot.slotId, date, startHour, duration)) {
      return 'Reserved';
    }
    return 'Available';
  }
  return slot.status;
}

export function generateBookingId(bookingDate: string): string {
  const datePart = bookingDate.replace(/-/g, '');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PS-${datePart}-${suffix}`;
}

export function getMaxDurationForStartHour(startHour: number): number {
  return Math.min(12, 24 - startHour);
}
