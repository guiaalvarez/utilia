interface AdSlotProps {
  slotId: string;
  label?: string;
  format?: 'horizontal' | 'banner';
  className?: string;
}

export function AdSlot({
  slotId,
  label = 'Publicidade',
  format = 'horizontal',
  className = '',
}: AdSlotProps) {
  const heightClass = format === 'banner' ? 'min-h-[90px]' : 'min-h-[82px]';

  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className={`mx-auto w-full max-w-4xl ${className}`}
    >
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-100/60 px-4 py-3 text-center ${heightClass}`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          {label}
        </span>
        <p className="mt-1 text-xs text-slate-400">
          Espaço reservado Google AdSense ({slotId})
        </p>
      </div>
    </aside>
  );
}
