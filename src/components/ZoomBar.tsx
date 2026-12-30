"use client";

interface Props {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  label: string;
  /** Mostra il valore come percentuale (es. 125%). */
  percent?: boolean;
  /** Testo del pulsante di ripristino; se assente il pulsante non compare. */
  resetLabel?: string;
  onReset?: () => void;
  compact?: boolean;
}

// Comando di ingrandimento riutilizzabile: − valore + e, se previsto, ripristino.
export default function ZoomBar({
  value,
  min,
  max,
  step,
  onChange,
  label,
  percent = true,
  resetLabel,
  onReset,
  compact = false,
}: Props) {
  const arrotonda = (v: number) => Math.round(v * 100) / 100;
  const giu = () => onChange(arrotonda(Math.max(min, value - step)));
  const su = () => onChange(arrotonda(Math.min(max, value + step)));
  const testo = percent ? `${Math.round(value * 100)}%` : String(value);

  const pulsante = `flex items-center justify-center border border-[#241c16]/45 transition-colors hover:border-[#241c16] hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit ${
    compact ? "h-7 w-7 text-[13px]" : "h-8 w-8 text-[15px]"
  }`;

  return (
    <div className="flex items-center gap-1.5">
      {label && (
        <span className="eyebrow mr-0.5 text-[12px] whitespace-nowrap text-[#44392f]">{label}</span>
      )}
      <button
        type="button"
        onClick={giu}
        disabled={value <= min}
        aria-label={`Riduci ${label.toLowerCase()}`}
        className={pulsante}
      >
        −
      </button>
      <span className="min-w-[46px] text-center text-[13px] font-semibold tabular-nums">
        {testo}
      </span>
      <button
        type="button"
        onClick={su}
        disabled={value >= max}
        aria-label={`Aumenta ${label.toLowerCase()}`}
        className={pulsante}
      >
        +
      </button>
      {resetLabel && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="ml-1 border border-[#241c16]/30 px-2.5 py-1 text-[12px] font-semibold tracking-[0.06em] uppercase text-[#44392f] transition-colors hover:border-[#241c16] hover:text-[#241c16]"
        >
          {resetLabel}
        </button>
      )}
    </div>
  );
}
