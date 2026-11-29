import React from 'react';
import { CheckCircle2, XCircle, Clock, Circle, Mic } from 'lucide-react';

const STATUS_STYLES = {
  present: {
    bg: 'bg-success-tint text-on-success-tint',
    icon: CheckCircle2,
    label: 'Present',
  },
  absent: {
    bg: 'bg-error-tint text-on-error-tint',
    icon: XCircle,
    label: 'Absent',
  },
  half_day: {
    bg: 'bg-accent-tint text-on-accent-tint',
    icon: Clock,
    label: 'Half Day',
  },
  overtime: {
    bg: 'bg-blue-100 text-blue-800',
    icon: Clock,
    label: 'Overtime (OT)',
  },
  unmarked: {
    bg: 'bg-surface-subtle text-on-surface-subtle',
    icon: Circle,
    label: 'Not Marked',
  },
};

export function StatusBadge({ status, showVoiceIcon = false }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.unmarked;
  const Icon = showVoiceIcon ? Mic : cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-xs px-compact py-xs rounded-full font-label text-label-md shrink-0 ${cfg.bg}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
