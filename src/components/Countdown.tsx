import { useEffect, useState } from 'react';

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export default function Countdown({
  to,
  tone = 'light',
  compact = false,
}: {
  to: string;
  tone?: 'light' | 'dark';
  compact?: boolean;
}) {
  const now = useNow();
  const { days, hours, minutes, seconds } = parts(Date.parse(to) - now);
  const units = compact
    ? [
        { label: 'hrs', value: days * 24 + hours },
        { label: 'min', value: minutes },
        { label: 'sec', value: seconds },
      ]
    : [
        { label: 'days', value: days },
        { label: 'hours', value: hours },
        { label: 'min', value: minutes },
        { label: 'sec', value: seconds },
      ];
  const text = tone === 'light' ? 'text-cream' : 'text-maroon';
  const sub = tone === 'light' ? 'text-cream/60' : 'text-muted';
  return (
    <div className="flex items-start justify-center gap-4 sm:gap-6" role="timer">
      {units.map((unit, index) => (
        <div key={unit.label} className="flex items-start gap-4 sm:gap-6">
          <div className="min-w-[46px] text-center">
            <div className={`font-display text-[34px] leading-none tabular-nums sm:text-[44px] ${text}`}>
              {String(unit.value).padStart(2, '0')}
            </div>
            <div className={`mt-2 text-[9px] font-bold uppercase tracking-[0.3em] ${sub}`}>{unit.label}</div>
          </div>
          {index < units.length - 1 ? <span className={`font-display text-[28px] leading-none ${sub}`}>·</span> : null}
        </div>
      ))}
    </div>
  );
}
