import React from 'react';

type BadgeTone = 'neutral' | 'blue' | 'green' | 'amber' | 'red';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  title?: string;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'border-slate-200 bg-slate-50 text-slate-700',
  blue: 'border-blue-200 bg-blue-50 text-blue-800',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  red: 'border-rose-200 bg-rose-50 text-rose-800',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  title,
  className = '',
}) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export function getPriorityTone(priority?: string): BadgeTone {
  const lower = (priority || '').toLowerCase();
  if (lower.startsWith('high')) return 'red';
  if (lower.startsWith('medium')) return 'amber';
  if (lower.startsWith('low')) return 'neutral';
  return 'neutral';
}

export function getQualityTone(quality?: string): BadgeTone {
  const lower = (quality || '').toLowerCase();
  if (lower === 'strong') return 'green';
  if (lower === 'moderate') return 'blue';
  if (lower === 'weak') return 'amber';
  return 'neutral';
}

export function getOutdatedTone(flag?: string): BadgeTone {
  if (flag === 'OUTDATED') return 'red';
  if (flag === 'CHECK') return 'amber';
  return 'green';
}
