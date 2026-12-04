import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, min = 1, max = 99, onChange, size = 'md' }) {
  const sm = size === 'sm';
  const btn = `${sm ? 'h-8 w-8' : 'h-10 w-10'} inline-flex items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-sabz-50 disabled:opacity-40`;
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Decrease quantity">
        <Minus size={sm ? 14 : 16} />
      </button>
      <span className={`${sm ? 'w-8 text-sm' : 'w-10 text-base'} text-center font-bold tabular-nums`}>{value}</span>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity">
        <Plus size={sm ? 14 : 16} />
      </button>
    </div>
  );
}
