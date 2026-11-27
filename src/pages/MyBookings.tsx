import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Search, ArrowUpDown, X } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { BookingCard } from '../components/BookingCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useUserBookings } from '../hooks/useBookings';
import { cancelBooking } from '../services/bookingService';
import { Booking, BookingStatus } from '../types';
import { formatCurrency } from '../utils/parkingUtils';
import { getErrorMessage } from '../utils/validation';

export function MyBookings() {
  const { user, isAdmin } = useAuth();
  const { bookings, loading, error } = useUserBookings(user?.uid);
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
        if (!q) return true;
        return (
          b.bookingId.toLowerCase().includes(q) ||
          b.vehicleNumber.toLowerCase().includes(q) ||
          (b.slotName || b.slotId).toLowerCase().includes(q) ||
          b.bookingDate.includes(q)
        );
      })
      .sort((a, b) =>
        sortOrder === 'desc'
          ? b.bookingDate.localeCompare(a.bookingDate) || b.startHour - a.startHour
          : a.bookingDate.localeCompare(b.bookingDate) || a.startHour - b.startHour
      );
  }, [bookings, searchQuery, statusFilter, sortOrder]);

  const handleCancel = async (booking: Booking) => {
    if (!user) return;
    setCancellingId(booking.bookingId);
    try {
      await cancelBooking(user.uid, booking.bookingId, isAdmin);
      showToast(
        'info',
        'Booking Cancelled',
        `Reservation ${booking.bookingId} cancelled and reserved time blocks released.`
      );
      if (selectedBooking?.bookingId === booking.bookingId) {
        setSelectedBooking({ ...booking, bookingStatus: 'Cancelled' });
      }
    } catch (err: unknown) {
      showToast('error', 'Cancellation Failed', getErrorMessage(err, 'Could not cancel booking.'));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <AppLayout
      title="My Bookings"
      subtitle="Search, inspect, and manage your parking reservations"
      actions={
        <Link to="/booking" className="ps-btn-primary text-xs sm:text-sm py-2 px-3.5">
          <CalendarPlus className="w-4 h-4" />
          New Booking
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Search, Filter, Sort Controls */}
        <div className="ps-card p-4 sm:p-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#AAB6C2] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Booking ID, vehicle number, slot, or date..."
              className="ps-input pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | BookingStatus)}
              className="ps-input w-auto"
              aria-label="Filter by booking status"
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              className="ps-btn-secondary text-xs py-2.5 px-3.5"
            >
              <ArrowUpDown className="w-4 h-4 text-[#54D6B5]" />
              Date: {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/35 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-52 rounded-2xl bg-[#1D303D] animate-pulse border border-[#2A4050]"
              />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="ps-card p-12 text-center space-y-3">
            <p className="text-lg font-display font-semibold text-white">No bookings found</p>
            <p className="text-sm text-[#AAB6C2]">
              {bookings.length === 0
                ? 'You have not made any parking reservations yet.'
                : 'No bookings match your current search or filter.'}
            </p>
            <Link to="/parking" className="ps-btn-primary inline-flex">
              Find Available Parking
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking.bookingId}
                booking={booking}
                onViewDetails={(b) => setSelectedBooking(b)}
                onCancel={handleCancel}
                cancelling={cancellingId === booking.bookingId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="ps-card max-w-md w-full p-6 space-y-5 relative">
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              className="absolute right-4 top-4 text-[#AAB6C2] hover:text-white"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs uppercase tracking-wider text-[#54D6B5] font-semibold">
                Digital Parking Pass
              </span>
              <h3 className="font-mono font-bold text-xl text-[#A8ED65] mt-0.5">
                {selectedBooking.bookingId}
              </h3>
            </div>

            <div className="space-y-2.5 text-sm bg-[#101820] p-4 rounded-xl border border-[#2A4050]">
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Driver</span>
                <span className="text-white">{selectedBooking.userName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Email</span>
                <span className="text-white">{selectedBooking.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Vehicle</span>
                <span className="text-white font-mono">
                  {selectedBooking.vehicleNumber} ({selectedBooking.vehicleType})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Slot</span>
                <span className="text-white font-semibold">
                  {selectedBooking.slotName || selectedBooking.slotId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Date & Time</span>
                <span className="text-white">
                  {selectedBooking.bookingDate} ({selectedBooking.startTime} –{' '}
                  {selectedBooking.endTime})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Duration</span>
                <span className="text-white">{selectedBooking.duration} Hour(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Payment</span>
                <span className="text-[#54D6B5]">{selectedBooking.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB6C2]">Status</span>
                <span className="font-semibold text-white">{selectedBooking.bookingStatus}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#2A4050]">
                <span className="text-white font-semibold">Total</span>
                <span className="font-bold text-lg text-[#A8ED65]">
                  {formatCurrency(selectedBooking.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              {(selectedBooking.bookingStatus === 'Confirmed' ||
                selectedBooking.bookingStatus === 'Active') && (
                <button
                  type="button"
                  disabled={cancellingId === selectedBooking.bookingId}
                  onClick={() => handleCancel(selectedBooking)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35"
                >
                  Cancel Reservation
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="ps-btn-secondary text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
