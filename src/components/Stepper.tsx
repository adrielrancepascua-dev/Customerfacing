import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  size?: 'sm' | 'md';
  disableIncrement?: boolean;
}

export default function Stepper({ value, onChange, min = 0, max = 99, label, size = 'md', disableIncrement }: StepperProps) {
  const box = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  return (
    <div className="inline-flex items-center border border-line bg-white" role="group" aria-label={label}>
      <button
        type="button"
        className={`${box} flex items-center justify-center text-maroon transition hover:bg-cream disabled:text-line`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="h-4 w-4" strokeWidth={1.6} />
      </button>
      <span className={`min-w-9 text-center font-display text-[20px] leading-none tabular-nums ${value > 0 ? 'text-ink' : 'text-muted/60'}`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${box} flex items-center justify-center text-maroon transition hover:bg-cream disabled:text-line`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max || disableIncrement}
        aria-label={`Increase ${label}`}
      >
        <Plus className="h-4 w-4" strokeWidth={1.6} />
      </button>
    </div>
  );
}
