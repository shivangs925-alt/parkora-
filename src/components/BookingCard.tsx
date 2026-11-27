import { Calendar, Clock, Car, MapPin, Eye, XCircle } from 'lucide-react';
import { Booking, BookingStatus } from '../types';
import { formatCurrency } from '../utils/parkingUtils';

interface BookingCardProps {
  booking: Booking;
  onViewDetails: (booking: Booking) => void;
  onCancel?: (booking: Booking) => void;
  cancelling?: boolean;
}

const statusBadges: Record<BookingStatus, string> = {
  Confirmed: 'bg-[#54D6B5]/15 text-[#54D6B5] border-[#54D6B5]/40',
  Active: 'bg-[#A8ED65]/15 text-[#A8ED65] border-[#A8ED65]/40',
  Completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
  Cancelled: 'bg-red-500/15 text-red-400 border-red-500/40',
};

export function BookingCard({
  booking,
  onViewDetails,
  onCancel,
  cancelling = false,
}: BookingCardProps) {
  const canCancel =
    booking.bookingStatus === 'Confirmed' || booking.bookingStatus === 'Active';

  return (
    <div className="ps-card-hover p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold text-[#A8ED65]">
              {booking.bookingId}
            </span>
            {booking.isDemo && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#54D6B5]/15 text-[#54D6B5] border border-[#54D6B5]/30">
                SIMULATED
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-white mt-1">{booking.userName}</p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold border ${
            statusBadges[booking.bookingStatus]
          }`}
        >
          {booking.bookingStatus}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs bg-[#101820]/60 rounded-xl p-3.5 border border-[#2A4050]/70">
        <div className="flex items-center gap-2 text-[#AAB6C2]">
          <MapPin className="w-3.5 h-3.5 text-[#54D6B5] shrink-0" />
          <span>
            Slot <strong className="text-white">{booking.slotName || booking.slotId}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 text-[#AAB6C2]">
          <Car className="w-3.5 h-3.5 text-[#54D6B5] shrink-0" />
          <span className="truncate font-mono text-white">{booking.vehicleNumber}</span>
        </div>
        <div className="flex items-center gap-2 text-[#AAB6C2]">
          <Calendar className="w-3.5 h-3.5 text-[#A8ED65] shrink-0" />
          <span className="text-white">{booking.bookingDate}</span>
        </div>
        <div className="flex items-center gap-2 text-[#AAB6C2]">
          <Clock className="w-3.5 h-3.5 text-[#A8ED65] shrink-0" />
          <span className="text-white">
            {booking.startTime} – {booking.endTime} ({booking.duration}h)
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#2A4050]">
        <div>
          <p className="text-[11px] text-[#AAB6C2]">{booking.paymentStatus}</p>
          <p className="text-lg font-bold font-display text-white">
            {formatCurrency(booking.totalAmount)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(booking)}
            className="ps-btn-secondary px-3 py-2 text-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            Details
          </button>
          {canCancel && onCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancel(booking)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35 transition-colors disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              {cancelling ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
