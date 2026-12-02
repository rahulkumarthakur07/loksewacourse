import React from 'react';

interface ProgressBarProps {
  completed: number;
  total: number;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  completed,
  total,
  size = 'sm',
  showLabel = false,
  className = '',
}) => {
  const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const heightClass = size === 'xs' ? 'h-1' : size === 'md' ? 'h-2' : 'h-1.5';
  const fillColor = pct === 100 && total > 0 ? 'bg-emerald-600' : 'bg-blue-700';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className={`flex-1 overflow-hidden rounded-full bg-slate-200 ${heightClass}`}>
        <div
          className={`${heightClass} rounded-full transition-all duration-300 ${fillColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="shrink-0 font-mono text-xs text-slate-600 tabular-nums">
          {completed}/{total} ({pct}%)
        </span>
      )}
    </div>
  );
};
