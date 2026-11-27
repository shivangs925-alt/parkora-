import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  Edit3,
  IndianRupee,
  ParkingSquare,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/AppLayout';
import { StatisticsCard } from '../components/StatisticsCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAdminData } from '../hooks/useBookings';
import { useParkingSlots } from '../hooks/useParkingSlots';
import { adminSetUserAccess, cancelBooking } from '../services/bookingService';
import {
  adminCreateSlot,
  adminDeleteSlot,
  adminUpdateSlot,
} from '../services/parkingService';
import { Booking, BookingStatus, ParkingSlot, SlotStatus, UserProfile } from '../types';
import { formatCurrency } from '../utils/parkingUtils';
import { getErrorMessage } from '../utils/validation';

type AdminTab = 'analytics' | 'slots' | 'bookings' | 'users';

const PIE_COLORS = ['#10B981', '#EF4444', '#F59E0B', '#64748B'];

export function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { slots } = useParkingSlots();
  const { bookings, users, logs } = useAdminData(isAdmin);

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');

  // Slot Management State
  const [newSlot, setNewSlot] = useState({
    slotId: '',
    slotName: '',
    location: 'Zone C — Upper Deck',
    hourlyRate: 30,
    status: 'Available' as SlotStatus,
  });
  const [editingSlot, setEditingSlot] = useState<ParkingSlot | null>(null);

  // Bookings Filter State
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'All' | BookingStatus>('All');
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);

  // User History Modal
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);

  const metrics = useMemo(() => {
    const totalSlots = slots.length;
    const availableSlots = slots.filter((s) => s.status === 'Available').length;
    const occupiedSlots = slots.filter((s) => s.status === 'Occupied').length;
    const reservedSlots = slots.filter((s) => s.status === 'Reserved').length;
    const maintenanceSlots = slots.filter((s) => s.status === 'Maintenance').length;
    const totalReservations = bookings.length;
    const totalUsers = users.length;
    const totalRevenue = bookings
      .filter((b) => b.bookingStatus !== 'Cancelled')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const occupancyRate =
      totalSlots > 0
        ? Math.round(((occupiedSlots + reservedSlots) / totalSlots) * 100)
        : 0;

    return {
      totalSlots,
      availableSlots,
      occupiedSlots,
      reservedSlots,
      maintenanceSlots,
      totalReservations,
      totalUsers,
      totalRevenue,
      occupancyRate,
    };
  }, [slots, bookings, users]);

  // Analytics Datasets
  const dailyData = useMemo(() => {
    const map = new Map<string, { date: string; reservations: number; revenue: number }>();
    const sorted = [...bookings].sort((a, b) => a.bookingDate.localeCompare(b.bookingDate));
    for (const b of sorted) {
      const entry = map.get(b.bookingDate) || {
        date: b.bookingDate,
        reservations: 0,
        revenue: 0,
      };
      entry.reservations += 1;
      if (b.bookingStatus !== 'Cancelled') entry.revenue += b.totalAmount;
      map.set(b.bookingDate, entry);
    }
    const res = Array.from(map.values()).slice(-10);
    return res.length > 0 ? res : [{ date: 'No Data', reservations: 0, revenue: 0 }];
  }, [bookings]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, { month: string; reservations: number; revenue: number }>();
    for (const b of bookings) {
      const month = b.bookingDate.slice(0, 7) || 'Unknown';
      const entry = map.get(month) || { month, reservations: 0, revenue: 0 };
      entry.reservations += 1;
      if (b.bookingStatus !== 'Cancelled') entry.revenue += b.totalAmount;
      map.set(month, entry);
    }
    const res = Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
    return res.length > 0 ? res : [{ month: 'N/A', reservations: 0, revenue: 0 }];
  }, [bookings]);

  const slotFrequencyData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of slots) counts.set(s.slotName, 0);
    for (const b of bookings) {
      if (b.bookingStatus !== 'Cancelled') {
        const key = b.slotName || b.slotId;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([slot, count]) => ({ slot, count }));
  }, [slots, bookings]);

  const occupancyPieData = [
    { name: 'Available', value: metrics.availableSlots },
    { name: 'Occupied', value: metrics.occupiedSlots },
    { name: 'Reserved', value: metrics.reservedSlots },
    { name: 'Maintenance', value: metrics.maintenanceSlots },
  ];

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.bookingStatus !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.bookingId.toLowerCase().includes(q) ||
        b.userName.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.vehicleNumber.toLowerCase().includes(q) ||
        (b.slotName || b.slotId).toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = newSlot.slotId.trim().toUpperCase();
    if (!id) {
      showToast('error', 'Slot ID Required', 'Enter a unique slot ID such as P7.');
      return;
    }
    try {
      await adminCreateSlot({
        slotId: id,
        slotName: newSlot.slotName.trim() || id,
        location: newSlot.location.trim(),
        hourlyRate: Number(newSlot.hourlyRate) || 30,
        status: newSlot.status,
      });
      showToast('success', 'Slot Added', `Parking slot ${id} is now live.`);
      setNewSlot({
        slotId: '',
        slotName: '',
        location: 'Zone C — Upper Deck',
        hourlyRate: 30,
        status: 'Available',
      });
    } catch (err: unknown) {
      showToast('error', 'Add Slot Failed', getErrorMessage(err, 'Could not create slot.'));
    }
  };

  const handleSaveSlotEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    try {
      await adminUpdateSlot(editingSlot.slotId, {
        slotName: editingSlot.slotName,
        location: editingSlot.location,
        hourlyRate: Number(editingSlot.hourlyRate) || 30,
        status: editingSlot.status,
      });
      showToast('success', 'Slot Updated', `${editingSlot.slotName} changes saved.`);
      setEditingSlot(null);
    } catch (err: unknown) {
      showToast('error', 'Update Failed', getErrorMessage(err, 'Could not update slot.'));
    }
  };

  const handleQuickStatusChange = async (slotId: string, status: SlotStatus) => {
    try {
      await adminUpdateSlot(slotId, { status });
      showToast('info', 'Slot Status Changed', `${slotId} marked as ${status}.`);
    } catch (err: unknown) {
      showToast('error', 'Error', getErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await adminDeleteSlot(slotId);
      showToast('info', 'Slot Removed', `Deleted parking slot ${slotId}.`);
    } catch (err: unknown) {
      showToast('error', 'Delete Failed', getErrorMessage(err, 'Could not delete slot.'));
    }
  };

  const handleAdminCancelBooking = async (booking: Booking) => {
    if (!user) return;
    try {
      await cancelBooking(user.uid, booking.bookingId, true);
      showToast(
        'info',
        'Booking Cancelled by Admin',
        `Released reserved blocks for ${booking.bookingId}.`
      );
      if (inspectBooking?.bookingId === booking.bookingId) {
        setInspectBooking({ ...booking, bookingStatus: 'Cancelled' });
      }
    } catch (err: unknown) {
      showToast('error', 'Cancel Failed', getErrorMessage(err, 'Could not cancel booking.'));
    }
  };

  const handleToggleUserAccess = async (target: UserProfile) => {
    if (target.uid === user?.uid) {
      showToast('warning', 'Blocked', 'You cannot suspend your own admin account.');
      return;
    }
    try {
      await adminSetUserAccess(target.uid, !target.disabled);
      showToast(
        'info',
        target.disabled ? 'User Restored' : 'User Suspended',
        `${target.fullName} access updated.`
      );
    } catch (err: unknown) {
      showToast('error', 'Action Failed', getErrorMessage(err, 'Unable to update user access.'));
    }
  };

  return (
    <AppLayout
      title="Administrator Console"
      subtitle="Facility telemetry, parking slot governance, bookings, and revenue analytics"
    >
      <div className="space-y-6">
        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatisticsCard
            title="Total Parking Slots"
            value={metrics.totalSlots}
            subtitle={`${metrics.availableSlots} Open • ${metrics.occupiedSlots} Occupied • ${metrics.reservedSlots} Reserved`}
            icon={ParkingSquare}
            accent="lime"
          />
          <StatisticsCard
            title="Occupancy Rate"
            value={`${metrics.occupancyRate}%`}
            subtitle={`${metrics.maintenanceSlots} slot(s) in maintenance`}
            icon={BarChart3}
            accent="teal"
          />
          <StatisticsCard
            title="Total Reservations"
            value={metrics.totalReservations}
            subtitle={`${metrics.totalUsers} registered user(s)`}
            icon={CalendarCheck}
            accent="orange"
          />
          <StatisticsCard
            title="Gross Revenue"
            value={formatCurrency(metrics.totalRevenue)}
            subtitle="Excluding cancelled bookings"
            icon={IndianRupee}
            accent="green"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#2A4050] pb-3">
          {(
            [
              { id: 'analytics', label: 'Analytics & Logs', icon: BarChart3 },
              { id: 'slots', label: 'Parking Slots', icon: ParkingSquare },
              { id: 'bookings', label: 'All Bookings', icon: CalendarCheck },
              { id: 'users', label: 'User Management', icon: Users },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#A8ED65] text-[#101820] font-semibold shadow-glow'
                    : 'bg-[#172532] text-[#AAB6C2] hover:text-white border border-[#2A4050]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 ps-card p-5 sm:p-6">
                <h2 className="font-display font-bold text-lg text-white">
                  Daily Reservations & Revenue
                </h2>
                <p className="text-xs text-[#AAB6C2] mb-4">
                  Revenue (₹) and booking volume across recent dates
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dailyData}>
                      <defs>
                        <linearGradient id="adminRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#54D6B5" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#54D6B5" stopOpacity={0} />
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
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue (₹)"
                        stroke="#54D6B5"
                        fill="url(#adminRev)"
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 ps-card p-5 sm:p-6">
                <h2 className="font-display font-bold text-lg text-white">
                  Parking Occupancy Mix
                </h2>
                <p className="text-xs text-[#AAB6C2] mb-2">
                  Current distribution across {metrics.totalSlots} bays
                </p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={occupancyPieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={4}
                      >
                        {occupancyPieData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#172532',
                          borderColor: '#2A4050',
                          borderRadius: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {occupancyPieData.map((item, idx) => (
                    <div key={item.name} className="flex items-center gap-2 text-[#AAB6C2]">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx] }}
                      />
                      <span>
                        {item.name}: <strong className="text-white">{item.value}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 ps-card p-5 sm:p-6">
                <h2 className="font-display font-bold text-lg text-white mb-1">
                  Most Frequently Booked Slots
                </h2>
                <p className="text-xs text-[#AAB6C2] mb-4">
                  Active & completed reservations per parking bay
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={slotFrequencyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A4050" />
                      <XAxis dataKey="slot" stroke="#AAB6C2" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#AAB6C2" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#172532',
                          borderColor: '#2A4050',
                          borderRadius: '12px',
                        }}
                      />
                      <Bar dataKey="count" name="Bookings" fill="#A8ED65" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-6 ps-card p-5 sm:p-6">
                <h2 className="font-display font-bold text-lg text-white mb-1">
                  Monthly Reservations & Revenue
                </h2>
                <p className="text-xs text-[#AAB6C2] mb-4">Aggregated monthly performance</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A4050" />
                      <XAxis dataKey="month" stroke="#AAB6C2" fontSize={12} />
                      <YAxis stroke="#AAB6C2" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#172532',
                          borderColor: '#2A4050',
                          borderRadius: '12px',
                        }}
                      />
                      <Bar dataKey="revenue" name="Revenue (₹)" fill="#54D6B5" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="ps-card p-5 sm:p-6">
              <h2 className="font-display font-bold text-lg text-white mb-4">
                System Activity Logs
              </h2>
              {logs.length === 0 ? (
                <p className="text-sm text-[#AAB6C2]">No system logs recorded yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {logs.slice(0, 12).map((log) => (
                    <div
                      key={log.activityId}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#101820]/70 border border-[#2A4050] text-xs"
                    >
                      <div>
                        <span className="font-mono text-[#A8ED65] mr-2">[{log.action}]</span>
                        <span className="text-white">{log.description}</span>
                      </div>
                      <span className="text-[#AAB6C2]">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PARKING SLOTS */}
        {activeTab === 'slots' && (
          <div className="space-y-6">
            <form onSubmit={handleAddSlot} className="ps-card p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">Add Parking Slot</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  value={newSlot.slotId}
                  onChange={(e) => setNewSlot({ ...newSlot, slotId: e.target.value.toUpperCase() })}
                  placeholder="Slot ID (e.g. P7)"
                  className="ps-input font-mono uppercase"
                  required
                />
                <input
                  type="text"
                  value={newSlot.slotName}
                  onChange={(e) => setNewSlot({ ...newSlot, slotName: e.target.value })}
                  placeholder="Display Name (e.g. P7)"
                  className="ps-input"
                />
                <input
                  type="text"
                  value={newSlot.location}
                  onChange={(e) => setNewSlot({ ...newSlot, location: e.target.value })}
                  placeholder="Location / Zone"
                  className="ps-input"
                  required
                />
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={newSlot.hourlyRate}
                  onChange={(e) => setNewSlot({ ...newSlot, hourlyRate: Number(e.target.value) })}
                  placeholder="Hourly Rate (₹)"
                  className="ps-input"
                  required
                />
                <button type="submit" className="ps-btn-primary w-full">
                  <Plus className="w-4 h-4" />
                  Add Slot
                </button>
              </div>
            </form>

            <div className="ps-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#172532] text-xs uppercase text-[#AAB6C2] border-b border-[#2A4050]">
                    <tr>
                      <th className="px-5 py-3.5">Slot</th>
                      <th className="px-5 py-3.5">Location</th>
                      <th className="px-5 py-3.5">Rate</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A4050]">
                    {slots.map((slot) => (
                      <tr key={slot.slotId} className="hover:bg-[#172532]/50">
                        <td className="px-5 py-4 font-display font-bold text-white">
                          {slot.slotName}
                        </td>
                        <td className="px-5 py-4 text-[#AAB6C2]">{slot.location}</td>
                        <td className="px-5 py-4 font-mono text-[#A8ED65]">
                          {formatCurrency(slot.hourlyRate)}/hr
                        </td>
                        <td className="px-5 py-4">
                          <select
                            value={slot.status}
                            onChange={(e) =>
                              handleQuickStatusChange(slot.slotId, e.target.value as SlotStatus)
                            }
                            className="bg-[#101820] border border-[#2A4050] rounded-lg px-2.5 py-1.5 text-xs text-white"
                            aria-label={`Status for ${slot.slotName}`}
                          >
                            <option value="Available">Available</option>
                            <option value="Occupied">Occupied</option>
                            <option value="Reserved">Reserved</option>
                            <option value="Maintenance">Maintenance</option>
                          </select>
                        </td>
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickStatusChange(
                                slot.slotId,
                                slot.status === 'Maintenance' ? 'Available' : 'Maintenance'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-[#172532] border border-[#2A4050] text-[#AAB6C2] hover:text-white"
                            title="Toggle Maintenance"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            {slot.status === 'Maintenance' ? 'Restore' : 'Maint.'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlot(slot)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-[#172532] border border-[#2A4050] text-[#54D6B5] hover:text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(slot.slotId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-red-500/15 border border-red-500/35 text-red-300 hover:bg-red-500/25"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <div className="ps-card p-4 flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#AAB6C2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search booking ID, customer, email, vehicle, or slot..."
                  className="ps-input pl-10"
                />
              </div>
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value as 'All' | BookingStatus)}
                className="ps-input sm:w-48"
              >
                <option value="All">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div className="ps-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#172532] text-xs uppercase text-[#AAB6C2] border-b border-[#2A4050]">
                    <tr>
                      <th className="px-4 py-3.5">Booking ID</th>
                      <th className="px-4 py-3.5">Customer</th>
                      <th className="px-4 py-3.5">Slot</th>
                      <th className="px-4 py-3.5">Schedule</th>
                      <th className="px-4 py-3.5">Amount</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A4050]">
                    {filteredBookings.map((b) => (
                      <tr key={b.bookingId} className="hover:bg-[#172532]/50">
                        <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#A8ED65]">
                          {b.bookingId}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-white font-medium">{b.userName}</p>
                          <p className="text-xs text-[#AAB6C2]">{b.vehicleNumber}</p>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-white">
                          {b.slotName || b.slotId}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#AAB6C2]">
                          {b.bookingDate}
                          <br />
                          {b.startTime} – {b.endTime} ({b.duration}h)
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-white">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className="px-2.5 py-1 rounded-full bg-[#172532] border border-[#2A4050] text-[#54D6B5]">
                            {b.bookingStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setInspectBooking(b)}
                            className="text-xs px-2.5 py-1.5 rounded-lg bg-[#172532] border border-[#2A4050] text-white hover:border-[#54D6B5]"
                          >
                            View
                          </button>
                          {(b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Active') && (
                            <button
                              type="button"
                              onClick={() => handleAdminCancelBooking(b)}
                              className="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-300"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: USERS */}
        {activeTab === 'users' && (
          <div className="ps-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#172532] text-xs uppercase text-[#AAB6C2] border-b border-[#2A4050]">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Access</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A4050]">
                  {users.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#172532]/50">
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">{u.fullName}</p>
                        <p className="text-xs text-[#AAB6C2]">{u.email}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#AAB6C2]">{u.phone || '—'}</td>
                      <td className="px-5 py-4 font-mono text-xs text-white">
                        {u.vehicleNumber || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            u.role === 'admin'
                              ? 'bg-[#A8ED65]/15 text-[#A8ED65]'
                              : 'bg-[#172532] text-[#AAB6C2]'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {u.disabled ? (
                          <span className="text-red-400 font-semibold">Suspended</span>
                        ) : (
                          <span className="text-emerald-400 font-semibold">Active</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectUser(u)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-[#172532] border border-[#2A4050] text-white"
                        >
                          History
                        </button>
                        {u.uid !== user?.uid && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserAccess(u)}
                            className={`inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border ${
                              u.disabled
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : 'bg-red-500/15 border-red-500/35 text-red-300'
                            }`}
                          >
                            {u.disabled ? (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" /> Restore
                              </>
                            ) : (
                              <>
                                <ShieldAlert className="w-3.5 h-3.5" /> Suspend
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveSlotEdit}
            className="ps-card max-w-md w-full p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setEditingSlot(null)}
              className="absolute right-4 top-4 text-[#AAB6C2] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white">
              Edit Slot {editingSlot.slotId}
            </h3>
            <div>
              <label className="block text-xs text-[#AAB6C2] mb-1">Display Name</label>
              <input
                type="text"
                value={editingSlot.slotName}
                onChange={(e) => setEditingSlot({ ...editingSlot, slotName: e.target.value })}
                className="ps-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB6C2] mb-1">Location / Zone</label>
              <input
                type="text"
                value={editingSlot.location}
                onChange={(e) => setEditingSlot({ ...editingSlot, location: e.target.value })}
                className="ps-input"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#AAB6C2] mb-1">Hourly Rate (₹)</label>
                <input
                  type="number"
                  min={10}
                  value={editingSlot.hourlyRate}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, hourlyRate: Number(e.target.value) })
                  }
                  className="ps-input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-[#AAB6C2] mb-1">Status</label>
                <select
                  value={editingSlot.status}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, status: e.target.value as SlotStatus })
                  }
                  className="ps-input"
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="ps-btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="ps-btn-primary text-xs">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Booking Modal */}
      {inspectBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="ps-card max-w-md w-full p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setInspectBooking(null)}
              className="absolute right-4 top-4 text-[#AAB6C2] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-mono font-bold text-lg text-[#A8ED65]">
              {inspectBooking.bookingId}
            </h3>
            <div className="space-y-2 text-xs bg-[#101820] p-4 rounded-xl border border-[#2A4050]">
              <p>
                <span className="text-[#AAB6C2]">Customer:</span> {inspectBooking.userName} (
                {inspectBooking.email})
              </p>
              <p>
                <span className="text-[#AAB6C2]">Phone:</span> {inspectBooking.phone || '—'}
              </p>
              <p>
                <span className="text-[#AAB6C2]">Vehicle:</span> {inspectBooking.vehicleNumber} (
                {inspectBooking.vehicleType})
              </p>
              <p>
                <span className="text-[#AAB6C2]">Slot:</span>{' '}
                {inspectBooking.slotName || inspectBooking.slotId}
              </p>
              <p>
                <span className="text-[#AAB6C2]">Schedule:</span> {inspectBooking.bookingDate} •{' '}
                {inspectBooking.startTime} – {inspectBooking.endTime}
              </p>
              <p>
                <span className="text-[#AAB6C2]">Total:</span>{' '}
                {formatCurrency(inspectBooking.totalAmount)} ({inspectBooking.paymentStatus})
              </p>
              <p>
                <span className="text-[#AAB6C2]">Status:</span> {inspectBooking.bookingStatus}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* User Booking History Modal */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="ps-card max-w-lg w-full p-6 space-y-4 relative max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setInspectUser(null)}
              className="absolute right-4 top-4 text-[#AAB6C2] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                {inspectUser.fullName} — Booking History
              </h3>
              <p className="text-xs text-[#AAB6C2]">{inspectUser.email}</p>
            </div>

            {bookings.filter((b) => b.userId === inspectUser.uid).length === 0 ? (
              <p className="text-sm text-[#AAB6C2] py-6 text-center">
                This user has no recorded bookings yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {bookings
                  .filter((b) => b.userId === inspectUser.uid)
                  .map((b) => (
                    <div
                      key={b.bookingId}
                      className="p-3 rounded-xl bg-[#101820] border border-[#2A4050] flex justify-between items-center text-xs"
                    >
                      <div>
                        <p className="font-mono text-[#A8ED65] font-bold">{b.bookingId}</p>
                        <p className="text-white mt-0.5">
                          Slot {b.slotName || b.slotId} &bull; {b.bookingDate} ({b.startTime}–
                          {b.endTime})
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-white">{formatCurrency(b.totalAmount)}</p>
                        <p className="text-[#54D6B5]">{b.bookingStatus}</p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
