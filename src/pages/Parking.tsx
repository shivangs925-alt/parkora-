import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  Info,
  MapPin,
  Timer,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { Navbar } from '../components/Navbar';
import { ParkingSlot } from '../components/ParkingSlot';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useParkingSlots } from '../hooks/useParkingSlots';
import {
  calculateParkingTotal,
  formatCurrency,
  formatHour,
  getEffectiveSlotStatus,
  getMaxDurationForStartHour,
  getReservedHoursForSlot,
  getTodayDateString,
} from '../utils/parkingUtils';

export function Parking() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bookingDate, setBookingDate] = useState(getTodayDateString());
  const [startHour, setStartHour] = useState(10);
  const [duration, setDuration] = useState(2);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const { slots, reservationBlocks, loading, error } = useParkingSlots(bookingDate);

  const maxDuration = getMaxDurationForStartHour(startHour);
  const clampedDuration = Math.min(duration, maxDuration);

  const slotStatuses = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getEffectiveSlotStatus>>();
    for (const slot of slots) {
      map.set(
        slot.slotId,
        getEffectiveSlotStatus(slot, reservationBlocks, bookingDate, startHour, clampedDuration)
      );
    }
    return map;
  }, [slots, reservationBlocks, bookingDate, startHour, clampedDuration]);

  const summary = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let reserved = 0;
    let maintenance = 0;
    for (const slot of slots) {
      const st = slotStatuses.get(slot.slotId) || slot.status;
      if (st === 'Available') available += 1;
      else if (st === 'Occupied') occupied += 1;
      else if (st === 'Reserved') reserved += 1;
      else maintenance += 1;
    }
    return { total: slots.length, available, occupied, reserved, maintenance };
  }, [slots, slotStatuses]);

  const selectedSlot = slots.find((s) => s.slotId === selectedSlotId) || null;
  const selectedEffectiveStatus = selectedSlot
    ? slotStatuses.get(selectedSlot.slotId) || selectedSlot.status
    : null;
  const selectedReservedHours = selectedSlot
    ? getReservedHoursForSlot(reservationBlocks, selectedSlot.slotId, bookingDate)
    : new Set<number>();

  const handleProceedToBook = () => {
    if (!selectedSlot) {
      showToast('warning', 'Select a parking slot', 'Choose an available green slot first.');
      return;
    }
    if (selectedEffectiveStatus !== 'Available') {
      showToast(
        'error',
        'Slot Unavailable',
        `Slot ${selectedSlot.slotName} is ${selectedEffectiveStatus} for the chosen window.`
      );
      return;
    }
    const params = new URLSearchParams({
      slotId: selectedSlot.slotId,
      date: bookingDate,
      startHour: String(startHour),
      duration: String(clampedDuration),
    });
    navigate(`/booking?${params.toString()}`);
  };

  const content = (
    <div className="space-y-6">
      {/* Availability Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="ps-card p-4">
          <p className="text-xs text-[#AAB6C2]">Total Bays</p>
          <p className="font-display font-bold text-2xl text-white mt-1">{summary.total}</p>
        </div>
        <div className="ps-card p-4 border-emerald-500/35">
          <p className="text-xs text-emerald-400 font-medium">Available</p>
          <p className="font-display font-bold text-2xl text-emerald-400 mt-1">
            {summary.available}
          </p>
        </div>
        <div className="ps-card p-4 border-red-500/35">
          <p className="text-xs text-red-400 font-medium">Occupied</p>
          <p className="font-display font-bold text-2xl text-red-400 mt-1">
            {summary.occupied}
          </p>
        </div>
        <div className="ps-card p-4 border-amber-500/35">
          <p className="text-xs text-amber-400 font-medium">Reserved</p>
          <p className="font-display font-bold text-2xl text-amber-400 mt-1">
            {summary.reserved}
          </p>
        </div>
        <div className="ps-card p-4 col-span-2 sm:col-span-1 border-slate-500/35">
          <p className="text-xs text-slate-300 font-medium">Maintenance</p>
          <p className="font-display font-bold text-2xl text-slate-300 mt-1">
            {summary.maintenance}
          </p>
        </div>
      </div>

      {/* Time Filter Bar */}
      <div className="ps-card p-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#AAB6C2] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#A8ED65]" />
                Booking Date
              </label>
              <input
                type="date"
                min={getTodayDateString()}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="ps-input"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#AAB6C2] mb-1.5">
                <Clock className="w-3.5 h-3.5 text-[#54D6B5]" />
                Start Hour (On the hour)
              </label>
              <select
                value={startHour}
                onChange={(e) => {
                  const nextHour = Number(e.target.value);
                  setStartHour(nextHour);
                  const nextMax = getMaxDurationForStartHour(nextHour);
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
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#AAB6C2] mb-1.5">
                <Timer className="w-3.5 h-3.5 text-[#A8ED65]" />
                Duration (Hours)
              </label>
              <select
                value={clampedDuration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="ps-input"
              >
                {Array.from({ length: maxDuration }, (_, i) => i + 1).map((hrs) => (
                  <option key={hrs} value={hrs}>
                    {hrs} Hour{hrs > 1 ? 's' : ''} ({formatCurrency(hrs * 30)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#AAB6C2] pt-1 md:pt-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Reserved
            </span>
          </div>
        </div>
        <p className="text-[11px] text-[#AAB6C2] mt-3 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#54D6B5] shrink-0" />
          All reservations use hourly intervals starting on the hour ({formatHour(startHour)} –{' '}
          {formatHour(startHour + clampedDuration)}).
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/35 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Main Interactive Lot + Slot Details */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 ps-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                Interactive Parking Deck
              </h2>
              <p className="text-xs text-[#AAB6C2]">
                Tap any bay to inspect hourly schedule & reserve
              </p>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#101820] border border-[#2A4050] text-[#A8ED65]">
              Rate: ₹30/hr
            </span>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-2xl bg-[#172532] animate-pulse border border-[#2A4050]"
                />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-center py-12 text-sm text-[#AAB6C2]">
              No parking slots configured yet.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {slots.map((slot) => {
                const eff = slotStatuses.get(slot.slotId) || slot.status;
                const reservedCount = getReservedHoursForSlot(
                  reservationBlocks,
                  slot.slotId,
                  bookingDate
                ).size;
                return (
                  <ParkingSlot
                    key={slot.slotId}
                    slot={slot}
                    effectiveStatus={eff}
                    selected={selectedSlotId === slot.slotId}
                    onSelect={(s) => setSelectedSlotId(s.slotId)}
                    reservedHoursCount={reservedCount}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Slot Details Panel */}
        <div className="lg:col-span-4 ps-card p-5 sm:p-6 space-y-5 sticky top-20">
          <h2 className="font-display font-bold text-lg text-white">Slot Details</h2>

          {!selectedSlot ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-[#2A4050] rounded-xl px-4">
              <MapPin className="w-8 h-8 text-[#54D6B5] mx-auto" />
              <p className="text-sm font-medium text-white">No Slot Selected</p>
              <p className="text-xs text-[#AAB6C2]">
                Select any parking bay on the deck to inspect its hourly blocks and total rate.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-[#101820] border border-[#2A4050] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-2xl text-[#A8ED65]">
                    {selectedSlot.slotName}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#172532] border border-[#2A4050] text-white">
                    {selectedEffectiveStatus}
                  </span>
                </div>
                <p className="text-xs text-[#AAB6C2]">{selectedSlot.location}</p>
                <div className="pt-2 border-t border-[#2A4050] flex justify-between text-xs">
                  <span className="text-[#AAB6C2]">Hourly Rate</span>
                  <span className="text-white font-semibold">
                    {formatCurrency(selectedSlot.hourlyRate)}/hr
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#AAB6C2]">Selected Window</span>
                  <span className="text-white font-semibold">
                    {formatHour(startHour)} – {formatHour(startHour + clampedDuration)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-1">
                  <span className="text-[#AAB6C2]">Estimated Total</span>
                  <span className="font-bold text-[#A8ED65]">
                    {formatCurrency(calculateParkingTotal(clampedDuration, selectedSlot.hourlyRate))}
                  </span>
                </div>
              </div>

              {/* 24-Hour Block Availability Grid */}
              <div>
                <p className="text-xs font-medium text-[#AAB6C2] mb-2">
                  Hourly Schedule for {bookingDate}
                </p>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 24 }, (_, h) => {
                    const isReserved = selectedReservedHours.has(h);
                    const isInWindow = h >= startHour && h < startHour + clampedDuration;
                    return (
                      <div
                        key={h}
                        title={`${formatHour(h)} - ${isReserved ? 'Reserved' : 'Open'}`}
                        className={`text-[10px] font-mono py-1.5 rounded text-center border ${
                          isReserved
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                            : isInWindow
                            ? 'bg-[#A8ED65]/25 border-[#A8ED65] text-[#A8ED65] font-bold'
                            : 'bg-[#101820] border-[#2A4050] text-[#AAB6C2]'
                        }`}
                      >
                        {String(h).padStart(2, '0')}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceedToBook}
                disabled={selectedEffectiveStatus !== 'Available'}
                className="ps-btn-primary w-full"
              >
                {selectedEffectiveStatus === 'Available'
                  ? 'Proceed to Book Slot'
                  : `Slot ${selectedEffectiveStatus}`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (user) {
    return (
      <AppLayout
        title="Parking Lot Management"
        subtitle="Select an available bay and check hourly slot availability"
      >
        {content}
      </AppLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#101820] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Live Parking Availability
          </h1>
          <p className="text-sm text-[#AAB6C2] mt-1">
            Inspect real-time slots across ParkSmart Hub and sign in to confirm your booking.
          </p>
        </div>
        {content}
      </main>
    </div>
  );
}
