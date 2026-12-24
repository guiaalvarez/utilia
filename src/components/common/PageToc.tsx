import { Check, Link2, List } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyToClipboard } from '../../utils/clipboard';

export interface TocItem {
  id: string;
  label: string;
}

interface PageTocProps {
  items: TocItem[];
  title?: string;
}

/**
 * Sumário discreto com destaque da seção visível ao rolar (scroll-spy)
 * e botão para copiar o link direto (#âncora) de cada seção.
 */
export function PageToc({ items, title = 'Nesta página' }: PageTocProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (items.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-88px 0px -55% 0px', threshold: 0.05 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  const handleCopyAnchor = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    }
  };

  return (
    <nav
      aria-label="Sumário da página"
      className="rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-2xs"
    >
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
        <List className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id} className="inline-flex items-center">
              <div
                className={`inline-flex items-center overflow-hidden rounded-lg border text-xs transition-colors ${
                  isActive
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40'
                }`}
              >
                <a
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    const target = document.getElementById(item.id);
                    if (target) {
                      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      window.history.replaceState(null, '', `#${item.id}`);
                      setActiveId(item.id);
                    }
                  }}
                  className="px-2.5 py-1.5 leading-tight"
                >
                  {item.label}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyAnchor(item.id)}
                  title={`Copiar link para "${item.label}"`}
                  aria-label={`Copiar link para seção ${item.label}`}
                  className="cursor-pointer border-l border-slate-200/80 px-1.5 py-1.5 text-slate-500 hover:bg-white hover:text-emerald-700"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface SectionAnchorButtonProps {
  id: string;
  label: string;
}

export function SectionAnchorButton({ id, label }: SectionAnchorButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(null, '', `#${id}`);
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copiar link para "${label}"`}
      aria-label={`Copiar link direto para ${label}`}
      className="ml-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md p-1 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span className="text-[11px] font-semibold text-emerald-700">Copiado</span>
        </>
      ) : (
        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
