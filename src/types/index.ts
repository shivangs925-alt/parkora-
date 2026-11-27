export type SlotStatus = 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';

export type BookingStatus = 'Confirmed' | 'Active' | 'Completed' | 'Cancelled';

export type VehicleType = 'Car' | 'SUV' | 'EV' | 'Bike';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  vehicleNumber: string;
  role: UserRole;
  disabled?: boolean;
  createdAt: string;
}

export interface ParkingSlot {
  slotId: string;
  slotName: string;
  status: SlotStatus;
  location: string;
  hourlyRate: number;
  createdAt: string;
}

export interface Booking {
  bookingId: string;
  userId: string;
  userName: string;
  email: string;
  phone?: string;
  vehicleNumber: string;
  vehicleType: VehicleType | string;
  slotId: string;
  slotName?: string;
  bookingDate: string; // YYYY-MM-DD
  startHour: number;   // 0..23
  startTime: string;   // HH:00
  duration: number;    // 1..12 hours
  endTime: string;     // HH:00
  totalAmount: number;
  paymentStatus: string;
  bookingStatus: BookingStatus;
  createdAt: string;
  isDemo?: boolean;
}

export interface SlotReservationBlock {
  reservationBlockId: string;
  slotId: string;
  bookingId: string;
  userId: string;
  date: string;
  hour: number;
  status: 'Reserved' | 'Released';
}

export interface ActivityLog {
  activityId: string;
  userId: string;
  action: string;
  description: string;
  timestamp: string;
}

export interface CreateBookingPayload {
  slotId: string;
  bookingDate: string;
  startHour: number;
  duration: number;
  userName: string;
  email: string;
  phone: string;
  vehicleNumber: string;
  vehicleType: VehicleType;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}
