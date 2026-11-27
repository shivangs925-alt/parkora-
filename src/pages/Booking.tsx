import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useParkingSlots } from '../hooks/useParkingSlots';
import { createBooking } from '../services/bookingService';
import type { Booking as BookingRecord, VehicleType } from '../types';
import {
  calculateParkingTotal,
  formatCurrency,
  formatHour,
  getEffectiveSlotStatus,
  getMaxDurationForStartHour,
  getTodayDateString,
  hasTimeBlockConflict,
} from '../utils/parkingUtils';
import { getErrorMessage, isValidEmail, isValidPhone, isValidVehicleNumber } from '../utils/validation';

export function Booking() {
  const [searchParams] = useSearchParams();
  const { user, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const initialDate = searchParams.get('date') || getTodayDateString();
  const initialHour = Math.min(23, Math.max(0, Number(searchParams.get('startHour') ?? 10)));
  const initialDuration = Math.max(1, Number(searchParams.get('duration') ?? 2));

  const [bookingDate, setBookingDate] = useState(initialDate);
  const [startHour, setStartHour] = useState(initialHour);
  const [duration, setDuration] = useState(
    Math.min(initialDuration, getMaxDurationForStartHour(initialHour))
  );
  const [slotId, setSlotId] = useState(searchParams.get('slotId') || '');

  const [userName, setUserName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Car');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const { slots, reservationBlocks } = useParkingSlots(bookingDate);

  useEffect(() => {
    if (user) {
      setUserName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone);
      setVehicleNumber((prev) => prev || user.vehicleNumber);
    }
  }, [user]);

  useEffect(() => {
    if (!slotId && slots.length > 0) {
      const firstOpen = slots.find(
        (s) =>
          getEffectiveSlotStatus(s, reservationBlocks, bookingDate, startHour, duration) ===
          'Available'
      );
      if (firstOpen) setSlotId(firstOpen.slotId);
    }
  }, [slots, slotId, reservationBlocks, bookingDate, startHour, duration]);

  const maxDuration = getMaxDurationForStartHour(startHour);
  const clampedDuration = Math.min(duration, maxDuration);

  const selectedSlot = slots.find((s) => s.slotId === slotId);
  const hourlyRate = selectedSlot?.hourlyRate ?? 30;
  const totalAmount = calculateParkingTotal(clampedDuration, hourlyRate);

  const slotStatus = selectedSlot
    ? getEffectiveSlotStatus(
        selectedSlot,
        reservationBlocks,
        bookingDate,
        startHour,
        clampedDuration
      )
    : null;

  const hasConflict = useMemo(() => {
    if (!selectedSlot) return false;
    if (selectedSlot.status === 'Occupied' || selectedSlot.status === 'Maintenance') return true;
    return hasTimeBlockConflict(
      reservationBlocks,
      selectedSlot.slotId,
      bookingDate,
      startHour,
      clampedDuration
    );
  }, [selectedSlot, reservationBlocks, bookingDate, startHour, clampedDuration]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('You must be signed in to confirm a booking.');
      return;
    }
    if (!slotId || !selectedSlot) {
      setError('Please select a parking slot.');
      return;
    }
    if (userName.trim().length < 2) {
      setError('Customer name is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!isValidVehicleNumber(vehicleNumber)) {
      setError('Enter a valid vehicle registration number (e.g. MH12AB4821).');
      return;
    }
    if (hasConflict || slotStatus !== 'Available') {
      const msg = `Slot ${selectedSlot.slotName} is unavailable for ${formatHour(
        startHour
      )} – ${formatHour(startHour + clampedDuration)} on ${bookingDate}.`;
      setError(msg);
      showToast('error', 'Slot Unavailable', msg);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBooking(user.uid, {
        slotId,
        bookingDate,
        startHour,
        duration: clampedDuration,
        userName,
        email,
        phone,
        vehicleNumber,
        vehicleType,
      });
      setConfirmedBooking(created);
      showToast(
        'success',
        'Reservation Confirmed!',
        `Booking ${created.bookingId} locked for Slot ${created.slotName || created.slotId}.`
      );
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Unable to complete booking. Please try another time slot.');
      setError(msg);
      showToast('error', 'Booking Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <AppLayout
        title="Booking Confirmed"
        subtitle="Your parking time blocks are now reserved"
      >
        <div className="max-w-2xl mx-auto ps-card p-6 sm:p-8 space-y-6 border-emerald-500/40">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-display font-bold text-2xl text-white">
              Spot Reserved Successfully!
            </h2>
            <p className="text-sm text-[#AAB6C2]">
              {confirmedBooking.isDemo
                ? 'Simulated Demo Mode booking confirmed locally.'
                : 'Your reservation is persisted in Cloud Firestore.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#101820] border border-[#2A4050] space-y-3 text-sm">
            <div className="flex justify-between items-center pb-3 border-b border-[#2A4050]">
              <span className="text-[#AAB6C2]">Booking ID</span>
              <span className="font-mono font-bold text-[#A8ED65] text-base">
                {confirmedBooking.bookingId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Customer</span>
              <span className="text-white font-medium">{confirmedBooking.userName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Parking Slot</span>
              <span className="text-white font-semibold">
                {confirmedBooking.slotName || confirmedBooking.slotId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Vehicle</span>
              <span className="text-white font-mono">
                {confirmedBooking.vehicleNumber} ({confirmedBooking.vehicleType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Schedule</span>
              <span className="text-white">
                {confirmedBooking.bookingDate} &bull; {confirmedBooking.startTime} –{' '}
                {confirmedBooking.endTime} ({confirmedBooking.duration}h)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Payment Status</span>
              <span className="text-[#54D6B5] font-medium">{confirmedBooking.paymentStatus}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#2A4050]">
              <span className="text-white font-semibold">Total Amount</span>
              <span className="font-display font-bold text-xl text-[#A8ED65]">
                {formatCurrency(confirmedBooking.totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/my-bookings" className="ps-btn-primary">
              View My Bookings
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="ps-btn-secondary"
            >
              Book Another Slot
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Reserve Parking Slot"
      subtitle="Hourly reservations at ₹30/hr with atomic double-booking protection"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleConfirmBooking}
          className="lg:col-span-8 ps-card p-6 sm:p-7 space-y-6"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <h2 className="font-display font-semibold text-base text-white mb-4">
              1. Driver & Vehicle Information
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="ps-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="ps-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="ps-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Vehicle Registration Number *
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="MH12AB4821"
                  className="ps-input font-mono uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Vehicle Type *
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                  className="ps-input"
                >
                  <option value="Car">Car / Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="EV">Electric Vehicle (EV)</option>
                  <option value="Bike">Two-Wheeler / Bike</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#2A4050]">
            <h2 className="font-display font-semibold text-base text-white mb-4">
              2. Parking Slot & Schedule
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Parking Slot *
                </label>
                <select
                  value={slotId}
                  onChange={(e) => setSlotId(e.target.value)}
                  className="ps-input"
                  required
                >
                  <option value="" disabled>
                    Select a parking bay
                  </option>
                  {slots.map((s) => {
                    const st = getEffectiveSlotStatus(
                      s,
                      reservationBlocks,
                      bookingDate,
                      startHour,
                      clampedDuration
                    );
                    return (
                      <option key={s.slotId} value={s.slotId}>
                        {s.slotName} — {st} ({formatCurrency(s.hourlyRate)}/hr)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Booking Date *
                </label>
                <input
                  type="date"
                  min={getTodayDateString()}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="ps-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Start Time (On the hour) *
                </label>
                <select
                  value={startHour}
                  onChange={(e) => {
                    const nextH = Number(e.target.value);
                    setStartHour(nextH);
                    const nextMax = getMaxDurationForStartHour(nextH);
                    if (duration > nextMax) setDuration(nextMax);
                  }}
                  className="ps-input"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                  Duration *
                </label>
                <select
                  value={clampedDuration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="ps-input"
                >
                  {Array.from({ length: maxDuration }, (_, i) => i + 1).map((hrs) => (
                    <option key={hrs} value={hrs}>
                      {hrs} Hour{hrs > 1 ? 's' : ''} ({formatCurrency(hrs * hourlyRate)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="text-[11px] text-[#AAB6C2] mt-3 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#54D6B5] shrink-0" />
              Users select start times strictly on the hour. Time blocks are verified atomically on
              submission.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting || hasConflict || !selectedSlot}
            className="ps-btn-primary w-full py-3.5 text-base"
          >
            <CalendarCheck className="w-5 h-5" />
            {submitting
              ? 'Verifying & Locking Slot...'
              : `Confirm Booking (${formatCurrency(totalAmount)})`}
          </button>
        </form>

        {/* Live Fare Summary Card */}
        <aside className="lg:col-span-4 ps-card p-6 space-y-5 sticky top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white">Booking Summary</h2>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                slotStatus === 'Available'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                  : 'bg-red-500/15 text-red-400 border-red-500/40'
              }`}
            >
              {slotStatus || 'Select Slot'}
            </span>
          </div>

          <div className="space-y-3 text-sm bg-[#101820] rounded-xl p-4 border border-[#2A4050]">
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Selected Slot</span>
              <span className="text-white font-semibold">
                {selectedSlot ? selectedSlot.slotName : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Date</span>
              <span className="text-white">{bookingDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Time Window</span>
              <span className="text-white">
                {formatHour(startHour)} – {formatHour(startHour + clampedDuration)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#AAB6C2]">Rate × Duration</span>
              <span className="text-white">
                {formatCurrency(hourlyRate)} × {clampedDuration} hr
              </span>
            </div>
            <div className="pt-3 border-t border-[#2A4050] flex justify-between items-center">
              <span className="font-semibold text-white">Total Payable</span>
              <span className="font-display font-bold text-2xl text-[#A8ED65]">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#172532] border border-[#2A4050] space-y-2 text-xs">
            <div className="flex items-center gap-2 text-[#54D6B5] font-semibold">
              <CreditCard className="w-4 h-4" />
              <span>Pay at Parking (Demo Payment)</span>
            </div>
            <p className="text-[#AAB6C2] leading-relaxed">
              No online payment gateway is charged. Your reservation uses demonstration payment
              status{isDemoMode ? ' in simulated Demo Mode' : ''}.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#AAB6C2]">
            <ShieldCheck className="w-4 h-4 text-[#A8ED65] shrink-0" />
            <span>Protected against concurrent duplicate reservations.</span>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
