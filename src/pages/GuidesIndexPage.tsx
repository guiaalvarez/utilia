import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SEO_GUIDES } from '../data/seoGuides';
import { getToolById } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';

export function GuidesIndexPage() {
  usePageMeta({
    title: 'Guias Práticos — Rescisão CLT, OFX para Excel, XML NF-e e Reforma 2027 | Utilia',
    description:
      'Guias práticos e objetivos em português sobre rescisão CLT, aviso prévio, multa de 40% do FGTS, conversão de OFX/Nubank para Excel, XML de NF-e, CFOP, CLT vs PJ e Reforma Tributária 2027.',
    canonicalPath: '/guias',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('categoria') || 'Todos';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const paramCat = searchParams.get('categoria');
    if (paramCat) setSelectedCategory(paramCat);
  }, [searchParams]);

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(SEO_GUIDES.map((g) => g.category)))],
    [],
  );

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return SEO_GUIDES.filter((g) => {
      if (selectedCategory !== 'Todos' && g.category !== selectedCategory) return false;
      if (!q) return true;
      return `${g.title} ${g.summary} ${g.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(q);
    });
  }, [selectedCategory, query]);

  return (
    <div className="mx-auto max-w-5xl py-6 sm:py-10">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Guias Práticos Utilia
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Respostas diretas para suas dúvidas fiscais, trabalhistas e financeiras
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Artigos objetivos com fórmulas oficiais de 2026, tabelas comparativas e acesso direto às
          ferramentas gratuitas para simular ou converter seus arquivos no navegador.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Categorias de guias">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                if (cat === 'Todos') setSearchParams({});
                else setSearchParams({ categoria: cat });
              }}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar guia (OFX, FGTS, CFOP...)"
            aria-label="Buscar guias práticos"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            Nenhum guia encontrado para &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('Todos');
            }}
            className="mt-3 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
          >
            Mostrar todos os guias
          </button>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {guide.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {guide.readingMinutes} min de leitura
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                    <Link to={`/guias/${guide.slug}`} className="hover:underline">
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{guide.summary}</p>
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
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    Ferramenta: {tool.shortName}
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
