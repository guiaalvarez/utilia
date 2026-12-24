import { BookOpen, ChevronDown } from 'lucide-react';
import { ToolGuideData } from '../../data/toolGuides';

interface ToolGuideProps {
  guide: ToolGuideData;
}

export function ToolGuide({ guide }: ToolGuideProps) {
  return (
    <article
      aria-label={guide.title}
      className="mx-auto mt-8 max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition-colors hover:bg-slate-50/80 sm:p-6">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
              <BookOpen className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Guia prático — clique para expandir</span>
            </div>
            <h2 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {guide.title}
            </h2>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {guide.intro}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-transform duration-200 group-open:rotate-180">
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </span>
        </summary>

        <div className="space-y-7 border-t border-slate-100 p-6 text-sm leading-relaxed text-slate-700 sm:p-8">
          {guide.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">{section.heading}</h3>

              {section.paragraphs?.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}

              {section.bullets && section.bullets.length > 0 && (
                <ul className="list-disc space-y-1.5 pl-5 text-slate-700">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>
                      {b.label ? (
                        <>
                          <strong className="font-semibold text-slate-900">{b.label}:</strong>{' '}
                          {b.text}
                        </>
                      ) : (
                        b.text
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                        {section.table.headers.map((h) => (
                          <th key={h} className="px-4 py-2.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/60">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-2.5 ${
                                cIdx === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      </details>
    </article>
  );
}
