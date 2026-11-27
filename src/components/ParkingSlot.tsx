import { Car, CheckCircle2, Clock, Wrench, Zap } from 'lucide-react';
import { ParkingSlot as ParkingSlotType, SlotStatus } from '../types';
import { formatCurrency } from '../utils/parkingUtils';

interface ParkingSlotProps {
  slot: ParkingSlotType;
  effectiveStatus: SlotStatus;
  selected: boolean;
  onSelect: (slot: ParkingSlotType) => void;
  reservedHoursCount?: number;
}

const statusConfig: Record<
  SlotStatus,
  {
    badge: string;
    border: string;
    led: string;
    bg: string;
    icon: typeof Car;
  }
> = {
  Available: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    border: 'border-emerald-500/35 hover:border-emerald-400',
    led: 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.85)]',
    bg: 'bg-[#1D303D]',
    icon: CheckCircle2,
  },
  Occupied: {
    badge: 'bg-red-500/15 text-red-400 border-red-500/40',
    border: 'border-red-500/35 opacity-85',
    led: 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.85)]',
    bg: 'bg-[#1D303D]/80',
    icon: Car,
  },
  Reserved: {
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
    border: 'border-amber-500/40 hover:border-amber-400',
    led: 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.85)]',
    bg: 'bg-[#1D303D]',
    icon: Clock,
  },
  Maintenance: {
    badge: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
    border: 'border-slate-600/50 opacity-75',
    led: 'bg-slate-400',
    bg: 'bg-[#172532]',
    icon: Wrench,
  },
};

export function ParkingSlot({
  slot,
  effectiveStatus,
  selected,
  onSelect,
  reservedHoursCount = 0,
}: ParkingSlotProps) {
  const cfg = statusConfig[effectiveStatus];
  const StatusIcon = cfg.icon;
  const isEvBay = slot.location.toLowerCase().includes('ev');

  return (
    <button
      type="button"
      onClick={() => onSelect(slot)}
      aria-pressed={selected}
      className={`group relative w-full text-left rounded-2xl p-5 border-2 transition-all duration-200 focus:outline-none ${
        cfg.bg
      } ${
        selected
          ? 'border-[#A8ED65] ring-2 ring-[#A8ED65]/40 shadow-[0_0_28px_rgba(168,237,101,0.28)] scale-[1.01]'
          : cfg.border
      }`}
    >
      {/* Top bay bar with sensor LED */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className={`w-2.5 h-2.5 rounded-full ${cfg.led}`} />
          <span className="font-display font-bold text-xl text-white tracking-wide">
            {slot.slotName}
          </span>
          {isEvBay && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#54D6B5]/15 text-[#54D6B5] border border-[#54D6B5]/30"
              title="EV Ready Bay"
            >
              <Zap className="w-3 h-3" /> EV
            </span>
          )}
        </div>

        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.badge}`}>
          {effectiveStatus}
        </span>
      </div>

      {/* Parking bay graphic */}
      <div className="my-3 py-4 rounded-xl bg-[#101820]/70 border border-dashed border-[#2A4050] flex flex-col items-center justify-center gap-1.5">
        <StatusIcon
          className={`w-8 h-8 ${
            effectiveStatus === 'Available'
              ? 'text-emerald-400'
              : effectiveStatus === 'Occupied'
              ? 'text-red-400'
              : effectiveStatus === 'Reserved'
              ? 'text-amber-400'
              : 'text-slate-400'
          }`}
        />
        <span className="text-xs text-[#AAB6C2]">
          {effectiveStatus === 'Available'
            ? 'Ready for Reservation'
            : effectiveStatus === 'Occupied'
            ? 'Vehicle Parked'
            : effectiveStatus === 'Reserved'
            ? 'Time Slot Reserved'
            : 'Under Maintenance'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 text-xs">
        <span className="text-[#AAB6C2] truncate">{slot.location}</span>
        <span className="font-semibold text-[#A8ED65] shrink-0">
          {formatCurrency(slot.hourlyRate)}/hr
        </span>
      </div>

      {reservedHoursCount > 0 && (
        <p className="text-[11px] text-amber-300/90 mt-2">
          {reservedHoursCount} hour{reservedHoursCount > 1 ? 's' : ''} booked on selected date
        </p>
      )}
    </button>
  );
}
