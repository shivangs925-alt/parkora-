import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarPlus,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  ParkingSquare,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/AppLayout';
import { StatisticsCard } from '../components/StatisticsCard';
import { useAuth } from '../context/AuthContext';
import { useUserActivityLogs, useUserBookings } from '../hooks/useBookings';
import { useParkingSlots } from '../hooks/useParkingSlots';
import { formatCurrency } from '../utils/parkingUtils';

export function Dashboard() {
  const { user, isDemoMode } = useAuth();
  const { bookings, loading: bookingsLoading } = useUserBookings(user?.uid);
  const { slots, loading: slotsLoading } = useParkingSlots();
  const logs = useUserActivityLogs(user?.uid);

  const stats = useMemo(() => {
    const totalBookings = bookings.length;
    const activeBookings = bookings.filter(
      (b) => b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Active'
    ).length;
    const completedBookings = bookings.filter(
      (b) => b.bookingStatus === 'Completed'
    ).length;
    const availableSlots = slots.filter((s) => s.status === 'Available').length;
    return { totalBookings, activeBookings, completedBookings, availableSlots };
  }, [bookings, slots]);

  const chartData = useMemo(() => {
    const map = new Map<string, { date: string; bookings: number; spend: number }>();
    const sorted = [...bookings].sort((a, b) => a.bookingDate.localeCompare(b.bookingDate));
    for (const b of sorted) {
      const entry = map.get(b.bookingDate) || { date: b.bookingDate, bookings: 0, spend: 0 };
      entry.bookings += 1;
      if (b.bookingStatus !== 'Cancelled') {
        entry.spend += b.totalAmount;
      }
      map.set(b.bookingDate, entry);
    }
    const items = Array.from(map.values());
    if (items.length === 0) {
      return [{ date: 'No Data', bookings: 0, spend: 0 }];
    }
    return items.slice(-7);
  }, [bookings]);

  return (
    <AppLayout
      title={`Welcome back, ${user?.fullName.split(' ')[0] || 'Driver'}`}
      subtitle="Real-time overview of your reservations and live parking availability"
      actions={
        <Link to="/booking" className="ps-btn-primary text-xs sm:text-sm py-2 px-3.5">
          <CalendarPlus className="w-4 h-4" />
          Quick Book
        </Link>
      }
    >
      <div className="space-y-6">
        {isDemoMode && (
          <div className="p-4 rounded-2xl bg-[#54D6B5]/10 border border-[#54D6B5]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#54D6B5]">
                Demo Mode Active — Simulated Data
              </p>
              <p className="text-xs text-[#AAB6C2]">
                All bookings and slot updates are simulated locally. Add Firebase credentials in{' '}
                <code className="text-white">.env</code> for live cloud persistence.
              </p>
            </div>
            <Link to="/parking" className="ps-btn-secondary text-xs shrink-0">
              Explore Parking Grid
            </Link>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatisticsCard
            title="Total Bookings"
            value={bookingsLoading ? '...' : stats.totalBookings}
            subtitle="All-time reservations"
            icon={ClipboardList}
            accent="lime"
          />
          <StatisticsCard
            title="Active & Confirmed"
            value={bookingsLoading ? '...' : stats.activeBookings}
            subtitle="Upcoming or in-progress"
            icon={CalendarCheck}
            accent="teal"
          />
          <StatisticsCard
            title="Completed"
            value={bookingsLoading ? '...' : stats.completedBookings}
            subtitle="Finished parking sessions"
            icon={CheckCircle2}
            accent="green"
          />
          <StatisticsCard
            title="Available Slots"
            value={slotsLoading ? '...' : `${stats.availableSlots} / ${slots.length}`}
            subtitle="Ready to reserve now"
            icon={ParkingSquare}
            accent="lime"
          />
        </div>

        {/* Chart & Quick Actions */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 ps-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  Booking & Spend History
                </h2>
                <p className="text-xs text-[#AAB6C2]">
                  Your recent parking expenditure (₹) by booking date
                </p>
              </div>
              <Link to="/my-bookings" className="text-xs text-[#A8ED65] hover:underline">
                View All Bookings &rarr;
              </Link>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A8ED65" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#A8ED65" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A4050" />
                  <XAxis dataKey="date" stroke="#AAB6C2" fontSize={12} />
                  <YAxis stroke="#AAB6C2" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#172532',
                      borderColor: '#2A4050',
                      borderRadius: '12px',
                      color: '#FFFFFF',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="spend"
                    name="Amount (₹)"
                    stroke="#A8ED65"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#spendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 ps-card p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-display font-bold text-lg text-white">Quick Actions</h2>
              <p className="text-xs text-[#AAB6C2] mt-1">
                Jump directly into parking selection or manage your pass
              </p>

              <div className="mt-5 space-y-3">
                <Link
                  to="/parking"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#101820] border border-[#2A4050] hover:border-[#A8ED65]/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ParkingSquare className="w-5 h-5 text-[#A8ED65]" />
                    <div>
                      <p className="text-sm font-semibold text-white">Live Parking Map</p>
                      <p className="text-xs text-[#AAB6C2]">
                        {stats.availableSlots} bays open right now
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#A8ED65]">&rarr;</span>
                </Link>

                <Link
                  to="/booking"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#101820] border border-[#2A4050] hover:border-[#54D6B5]/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <CalendarPlus className="w-5 h-5 text-[#54D6B5]" />
                    <div>
                      <p className="text-sm font-semibold text-white">Reserve a Spot</p>
                      <p className="text-xs text-[#AAB6C2]">Hourly flat rate ₹30/hr</p>
                    </div>
                  </div>
                  <span className="text-xs text-[#54D6B5]">&rarr;</span>
                </Link>

                <Link
                  to="/profile"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#101820] border border-[#2A4050] hover:border-[#54D6B5]/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Car className="w-5 h-5 text-[#AAB6C2]" />
                    <div>
                      <p className="text-sm font-semibold text-white">Vehicle Details</p>
                      <p className="text-xs text-[#AAB6C2] font-mono">
                        {user?.vehicleNumber || 'Add your license plate'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#AAB6C2]">&rarr;</span>
                </Link>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#172532] border border-[#2A4050] text-xs text-[#AAB6C2]">
              <p className="font-semibold text-white mb-0.5">Need to change plans?</p>
              <p>Cancel active reservations anytime in My Bookings to free the slot.</p>
            </div>
          </div>
        </div>

        {/* Recent Bookings & Activity */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 ps-card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-white">
                Recent Booking Activity
              </h2>
              <Link to="/my-bookings" className="text-xs text-[#54D6B5] hover:underline">
                See all
              </Link>
            </div>

            {bookings.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#AAB6C2]">
                No bookings yet.{' '}
                <Link to="/booking" className="text-[#A8ED65] hover:underline">
                  Reserve your first parking spot
                </Link>
                .
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 4).map((b) => (
                  <div
                    key={b.bookingId}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#101820]/70 border border-[#2A4050]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#A8ED65]">
                          {b.bookingId}
                        </span>
                        <span className="text-xs text-white font-semibold">
                          Slot {b.slotName || b.slotId}
                        </span>
                      </div>
                      <p className="text-xs text-[#AAB6C2] mt-0.5">
                        {b.bookingDate} &bull; {b.startTime} – {b.endTime} ({b.duration}h)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">
                        {formatCurrency(b.totalAmount)}
                      </p>
                      <span className="text-[11px] text-[#54D6B5]">{b.bookingStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 ps-card p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg text-white mb-4">Activity Feed</h2>
            {logs.length === 0 ? (
              <p className="text-sm text-[#AAB6C2] py-8 text-center">No recent activity logs.</p>
            ) : (
              <div className="space-y-3">
                {logs.slice(0, 5).map((log) => (
                  <div
                    key={log.activityId}
                    className="flex items-start gap-3 p-3 rounded-xl bg-[#101820]/60 border border-[#2A4050]"
                  >
                    <Clock className="w-4 h-4 text-[#54D6B5] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white">{log.description}</p>
                      <p className="text-[11px] text-[#AAB6C2] mt-0.5">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
