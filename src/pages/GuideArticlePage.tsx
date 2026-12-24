import { ArrowLeft, ArrowRight, BookOpen, Calendar, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getToolIcon } from '../components/common/RelatedTools';
import { ToolFaq } from '../components/common/ToolFaq';
import { getGuideBySlug, SEO_GUIDES } from '../data/seoGuides';
import { getToolById } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';
import { NotFoundPage } from './NotFoundPage';

function formatIsoDateBR(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function GuideArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const guide = getGuideBySlug(slug);

  usePageMeta({
    title: guide ? guide.seoTitle : 'Guia não encontrado | Utilia',
    description: guide
      ? guide.seoDescription
      : 'O guia solicitado não foi encontrado na Utilia.',
    canonicalPath: guide ? `/guias/${guide.slug}` : '/guias',
    robots: guide ? 'index, follow' : 'noindex, follow',
  });

  if (!guide) {
    return <NotFoundPage />;
  }

  const tool = getToolById(guide.toolId);
  const ToolIcon = getToolIcon(tool.id);

  const relatedGuides = SEO_GUIDES.filter(
    (g) => g.slug !== guide.slug && (g.toolId === guide.toolId || g.category === guide.category),
  ).slice(0, 3);

  return (
    <article className="mx-auto max-w-4xl py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Navegação estrutural" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <Link to="/" className="hover:text-emerald-700 hover:underline">
          Início
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link to="/guias" className="hover:text-emerald-700 hover:underline">
          Guias Práticos
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link
          to={`/guias?categoria=${encodeURIComponent(guide.category)}`}
          className="font-medium text-slate-700 hover:text-emerald-700 hover:underline"
        >
          {guide.category}
        </Link>
      </nav>

      {/* Header */}
      <header>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {guide.readingMinutes} min de leitura
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Publicado em {formatIsoDateBR(guide.publishedAt)}
            {guide.updatedAt !== guide.publishedAt && (
              <> • Atualizado em {formatIsoDateBR(guide.updatedAt)}</>
            )}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {guide.title}
        </h1>

        {/* Resposta direta (Featured Snippet friendly) */}
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Resumo direto
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800 sm:text-base">
            {guide.summary}
          </p>
        </div>
      </header>

      {/* CTA principal para a ferramenta */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <ToolIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Ferramenta gratuita • Sem cadastro
            </p>
            <p className="mt-0.5 text-base font-bold text-white">{tool.name}</p>
            <p className="mt-0.5 text-xs text-slate-300">{tool.tagline}</p>
          </div>
        </div>
        <Link
          to={tool.path}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {guide.ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Corpo do guia */}
      <div className="mt-8 space-y-8">
        {guide.sections.map((sec, idx) => (
          <section key={idx} className="space-y-3.5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {sec.heading}
            </h2>

            {sec.paragraphs.map((p, pIdx) => (
              <p key={pIdx} className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {p}
              </p>
            ))}

            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
                {sec.bullets.map((b, bIdx) => (
                  <li
                    key={bIdx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}

            {sec.table && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      {sec.table.headers.map((h, hIdx) => (
                        <th key={hIdx} className="px-4 py-3 font-bold text-slate-900">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sec.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 ${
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

            {sec.callout && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-xs leading-relaxed font-medium text-amber-950 sm:text-sm">
                {sec.callout}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* FAQ do guia */}
      {guide.faq.length > 0 && (
        <div className="mt-10">
          <ToolFaq title="Perguntas frequentes sobre este tema" items={guide.faq} />
        </div>
      )}

      {/* CTA final */}
      <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-2xs">
        <p className="text-base font-bold text-slate-900">
          Quer fazer o cálculo ou a conversão com seus próprios dados agora?
        </p>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          Use <strong>{tool.name}</strong> gratuitamente e sem cadastro.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={tool.path}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {guide.ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/metodologia"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Ver fontes e metodologia
          </Link>
        </div>
      </div>

      {/* Guias relacionados */}
      {relatedGuides.length > 0 && (
        <section aria-label="Guias relacionados" className="mt-10 border-t border-slate-200 pt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Guias relacionados
            </h2>
            <Link
              to="/guias"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ver todos os guias
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                to={`/guias/${rel.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-sm"
              >
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700">{rel.category}</span>
                  <h3 className="mt-1.5 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                    {rel.title}
                  </h3>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  Ler guia
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        <Link
          to="/guias"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar para todos os guias práticos
        </Link>
      </div>
    </article>
  );
}
