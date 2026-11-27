import { LucideIcon } from 'lucide-react';

interface StatisticsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'lime' | 'teal' | 'green' | 'red' | 'orange';
}

const accentStyles = {
  lime: 'bg-[#A8ED65]/15 text-[#A8ED65] border-[#A8ED65]/30',
  teal: 'bg-[#54D6B5]/15 text-[#54D6B5] border-[#54D6B5]/30',
  green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  red: 'bg-red-500/15 text-red-400 border-red-500/30',
  orange: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
};

export function StatisticsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'lime',
}: StatisticsCardProps) {
  return (
    <div className="ps-card-hover p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-[#AAB6C2]">{title}</p>
        <p className="text-2xl sm:text-3xl font-bold font-display text-white mt-1.5 truncate">
          {value}
        </p>
        {subtitle && <p className="text-xs text-[#AAB6C2] mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl border shrink-0 ${accentStyles[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}
