import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { GA_MEASUREMENT_ID } from '../../data/siteConfig';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Dispara page_view no Google Analytics 4 na carga inicial e a cada mudança de rota.
 * O gtag.js é inicializado com send_page_view: false (public/ga-init.js) para evitar contagem duplicada.
 */
export function GaPageViewTracker() {
  const { pathname, search } = useLocation();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID || typeof window === 'undefined') return;
    const pagePath = `${pathname}${search}`;
    if (lastTrackedPathRef.current === pagePath) return;
    lastTrackedPathRef.current = pagePath;

    try {
      window.gtag?.('event', 'page_view', {
        send_to: GA_MEASUREMENT_ID,
        page_path: pagePath,
        page_location: window.location.href,
        page_title: document.title,
      });
    } catch {
      // Não interrompe a navegação se o analytics estiver bloqueado pelo navegador
    }
  }, [pathname, search]);

  return null;
}
