import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { formatBRL } from '../../utils/extrato/cleaner';
import { formatCompactBRL } from '../../utils/formatCompactCurrency';

interface OverflowSafeBRLProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  /** Quando true, ocupa a largura total do container pai para medir overflow. */
  block?: boolean;
}

/**
 * Exibe o valor monetário completo (`formatBRL`) sempre que couber no container.
 * Abrevia (`mi`, `bi`, `tri`) **somente quando há overflow horizontal real**
 * medido no elemento real (`scrollWidth > clientWidth`), preservando o valor
 * exato em `title` e em texto `sr-only`.
 */
export function OverflowSafeBRL({
  value,
  prefix = '',
  suffix = '',
  className = '',
  block = false,
}: OverflowSafeBRLProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const fullText = `${prefix}${formatBRL(value)}${suffix}`;
  const compactText = `${prefix}${formatCompactBRL(value, 1_000_000)}${suffix}`;
  const canCompact = Math.abs(value) >= 1_000_000;
  const [useCompact, setUseCompact] = useState(false);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const measurer = measureRef.current;
    if (!container || !measurer || !canCompact) {
      setUseCompact(false);
      return;
    }
    const availableWidth = container.clientWidth;
    if (availableWidth <= 0) return;
    setUseCompact(measurer.scrollWidth > availableWidth + 1);
  }, [canCompact]);

  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    if (container.parentElement) ro.observe(container.parentElement);
    return () => ro.disconnect();
  }, [measure, fullText]);

  const displayed = useCompact && canCompact ? compactText : fullText;

  return (
    <span
      ref={containerRef}
      title={fullText}
      className={`relative overflow-hidden ${block ? 'block w-full' : 'inline-block max-w-full align-bottom'} whitespace-nowrap ${className}`}
    >
      {displayed}
      {useCompact && canCompact && <span className="sr-only"> ({fullText})</span>}
      {canCompact && (
        <span
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap"
        >
          {fullText}
        </span>
      )}
    </span>
  );
}
