import { ChevronDown, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import { SectionAnchorButton } from './PageToc';

export interface FaqEntry {
  question: string;
  answer: string;
}

interface ToolFaqProps {
  id?: string;
  title?: string;
  subtitle?: string;
  items: FaqEntry[];
}

export function ToolFaq({
  id = 'faq',
  title = 'Perguntas frequentes',
  subtitle = 'Dúvidas práticas sobre regras, uso e resultados.',
  items,
}: ToolFaqProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id={id} className="mx-auto max-w-4xl scroll-mt-24 py-10">
      <div className="mb-6 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          <HelpCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Dúvidas frequentes
        </div>
        <h2 className="mt-2.5 inline-flex items-center justify-center text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          <span>{title}</span>
          <SectionAnchorButton id={id} label={title} />
        </h2>
        {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.question}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 focus:outline-none"
              >
                <span className="text-sm font-semibold text-slate-900 sm:text-base">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-emerald-600' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-sm leading-relaxed text-slate-600">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
