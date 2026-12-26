import { ADSENSE_CLIENT_ID, ADSENSE_ENABLED } from '../../data/siteConfig';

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
  // Não exibe caixas vazias antes da aprovação/ativação real do Google AdSense.
  if (!ADSENSE_ENABLED || !ADSENSE_CLIENT_ID) {
    return null;
  }

  const heightClass = format === 'banner' ? 'min-h-[120px]' : 'min-h-[100px]';
  const minHeightPx = format === 'banner' ? 120 : 100;
  const adFormat = format === 'banner' ? 'auto' : 'horizontal';

  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className={`mx-auto w-full max-w-4xl ${className}`}
    >
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-center ${heightClass}`}
      >
        <span className="mb-1 text-xs font-medium text-slate-500">{label}</span>
        <ins
          className="adsbygoogle block w-full"
          style={{ minHeight: `${minHeightPx}px` }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={slotId}
          data-ad-format={adFormat}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
