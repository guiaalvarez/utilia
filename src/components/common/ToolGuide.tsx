import { BookOpen } from 'lucide-react';
import { ToolGuideData } from '../../data/toolGuides';

interface ToolGuideProps {
  guide: ToolGuideData;
}

export function ToolGuide({ guide }: ToolGuideProps) {
  return (
    <article
      aria-label={guide.title}
      className="mx-auto mt-10 max-w-5xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="mb-6 border-b border-slate-100 pb-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
          <BookOpen className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>Guia prático</span>
        </div>
        <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {guide.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{guide.intro}</p>
      </div>

      <div className="space-y-7 text-sm leading-relaxed text-slate-700">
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
                        <strong className="font-semibold text-slate-900">{b.label}:</strong> {b.text}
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
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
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
                              cIdx === 0 ? 'font-semibold text-slate-900' : 'text-slate-600'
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
    </article>
  );
}
