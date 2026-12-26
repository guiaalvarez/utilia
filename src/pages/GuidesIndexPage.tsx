import { ArrowRight, BookOpen, Calendar, Clock, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { stripGuideMarkup } from '../components/guides/GuideRichText';
import { SEO_GUIDES, SeoGuide } from '../data/seoGuides';
import { getToolById } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';
import { normalizeSearchText } from '../utils/siteSearch';

const GUIDE_SYNONYMS: Record<string, string[]> = {
  demissao: ['rescisao', 'aviso', 'fgts', 'multa', 'acordo', 'justa causa'],
  fgts: ['multa', '40%', 'saque', 'rescisao'],
  extrato: ['ofx', 'ofc', 'csv', 'nubank', 'excel', 'banco'],
  nota: ['xml', 'nf-e', 'nfe', 'cfop', 'ncm', 'cst', 'produtos'],
  imposto: ['reforma', 'cbs', 'ibs', 'irrf', 'inss', 'simples', 'fator r'],
  salario: ['clt', 'pj', 'rescisao', 'irrf', 'inss', 'fator r'],
  pix: ['extrato', 'nubank', 'ofx'],
};

function formatIsoDateBR(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/**
 * Resolve a categoria ativa a partir do parâmetro de URL (?categoria=...),
 * normalizando acentos e espaços para nunca ativar "Todos" junto com uma categoria.
 */
export function resolveActiveGuideCategory(
  paramValue: string | null,
  availableCategories: string[],
): string {
  if (!paramValue || !paramValue.trim()) return 'Todos';
  const normalizedParam = normalizeSearchText(paramValue.trim());
  const exact = availableCategories.find(
    (cat) => normalizeSearchText(cat) === normalizedParam,
  );
  return exact ?? 'Todos';
}

function guideMatchesQuery(guide: SeoGuide, rawQuery: string): boolean {
  const q = normalizeSearchText(rawQuery).trim();
  if (!q) return true;

  const bodyText = normalizeSearchText(
    [
      guide.title,
      guide.summary,
      guide.category,
      ...guide.sections.map(
        (s) =>
          `${s.heading} ${s.paragraphs.join(' ')} ${(s.bullets ?? []).join(' ')} ${s.callout ?? ''}`,
      ),
      ...guide.faq.map((f) => `${f.question} ${f.answer}`),
    ]
      .map(stripGuideMarkup)
      .join(' '),
  );

  if (bodyText.includes(q)) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const syns = GUIDE_SYNONYMS[token];
    if (syns && syns.some((syn) => bodyText.includes(syn))) {
      return true;
    }
  }
  return false;
}

export function GuidesIndexPage() {
  usePageMeta({
    title: 'Guias Práticos — Rescisão CLT, OFX para Excel, XML NF-e e Reforma Tributária | Utilia',
    description:
      'Guias práticos em português com exemplos conferidos e fontes oficiais: rescisão CLT, aviso prévio, multa de 40% do FGTS, OFX/OFC e Nubank para Excel, XML de NF-e, CFOP, CLT vs PJ e transição da Reforma Tributária (2026–2033).',
    canonicalPath: '/guias',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(SEO_GUIDES.map((g) => g.category)))],
    [],
  );

  // Estado derivado diretamente da URL — elimina dessincronia onde "Todos" ficava marcado junto
  const selectedCategory = useMemo(
    () => resolveActiveGuideCategory(searchParams.get('categoria'), categories),
    [searchParams, categories],
  );

  const handleSelectCategory = (cat: string) => {
    if (cat === 'Todos') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ categoria: cat }, { replace: true });
    }
  };

  const matchingQueryAllCategories = useMemo(
    () => SEO_GUIDES.filter((g) => guideMatchesQuery(g, query)),
    [query],
  );

  const filtered = useMemo(
    () =>
      matchingQueryAllCategories.filter(
        (g) => selectedCategory === 'Todos' || g.category === selectedCategory,
      ),
    [matchingQueryAllCategories, selectedCategory],
  );

  const hiddenByCategoryCount =
    selectedCategory !== 'Todos' ? matchingQueryAllCategories.length - filtered.length : 0;

  return (
    <div className="mx-auto max-w-5xl py-6 sm:py-10">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Guias Práticos Utilia
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Respostas diretas com exemplos conferidos e fontes oficiais
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Tabelas comparativas, exemplos conferidos no motor de cálculo da Utilia e links diretos
          para a legislação oficial.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filtrar guias por categoria"
        >
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={`${cat}-${isActive ? 'active' : 'idle'}`}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectCategory(cat)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs hover:bg-slate-800'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/60'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="guides-search" className="sr-only">
            Buscar guias práticos por assunto ou palavra-chave
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="guides-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar guia (OFX, FGTS, Fator R)"
            title="Busca no título, resumo, conteúdo e sinônimos (demissão, nota, imposto, salário)"
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca de guias"
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Nenhum guia encontrado
            {query.trim() ? ` para "${query.trim()}"` : ''}
            {selectedCategory !== 'Todos' ? ` na categoria "${selectedCategory}"` : ''}.
          </p>
          {selectedCategory !== 'Todos' && (
            <p className="mt-1.5 text-xs text-slate-600">
              {hiddenByCategoryCount > 0
                ? `O filtro de categoria está escondendo ${hiddenByCategoryCount} ${hiddenByCategoryCount === 1 ? 'guia correspondente' : 'guias correspondentes'} em outros temas.`
                : 'O filtro de categoria ativo pode estar ocultando resultados de outras áreas.'}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {selectedCategory !== 'Todos' && (
              <button
                type="button"
                onClick={() => handleSelectCategory('Todos')}
                className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Limpar filtro de categoria
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQuery('');
                handleSelectCategory('Todos');
              }}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Mostrar todos os guias ({SEO_GUIDES.length})
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((guide) => {
            const tool = getToolById(guide.toolId);
            return (
              <article
                key={guide.slug}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                      {guide.category}
                    </span>
                    <div className="flex items-center gap-3 text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{`${guide.readingMinutes} min`}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>{formatIsoDateBR(guide.updatedAt)}</span>
                      </span>
                    </div>
                  </div>
                  <h2 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                    <Link to={`/guias/${guide.slug}`} className="hover:underline">
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {stripGuideMarkup(guide.summary)}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <Link
                    to={`/guias/${guide.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Ler guia completo
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={tool.path}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    {tool.name}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
