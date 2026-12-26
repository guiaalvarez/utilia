import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Scale,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageToc, SectionAnchorButton, TocItem } from '../components/common/PageToc';
import { getToolIcon } from '../components/common/RelatedTools';
import { GuideRichText } from '../components/guides/GuideRichText';
import { getGuideBySlug, getRelatedGuidesForGuide } from '../data/seoGuides';
import { getToolById } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';
import { NotFoundPage } from './NotFoundPage';

function formatIsoDateBR(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function toAnchorId(heading: string, idx: number): string {
  const clean = heading
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return clean ? `secao-${idx + 1}-${clean}` : `secao-${idx + 1}`;
}

export function GuideArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const guide = getGuideBySlug(slug);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);

  usePageMeta({
    title: guide ? guide.seoTitle : 'Guia não encontrado | Utilia',
    description: guide
      ? guide.seoDescription
      : 'O guia solicitado não foi encontrado na Utilia.',
    canonicalPath: guide ? `/guias/${guide.slug}` : '/guias',
    robots: guide ? 'index, follow' : 'noindex, follow',
  });

  const sectionAnchors = useMemo(() => {
    if (!guide) return [];
    return guide.sections.map((sec, idx) => ({
      id: toAnchorId(sec.heading, idx),
      label: sec.heading,
    }));
  }, [guide]);

  const tocItems = useMemo<TocItem[]>(() => {
    if (!guide) return [];
    const items: TocItem[] = [
      { id: 'resumo', label: 'Resumo direto' },
      ...sectionAnchors.map((a) => ({
        id: a.id,
        label: a.label,
      })),
    ];
    if (guide.faq.length > 0) items.push({ id: 'faq', label: 'Dúvidas frequentes' });
    if (guide.sources.length > 0) items.push({ id: 'fontes', label: 'Fontes oficiais' });
    return items;
  }, [guide, sectionAnchors]);

  if (!guide) {
    return <NotFoundPage />;
  }

  const tool = getToolById(guide.toolId);
  const ToolIcon = getToolIcon(tool.id);
  const relatedGuides = getRelatedGuidesForGuide(guide.slug, 3);

  return (
    <article className="mx-auto max-w-4xl py-6 sm:py-10">
      {/* Breadcrumb clicável: Início → Guias → Título (coerente com BreadcrumbList JSON-LD) */}
      <nav
        aria-label="Navegação estrutural"
        className="mb-5 flex min-w-0 items-center gap-1 text-xs text-slate-600 sm:gap-1.5"
      >
        <Link to="/" className="shrink-0 font-medium hover:text-emerald-700 hover:underline">
          Início
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <Link to="/guias" className="shrink-0 font-medium hover:text-emerald-700 hover:underline">
          Guias Práticos
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <span
          aria-current="page"
          title={guide.title}
          className="min-w-0 truncate font-semibold text-slate-800"
        >
          {guide.title}
        </span>
      </nav>

      {/* Cabeçalho */}
      <header>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Link
            to={`/guias?categoria=${encodeURIComponent(guide.category)}`}
            className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            {guide.category}
          </Link>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{`${guide.readingMinutes} min de leitura`}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {`Publicado em ${formatIsoDateBR(guide.publishedAt)}`}
              {guide.updatedAt !== guide.publishedAt
                ? ` • Revisado em ${formatIsoDateBR(guide.updatedAt)}`
                : ''}
            </span>
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {guide.title}
        </h1>

        {/* Responsável e nota de revisão */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <Link
              to="/metodologia"
              className="font-semibold text-slate-800 hover:text-emerald-700 hover:underline"
            >
              {guide.author}
            </Link>
            {guide.authorRole && <span className="text-slate-500">({guide.authorRole})</span>}
            {guide.reviewer && guide.reviewer !== guide.author && (
              <span>
                • Revisado por <strong>{guide.reviewer}</strong>
                {guide.reviewerRole ? ` (${guide.reviewerRole})` : ''}
              </span>
            )}
            <span>• Atualizado em {formatIsoDateBR(guide.updatedAt)}</span>
          </span>
        </div>
        {guide.revisionNote && (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            <strong className="font-semibold text-slate-700">O que mudou nesta revisão:</strong>{' '}
            {guide.revisionNote}
          </p>
        )}

        {/* Resumo direto */}
        <div
          id="resumo"
          className="mt-5 scroll-mt-32 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Resumo direto
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800 sm:text-base">
            <GuideRichText text={guide.summary} />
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

      {/* Sumário discreto com destaque da seção ao rolar e links copiáveis */}
      <div className="mt-6">
        <PageToc items={tocItems} title="Neste guia" />
      </div>

      {/* Corpo do guia */}
      <div className="mt-8 space-y-8">
        {guide.sections.map((sec, idx) => {
          const anchorId = sectionAnchors[idx]?.id ?? `secao-${idx + 1}`;
          return (
            <section key={anchorId} id={anchorId} className="scroll-mt-32 space-y-3.5">
              <h2 className="inline-flex items-center text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                <span>{sec.heading}</span>
                <SectionAnchorButton id={anchorId} label={sec.heading} />
              </h2>

              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  <GuideRichText text={p} />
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
                      <span>
                        <GuideRichText text={b} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {sec.table && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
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
                              <GuideRichText text={cell} />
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
                  <GuideRichText text={sec.callout} />
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* FAQ própria por tema (título próprio por guia) */}
      {guide.faq.length > 0 && (
        <section id="faq" className="mt-10 scroll-mt-32">
          <div className="mb-5 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              <HelpCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Dúvidas frequentes
            </div>
            <h2 className="mt-2 inline-flex items-center justify-center text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              <span>{guide.faqTitle}</span>
              <SectionAnchorButton id="faq" label={guide.faqTitle} />
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{guide.faqSubtitle}</p>
          </div>

          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {guide.faq.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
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
                    <div className="px-5 pb-4 text-sm leading-relaxed text-slate-700">
                      <GuideRichText text={item.answer} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Fontes oficiais consultadas */}
      {guide.sources.length > 0 && (
        <section
          id="fontes"
          aria-label="Fontes oficiais consultadas"
          className="mt-8 scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <h2 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
            <Scale className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Fontes oficiais e referências normativas</span>
            <SectionAnchorButton id="fontes" label="Fontes oficiais" />
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-700">
            {guide.sources.map((src) => (
              <li key={src.url + src.label} className="flex flex-wrap items-baseline gap-1.5">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-950"
                >
                  <span>{src.label}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
                {src.note && <span className="text-slate-600">— {src.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CTA final temático (sem texto genérico repetido) */}
      <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-2xs">
        <p className="text-base font-bold text-slate-900">{guide.ctaClosingTitle}</p>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          <GuideRichText text={guide.ctaClosingDescription} />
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
            Ver tabelas e metodologia
          </Link>
        </div>
      </div>

      {/* Guias relacionados (sempre 3, cruzando categorias quando faz sentido) */}
      {relatedGuides.length > 0 && (
        <section aria-label="Guias relacionados" className="mt-10 border-t border-slate-200 pt-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Continue lendo
            </h2>
            <Link to="/guias" className="text-xs font-semibold text-emerald-700 hover:underline">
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
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {rel.category} • {rel.readingMinutes} min
                  </span>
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
