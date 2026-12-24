import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdSlot } from '../components/common/AdSlot';
import { getToolIcon } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { AUDIENCE_HUB_LIST } from '../data/audiences';
import { SEO_GUIDES_INDEX } from '../data/seoGuidesIndex';
import { ADSENSE_ENABLED } from '../data/siteConfig';
import { HOME_FAQ_ITEMS, HUB_TOOLS, TOOL_CATEGORIES, ToolCategory } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  clearFavoritesAndRecents,
  loadFavorites,
  loadRecents,
  removeRecentTool,
  toggleFavoriteTool,
} from '../utils/userPreferences';

const QUICK_TASKS = [
  { label: 'Quero simular a Reforma Tributária 2027', to: '/ferramentas/reforma-tributaria' },
  { label: 'Quero organizar notas fiscais (XML NF-e)', to: '/ferramentas/xml-nfe-excel' },
  { label: 'Quero transformar extratos bancários em Excel', to: '/ferramentas/limpa-extrato' },
  { label: 'Quero comparar proposta CLT × PJ', to: '/ferramentas/clt-vs-pj' },
  { label: 'Quero calcular rescisão, férias ou 13º', to: '/para-trabalhadores' },
  { label: 'Quero gerar recibo com QR Pix ou editar PDF', to: '/dia-a-dia' },
];

const HOME_FAQ: FaqEntry[] = HOME_FAQ_ITEMS;

export function HomePage() {
  usePageMeta({
    title: 'Utilia — Ferramentas Financeiras, Tributárias e de Documentos 100% no Navegador',
    description:
      'Hub gratuito e privado de ferramentas para trabalhadores CLT, PJs, MEIs e contadores no Brasil: converta OFX/CSV e XML de NF-e para Excel, compare CLT vs PJ, calcule rescisão, férias, 13º, juros compostos e gere recibos ou junte PDFs.',
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ToolCategory>('Todas');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecents());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2600);
  };

  const favoriteTools = useMemo(
    () =>
      favoriteIds
        .map((id) => HUB_TOOLS.find((t) => t.id === id))
        .filter((t): t is (typeof HUB_TOOLS)[number] => Boolean(t)),
    [favoriteIds],
  );

  const recentTools = useMemo(
    () =>
      recentIds
        .filter((id) => !favoriteIds.includes(id))
        .map((id) => HUB_TOOLS.find((t) => t.id === id))
        .filter((t): t is (typeof HUB_TOOLS)[number] => Boolean(t)),
    [recentIds, favoriteIds],
  );

  const handleToggleFavorite = (toolId: string) => {
    const wasFav = favoriteIds.includes(toolId);
    const tool = HUB_TOOLS.find((t) => t.id === toolId);
    setFavoriteIds(toggleFavoriteTool(toolId));
    if (tool) {
      showToast(
        wasFav
          ? `${tool.name} removido dos favoritos.`
          : `${tool.name} salvo nos favoritos neste navegador.`,
      );
    }
  };

  const handleRemoveRecent = (toolId: string) => {
    setRecentIds(removeRecentTool(toolId));
  };

  const handleClearQuickAccess = () => {
    clearFavoritesAndRecents();
    setFavoriteIds([]);
    setRecentIds([]);
  };

  const filteredTools = useMemo(() => {
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const q = normalize(search.trim());

    const byCategory = HUB_TOOLS.filter(
      (tool) => selectedCategory === 'Todas' || tool.category === selectedCategory,
    );
    if (!q) return byCategory;

    return byCategory
      .map((tool) => {
        const nameNorm = normalize(`${tool.name} ${tool.shortName}`);
        const kwNorm = normalize(tool.keywords.join(' '));
        const catTagNorm = normalize(`${tool.category} ${tool.tagline}`);
        const descNorm = normalize(tool.description);

        let score = 0;
        if (nameNorm.includes(q)) score += 100;
        if (kwNorm.includes(q)) score += 60;
        if (catTagNorm.includes(q)) score += 30;
        if (descNorm.includes(q)) score += 10;
        return { tool, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.tool);
  }, [search, selectedCategory]);

  return (
    <div className="pb-6">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
      {/* Hero compacto com público claro + CTA único */}
      <section className="pt-8 pb-6 sm:pt-10 sm:pb-7">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-700">
                Para trabalhadores CLT, PJs, MEIs e contadores no Brasil
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Extratos, cálculos trabalhistas e PDFs resolvidos{' '}
                <span className="text-emerald-600">direto no navegador</span>
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Converta OFX/CSV e XML de NF-e para Excel, simule a Reforma Tributária, CLT vs PJ,
                rescisão, férias, 13º e juros compostos ou gere recibos e PDFs.
              </p>

              {/* 3 diferenciais claros */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  100% Gratuito
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Sem cadastro
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Arquivos no seu aparelho
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                Seus arquivos e valores ficam apenas no seu aparelho, sem envio para servidores;
                coletamos apenas estatísticas anônimas de visitação
                {ADSENSE_ENABLED ? ' e exibimos anúncios discretos após os resultados' : ''} —{' '}
                <Link
                  to="/privacidade"
                  className="font-semibold text-emerald-700 underline hover:text-emerald-800"
                >
                  Política de Privacidade
                </Link>
                .
              </p>
            </div>

            <div className="w-full shrink-0 md:w-auto">
              <a
                href="#ferramentas"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 md:w-auto"
              >
                Escolher ferramenta
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Seção: O que você precisa fazer? */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              O que você precisa fazer agora?
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {QUICK_TASKS.map((task) => (
                <Link
                  key={task.to}
                  to={task.to}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                >
                  <span>{task.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>

          {/* Nível 2: Soluções por público */}
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {AUDIENCE_HUB_LIST.map((hub) => {
              const HubIcon =
                hub.id === 'empresas'
                  ? Building2
                  : hub.id === 'trabalhadores'
                    ? Briefcase
                    : Sparkles;
              return (
                <Link
                  key={hub.id}
                  to={hub.path}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-emerald-400 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <HubIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                        {hub.badge}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                      {hub.title} {hub.highlight}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {hub.subtitle}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    Ver espaço dedicado
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Barra única compacta: categorias + busca lado a lado */}
          <div
            id="ferramentas"
            className="mt-6 flex flex-col gap-3 border-t border-slate-200/80 pt-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {TOOL_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:px-3 sm:py-1.5 ${
                      active
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 sm:h-3.5 sm:w-3.5"
                aria-hidden="true"
              />
              <input
                id="home-tool-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar (OFX, NF-e, CLT, PDF)..."
                aria-label="Filtrar ferramentas na Utilia"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:rounded-lg sm:py-1.5 sm:pl-8 sm:text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Acesso rápido discreto: compacto quando há poucos itens */}
      {(favoriteTools.length > 0 || recentTools.length > 0) && (
        <section
          aria-label="Suas ferramentas favoritas e recentes"
          className="mx-auto mb-3 max-w-5xl"
        >
          <div className="inline-flex max-w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {favoriteTools.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    Favoritos:
                  </span>
                  {favoriteTools.map((tool) => (
                    <span
                      key={tool.id}
                      className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50/80 text-xs font-semibold text-amber-950"
                    >
                      <Link
                        to={tool.path}
                        className="px-3 py-1 transition-colors hover:text-emerald-800"
                      >
                        {tool.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(tool.id)}
                        aria-label={`Remover ${tool.name} dos favoritos`}
                        title="Remover dos favoritos"
                        className="mr-1 cursor-pointer rounded-full p-0.5 text-amber-700 hover:bg-amber-200/70"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {recentTools.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    Recentes:
                  </span>
                  {recentTools.map((tool) => (
                    <span
                      key={tool.id}
                      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                    >
                      <Link
                        to={tool.path}
                        className="px-3 py-1 transition-colors hover:text-emerald-800"
                      >
                        {tool.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecent(tool.id)}
                        aria-label={`Remover ${tool.name} dos recentes`}
                        title="Remover dos recentes"
                        className="mr-1 cursor-pointer rounded-full p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleClearQuickAccess}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              title="Apagar todos os favoritos e recentes salvos neste navegador"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Limpar tudo
            </button>
          </div>
        </section>
      )}

      {/* Grade de ferramentas */}
      <section aria-label="Catálogo de ferramentas" className="mx-auto max-w-5xl py-2">
        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              Nenhuma ferramenta encontrada para &ldquo;{search}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('Todas');
              }}
              className="mt-3 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
            >
              Mostrar todas as ferramentas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => {
              const Icon = getToolIcon(tool.id);
              const isFav = favoriteIds.includes(tool.id);
              return (
                <article
                  key={tool.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 shadow-xs transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {tool.category}
                        </span>
                        {tool.badge && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            {tool.badge}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(tool.id)}
                          aria-label={
                            isFav
                              ? `Remover ${tool.name} dos favoritos`
                              : `Favoritar ${tool.name}`
                          }
                          aria-pressed={isFav}
                          className="relative z-10 ml-0.5 cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-500"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              isFav ? 'fill-amber-400 text-amber-500' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <h2 className="mt-3.5 text-base font-bold text-slate-900 transition-colors group-hover:text-emerald-700">
                      <Link
                        to={tool.path}
                        className="after:absolute after:inset-0 focus:outline-none"
                      >
                        {tool.name}
                      </Link>
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {tool.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-3">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      Abrir ferramenta
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="py-4">
        <AdSlot slotId="utilia-home-banner" label="Publicidade" format="horizontal" />
      </div>

      {/* Guias práticos orientados à intenção */}
      <section aria-label="Guias práticos por dúvida" className="mx-auto max-w-5xl py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <BookOpen className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              Guias práticos por dúvida
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Passo a passo direto ao ponto com fórmulas de 2026 e atalho para simular agora.
            </p>
          </div>
          <Link
            to="/guias"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            Ver todos os {SEO_GUIDES_INDEX.length} guias
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SEO_GUIDES_INDEX.slice(0, 6).map((guide) => (
            <Link
              key={guide.slug}
              to={`/guias/${guide.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-sm"
            >
              <div>
                <span className="text-[11px] font-semibold text-emerald-700">{guide.category}</span>
                <h3 className="mt-1 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                  {guide.title}
                </h3>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                Ler guia ({guide.readingMinutes} min)
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <ToolFaq
        title="Dúvidas frequentes"
        subtitle="Transparência sobre processamento local, fontes oficiais e compatibilidade."
        items={HOME_FAQ}
      />
    </div>
  );
}
