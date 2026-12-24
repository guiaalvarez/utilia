import { useEffect, useRef } from 'react';
import { ToolId } from '../data/tools';
import { AnalyticsCalculationMode, trackCalculationComplete } from '../utils/analytics';

/**
 * Dispara `calculation_complete` de forma anônima (sem enviar nenhum valor numérico)
 * apenas após interação do usuário (ignora o render inicial com valores de exemplo)
 * e com debounce de 1,5s para não disparar a cada tecla digitada.
 */
export function useCalculationTracker(
  tool: ToolId,
  isValid: boolean,
  changeSignature: string,
  mode?: AnalyticsCalculationMode,
) {
  const initialSigRef = useRef<string | null>(null);
  const lastTrackedSigRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialSigRef.current === null) {
      initialSigRef.current = changeSignature;
      return;
    }

    if (!isValid || changeSignature === initialSigRef.current) return;
    if (changeSignature === lastTrackedSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastTrackedSigRef.current = changeSignature;
      trackCalculationComplete(tool, mode);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [tool, isValid, changeSignature, mode]);
}
