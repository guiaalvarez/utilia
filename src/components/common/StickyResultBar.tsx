import { ArrowUp } from 'lucide-react';
import { RefObject, useEffect, useState } from 'react';

export interface StickyResultBarProps {
  /** Referência ao cartão principal de resultado observado via IntersectionObserver */
  targetRef: RefObject<HTMLElement | null>;
  /** Só exibe quando há cálculo válido pronto */
  enabled?: boolean;
  /** Rótulo principal (ex.: "Líquido da Rescisão", "Virada 01/03/2027") */
  primaryLabel: string;
  primaryValue: string;
  /** Rótulo secundário opcional (ex.: "Total c/ FGTS", "Pleno 2033") */
  secondaryLabel?: string;
  secondaryValue?: string;
  /** Texto opcional no botão de retorno ao topo do resultado */
  jumpLabel?: string;
}

/**
 * Avalia se a barra-resumo sticky deve ficar visível dado o estado de interseção
 * do cartão principal de resultado com a viewport.
 * Exportada puramente para facilitar testes unitários determinísticos.
 */
export function shouldShowStickySummary(params: {
  enabled: boolean;
  isResultCardVisible: boolean;
  hasScrolledPastCard: boolean;
}): boolean {
  return params.enabled && !params.isResultCardVisible && params.hasScrolledPastCard;
}

/**
 * Barra-resumo fixa no topo (logo abaixo do cabeçalho) para calculadoras longas.
 * - Aparece somente quando o usuário rola além do cartão principal de resultado.
 * - Desaparece imediatamente quando o cartão principal volta à viewport (nunca duplica).
 * - Compacta em mobile (~360px) no topo, sem cobrir botões de ação inferiores.
 */
export function StickyResultBar({
  targetRef,
  enabled = true,
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
  jumpLabel = 'Ver resultado',
}: StickyResultBarProps) {
  const [isCardVisible, setIsCardVisible] = useState(true);
  const [hasScrolledPast, setHasScrolledPast] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !enabled) {
      setIsCardVisible(true);
      setHasScrolledPast(false);
      return;
    }

    const updateFromRect = () => {
      const rect = el.getBoundingClientRect();
      // Cartão saiu acima do cabeçalho fixo (~64px)
      const pastTop = rect.bottom < 72;
      const visible = rect.bottom >= 72 && rect.top <= window.innerHeight;
      setIsCardVisible(visible);
      setHasScrolledPast(pastTop);
    };

    updateFromRect();

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setIsCardVisible(entry.isIntersecting);
          setHasScrolledPast(entry.boundingClientRect.bottom < 72);
        },
        { rootMargin: '-68px 0px 0px 0px', threshold: 0.05 },
      );
      observer.observe(el);
      window.addEventListener('scroll', updateFromRect, { passive: true });
      return () => {
        observer.disconnect();
        window.removeEventListener('scroll', updateFromRect);
      };
    }

    window.addEventListener('scroll', updateFromRect, { passive: true });
    return () => window.removeEventListener('scroll', updateFromRect);
  }, [targetRef, enabled]);

  const show = shouldShowStickySummary({
    enabled,
    isResultCardVisible: isCardVisible,
    hasScrolledPastCard: hasScrolledPast,
  });

  if (!show) return null;

  const handleJump = () => {
    targetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div
      role="region"
      aria-label="Resumo fixo do resultado"
      className="fixed inset-x-0 top-[60px] z-20 border-b border-slate-700/80 bg-slate-900/95 text-white shadow-md backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-0.5">
          <div className="min-w-0">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-slate-300">
              {primaryLabel}
            </span>
            <span className="block truncate text-sm font-bold text-emerald-400 tabular-nums sm:text-base">
              {primaryValue}
            </span>
          </div>

          {secondaryLabel && secondaryValue && (
            <div className="hidden min-w-0 border-l border-white/15 pl-4 sm:block">
              <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                {secondaryLabel}
              </span>
              <span className="block truncate text-sm font-bold text-white tabular-nums">
                {secondaryValue}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleJump}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
        >
          <ArrowUp className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          <span>{jumpLabel}</span>
        </button>
      </div>
    </div>
  );
}
