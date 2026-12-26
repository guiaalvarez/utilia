import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  Compass,
  LayoutGrid,
  Menu,
  Search,
  Star,
  X,
} from 'lucide-react';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AUDIENCE_HUB_LIST } from '../../data/audiences';
import { SITE_MAINTAINER } from '../../data/siteConfig';
import { getToolById, getToolsGroupedByCategory, HUB_TOOLS } from '../../data/tools';
import { trackToolOpen } from '../../utils/analytics';
import { searchSiteNavigation, SiteSearchItem } from '../../utils/siteSearch';
import { loadFavorites, loadRecents, recordRecentTool } from '../../utils/userPreferences';
import { AdSlot } from './AdSlot';
import { getToolIcon } from './RelatedTools';

interface LayoutProps {
  children: ReactNode;
  hideFooter?: boolean;
}

const TYPE_BADGE_STYLES: Record<SiteSearchItem['type'], string> = {
  Ferramenta: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Guia: 'bg-sky-50 text-sky-800 border-sky-200',
  Hub: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Layout({ children, hideFooter = false }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const [mobileQuery, setMobileQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const megaContainerRef = useRef<HTMLDivElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  const groupedTools = useMemo(() => getToolsGroupedByCategory(), []);
  const reformaTool = useMemo(() => getToolById('reforma-tributaria'), []);
  const footerFeaturedTools = useMemo(
    () => [
      reformaTool,
      getToolById('clt-vs-pj'),
      getToolById('limpa-extrato'),
      getToolById('pdf-privado'),
    ],
    [reformaTool],
  );
  const activeTool = useMemo(
    () => HUB_TOOLS.find((t) => t.path === location.pathname),
    [location.pathname],
  );
  const activeHub = useMemo(
    () => AUDIENCE_HUB_LIST.find((h) => h.path === location.pathname),
    [location.pathname],
  );
  const isGuidesActive =
    location.pathname === '/guias' || location.pathname.startsWith('/guias/');

  // Registra acesso recente, fecha menus ao navegar
  useEffect(() => {
    const matched = HUB_TOOLS.find((t) => t.path === location.pathname);
    if (matched) {
      recordRecentTool(matched.id);
      trackToolOpen(matched.id);
    }
    setSearchOpen(false);
    setMegaOpen(false);
    setMobileOpen(false);
    setNavQuery('');
    setMobileQuery('');
  }, [location.pathname]);

  // Atalho global Ctrl/Cmd + K e Esc (captura global para funcionar mesmo com foco em inputs/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyK' || e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        e.stopPropagation();
        setMegaOpen(false);
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // Clique fora fecha mega-menu e busca
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (megaOpen && megaContainerRef.current && !megaContainerRef.current.contains(target)) {
        setMegaOpen(false);
      }
      if (
        searchOpen &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [megaOpen, searchOpen]);

  // Carrega favoritos/recentes atualizados e foca input ao abrir busca
  useEffect(() => {
    if (searchOpen) {
      setFavoriteIds(loadFavorites());
      setRecentIds(loadRecents());
      setHighlightedIdx(0);
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  const emptySearchSuggestions = useMemo<
    Array<SiteSearchItem & { group: 'Favoritas' | 'Recentes' | 'Hubs' | 'Populares' }>
  >(() => {
    const list: Array<
      SiteSearchItem & { group: 'Favoritas' | 'Recentes' | 'Hubs' | 'Populares' }
    > = [];
    const seen = new Set<string>();

    for (const id of favoriteIds) {
      const t = HUB_TOOLS.find((tool) => tool.id === id);
      if (t && !seen.has(t.path)) {
        seen.add(t.path);
        list.push({
          id: `fav:${t.id}`,
          type: 'Ferramenta',
          title: t.name,
          subtitle: t.tagline,
          path: t.path,
          category: t.category,
          group: 'Favoritas',
        });
      }
    }

    for (const id of recentIds) {
      const t = HUB_TOOLS.find((tool) => tool.id === id);
      if (t && !seen.has(t.path)) {
        seen.add(t.path);
        list.push({
          id: `rec:${t.id}`,
          type: 'Ferramenta',
          title: t.name,
          subtitle: t.tagline,
          path: t.path,
          category: t.category,
          group: 'Recentes',
        });
      }
    }

    if (list.length < 4) {
      for (const t of HUB_TOOLS.slice(0, 4)) {
        if (!seen.has(t.path)) {
          seen.add(t.path);
          list.push({
            id: `pop:${t.id}`,
            type: 'Ferramenta',
            title: t.name,
            subtitle: t.tagline,
            path: t.path,
            category: t.category,
            group: 'Populares',
          });
        }
      }
    }

    for (const h of AUDIENCE_HUB_LIST) {
      list.push({
        id: `hub:${h.id}`,
        type: 'Hub',
        title: `${h.title} ${h.highlight}`,
        subtitle: h.badge,
        path: h.path,
        category: 'Hub por perfil',
        group: 'Hubs',
      });
    }

    return list;
  }, [favoriteIds, recentIds]);

  const activeSearchResults = useMemo<SiteSearchItem[]>(() => {
    if (!navQuery.trim()) return emptySearchSuggestions;
    return searchSiteNavigation(navQuery);
  }, [navQuery, emptySearchSuggestions]);

  const mobileSearchResults = useMemo<SiteSearchItem[]>(() => {
    if (!mobileQuery.trim()) return [];
    return searchSiteNavigation(mobileQuery);
  }, [mobileQuery]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [navQuery]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        activeSearchResults.length === 0 ? 0 : (prev + 1) % activeSearchResults.length,
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        activeSearchResults.length === 0
          ? 0
          : (prev - 1 + activeSearchResults.length) % activeSearchResults.length,
      );
      return;
    }
    if (e.key === 'Enter' && activeSearchResults.length > 0) {
      e.preventDefault();
      const chosen = activeSearchResults[highlightedIdx] ?? activeSearchResults[0];
      if (chosen) {
        navigate(chosen.path);
        setSearchOpen(false);
      }
    }
  };

  const footerLinkClass = (path: string) => {
    const isCurrent = location.pathname === path;
    return isCurrent
      ? 'font-semibold text-emerald-700 underline underline-offset-2'
      : 'transition-colors hover:text-emerald-700 hover:underline';
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <Link to="/" className="flex min-w-0 shrink items-center gap-2 focus:outline-none sm:shrink-0 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 shadow-sm">
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-lg font-bold tracking-tight text-slate-900 leading-none">
                Utilia
              </span>
              <span className="mt-0.5 hidden truncate text-xs font-medium text-slate-600 sm:block">
                Finanças, Tributos &amp; Documentos
              </span>
            </div>
          </Link>

          {/* Navegação desktop: Mega-menu Ferramentas + 2 atalhos diretos + Busca Ctrl+K */}
          <nav aria-label="Navegação principal" className="hidden items-center gap-1.5 lg:flex">
            {/* Mega-menu único "Ferramentas" */}
            <div ref={megaContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setMegaOpen((v) => !v);
                }}
                aria-expanded={megaOpen}
                aria-haspopup="true"
                title={
                  activeTool
                    ? `Ferramenta ativa: ${activeTool.name} — abrir todas as ${HUB_TOOLS.length} ferramentas`
                    : `Abrir todas as ${HUB_TOOLS.length} ferramentas por categoria`
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTool || activeHub || megaOpen
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  {activeHub
                    ? `Ferramentas • ${activeHub.id === 'empresas' ? 'Empresas' : activeHub.id === 'trabalhadores' ? 'Trabalhadores' : 'Dia a Dia'}`
                    : 'Ferramentas'}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {megaOpen && (
                <div
                  role="region"
                  aria-label="Catálogo completo de ferramentas"
                  className="absolute left-0 mt-2 w-[700px] -translate-x-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl xl:w-[780px] xl:-translate-x-8"
                >
                  <div className="grid grid-cols-3 gap-x-5 gap-y-4">
                    {groupedTools.map((group) => (
                      <div key={group.category}>
                        <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                          {group.category}
                        </p>
                        <ul className="space-y-1">
                          {group.tools.map((tool) => {
                            const Icon = getToolIcon(tool.id);
                            const isActive = location.pathname === tool.path;
                            return (
                              <li key={tool.id}>
                                <Link
                                  to={tool.path}
                                  aria-current={isActive ? 'page' : undefined}
                                  onClick={() => setMegaOpen(false)}
                                  className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
                                      : 'hover:bg-slate-50'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                      isActive
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-100 group-hover:text-emerald-700'
                                    }`}
                                  >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <div className="min-w-0">
                                    <span
                                      title={tool.name}
                                      className={`block text-xs font-bold leading-snug ${
                                        isActive
                                          ? 'text-emerald-900'
                                          : 'text-slate-900 group-hover:text-emerald-800'
                                      }`}
                                    >
                                      {tool.name}
                                    </span>
                                    <span className="block text-xs leading-snug text-slate-600">
                                      {tool.tagline}
                                    </span>
                                  </div>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Faixa inferior com os 3 Hubs por audiência + catálogo completo */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Compass className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Por perfil:
                      </span>
                      {AUDIENCE_HUB_LIST.map((hub) => {
                        const isHubActive = location.pathname === hub.path;
                        return (
                          <Link
                            key={hub.id}
                            to={hub.path}
                            aria-current={isHubActive ? 'page' : undefined}
                            onClick={() => setMegaOpen(false)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                              isHubActive
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                            }`}
                          >
                            {hub.badge}
                          </Link>
                        );
                      })}
                    </div>

                    <Link
                      to="/"
                      onClick={() => setMegaOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                    >
                      Ver todas as ferramentas
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Atalho direto 1: Simulador Reforma Tributária 2027 */}
            <Link
              to={reformaTool.path}
              aria-current={location.pathname === reformaTool.path ? 'page' : undefined}
              className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                location.pathname === reformaTool.path
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {reformaTool.shortName}
            </Link>

            {/* Atalho direto 2: Guias Práticos */}
            <Link
              to="/guias"
              aria-current={isGuidesActive ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                isGuidesActive
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Guias</span>
            </Link>

            {/* Busca rápida (Ctrl+K) */}
            <div ref={searchContainerRef} className="relative ml-1">
              <button
                type="button"
                onClick={() => {
                  setMegaOpen(false);
                  setSearchOpen((v) => !v);
                }}
                aria-label="Abrir busca rápida (Ctrl+K)"
                aria-expanded={searchOpen}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
              >
                <Search className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span>Buscar</span>
                <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                  Ctrl+K
                </kbd>
              </button>

              {searchOpen && (
                <div
                  role="dialog"
                  aria-label="Busca rápida de ferramentas, guias e hubs"
                  className="absolute right-0 mt-2 w-[400px] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl"
                >
                  <div className="relative">
                    <label htmlFor="header-tool-search" className="sr-only">
                      Buscar ferramentas, guias práticos ou hubs
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      id="header-tool-search"
                      type="text"
                      value={navQuery}
                      onChange={(e) => setNavQuery(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      placeholder="Buscar ferramenta ou guia (Ctrl+K)"
                      title="Digite ferramenta, guia ou sinônimo (pix, nota, extrato, salário, FGTS)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      aria-label="Fechar busca rápida"
                      className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!navQuery.trim() && (
                    <div className="mt-2 flex items-center justify-between px-1 text-[11px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        {favoriteIds.length > 0 ? (
                          <>
                            <Star className="h-3 w-3 text-amber-500" aria-hidden="true" />
                            Favoritas, recentes e hubs
                          </>
                        ) : recentIds.length > 0 ? (
                          <>
                            <Clock className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            Recentes e hubs
                          </>
                        ) : (
                          'Sugestões rápidas'
                        )}
                      </span>
                      <span>↑↓ navegar • Enter abrir • Esc</span>
                    </div>
                  )}

                  <ul
                    role="listbox"
                    aria-label="Resultados da busca"
                    className="mt-1.5 max-h-80 space-y-0.5 overflow-y-auto"
                  >
                    {activeSearchResults.length === 0 ? (
                      <li className="px-3 py-4 text-center text-xs text-slate-600">
                        Nenhum resultado para &ldquo;{navQuery}&rdquo;. Tente termos como pix,
                        extrato, nota, FGTS ou Reforma.
                      </li>
                    ) : (
                      activeSearchResults.map((item, idx) => {
                        const isHighlighted = idx === highlightedIdx;
                        const isCurrent = location.pathname === item.path;
                        return (
                          <li key={item.id} role="option" aria-selected={isHighlighted}>
                            <Link
                              to={item.path}
                              onMouseEnter={() => setHighlightedIdx(idx)}
                              onClick={() => setSearchOpen(false)}
                              className={`flex items-start justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${
                                isHighlighted
                                  ? 'bg-emerald-50 text-emerald-950'
                                  : isCurrent
                                    ? 'bg-slate-100 text-slate-900'
                                    : 'text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <span
                                  title={item.title}
                                  className="block font-semibold leading-snug text-slate-900"
                                >
                                  {item.title}
                                </span>
                                <span className="block text-[11px] leading-snug text-slate-600">
                                  {item.subtitle}
                                </span>
                              </div>
                              <span
                                className={`mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${TYPE_BADGE_STYLES[item.type]}`}
                              >
                                {item.type}
                              </span>
                            </Link>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}
            </div>
          </nav>

          {/* Ações mobile (alvo >= 44px) */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              aria-label={mobileOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <>
                  <Menu className="h-5 w-5" aria-hidden="true" />
                  <span>Menu</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Menu mobile com busca no topo + 10 ferramentas agrupadas por categoria + alvos >= 44px */}
        {mobileOpen && (
          <div className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 shadow-xl lg:hidden">
            {/* Busca no topo do menu mobile */}
            <div className="relative mb-4">
              <label htmlFor="mobile-nav-search" className="sr-only">
                Buscar ferramenta, guia ou hub
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="mobile-nav-search"
                type="text"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder="Buscar ferramenta ou guia..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              {mobileQuery && (
                <button
                  type="button"
                  onClick={() => setMobileQuery('')}
                  aria-label="Limpar busca mobile"
                  className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {mobileQuery.trim() ? (
              <div className="space-y-1">
                {mobileSearchResults.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center text-xs text-slate-600">
                    Nenhum resultado encontrado para &ldquo;{mobileQuery}&rdquo;.
                  </p>
                ) : (
                  mobileSearchResults.map((item) => (
                    <Link
                      key={item.id}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-emerald-50"
                    >
                      <div className="min-w-0">
                        <span className="block truncate font-semibold text-slate-900">
                          {item.title}
                        </span>
                        <span className="block truncate text-xs text-slate-600">
                          {item.subtitle}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${TYPE_BADGE_STYLES[item.type]}`}
                      >
                        {item.type}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-900 hover:bg-slate-100'
                    }`
                  }
                >
                  Todas as ferramentas (Início)
                </NavLink>

                {/* 10 ferramentas agrupadas por categoria */}
                {groupedTools.map((group) => (
                  <div key={group.category} className="mt-2">
                    <p className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {group.category}
                    </p>
                    <div className="space-y-0.5">
                      {group.tools.map((tool) => (
                        <NavLink
                          key={tool.id}
                          to={tool.path}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `flex min-h-[44px] flex-col justify-center rounded-xl px-3.5 py-2 text-sm ${
                              isActive
                                ? 'bg-emerald-50 font-semibold text-emerald-900'
                                : 'font-medium text-slate-800 hover:bg-slate-100'
                            }`
                          }
                        >
                          <span className="leading-snug">{tool.name}</span>
                          <span className="text-[11px] font-normal text-slate-600">
                            {tool.tagline}
                          </span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Hubs por perfil */}
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <p className="px-3.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Por perfil (Hubs)
                  </p>
                  <div className="grid grid-cols-1 gap-1">
                    {AUDIENCE_HUB_LIST.map((hub) => (
                      <NavLink
                        key={hub.id}
                        to={hub.path}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold ${
                            isActive
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-50 text-slate-800 hover:bg-emerald-50'
                          }`
                        }
                      >
                        <span>{hub.badge}</span>
                        <ArrowRight className="h-4 w-4 opacity-70" aria-hidden="true" />
                      </NavLink>
                    ))}
                  </div>
                </div>

                {/* Guias e institucionais */}
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <Link
                    to="/guias"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-50 px-3 text-xs font-semibold text-emerald-800"
                  >
                    Guias Práticos
                  </Link>
                  <Link
                    to="/metodologia"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700"
                  >
                    Metodologia
                  </Link>
                  <Link
                    to="/privacidade"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700"
                  >
                    Privacidade
                  </Link>
                  <Link
                    to="/contato"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700"
                  >
                    Contato
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 sm:px-6">{children}</main>

      {!hideFooter && (
        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <AdSlot
              slotId="utilia-rodape"
              label="Publicidade"
              format="banner"
              className="mb-8"
            />

            <div className="grid grid-cols-1 gap-8 border-t border-slate-100 pt-8 md:grid-cols-4">
              <div>
                <Link to="/" className="inline-flex items-center gap-2 font-bold text-slate-900">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Utilia</span>
                </Link>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  Hub gratuito de ferramentas financeiras, tributárias e de documentos para o Brasil.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Por Perfil
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-600">
                  {AUDIENCE_HUB_LIST.map((hub) => (
                    <li key={hub.id}>
                      <Link
                        to={hub.path}
                        aria-current={location.pathname === hub.path ? 'page' : undefined}
                        className={footerLinkClass(hub.path)}
                      >
                        {hub.badge}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/#ferramentas"
                      className="transition-colors hover:text-emerald-700 hover:underline"
                    >
                      Todas as ferramentas ({HUB_TOOLS.length})
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Destaques &amp; Guias
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-600">
                  {footerFeaturedTools.map((t) => (
                    <li key={t.id}>
                      <Link
                        to={t.path}
                        aria-current={location.pathname === t.path ? 'page' : undefined}
                        className={footerLinkClass(t.path)}
                      >
                        {t.shortName}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/guias"
                      aria-current={isGuidesActive ? 'page' : undefined}
                      className={footerLinkClass('/guias')}
                    >
                      Guias Práticos
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Institucional
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-600">
                  <li>
                    <Link
                      to="/sobre"
                      aria-current={location.pathname === '/sobre' ? 'page' : undefined}
                      className={footerLinkClass('/sobre')}
                    >
                      Sobre a Utilia
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/metodologia"
                      aria-current={location.pathname === '/metodologia' ? 'page' : undefined}
                      className={footerLinkClass('/metodologia')}
                    >
                      Metodologia e Atualizações
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/privacidade"
                      aria-current={location.pathname === '/privacidade' ? 'page' : undefined}
                      className={footerLinkClass('/privacidade')}
                    >
                      Política de Privacidade
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/termos"
                      aria-current={location.pathname === '/termos' ? 'page' : undefined}
                      className={footerLinkClass('/termos')}
                    >
                      Termos de Uso
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/contato"
                      aria-current={location.pathname === '/contato' ? 'page' : undefined}
                      className={footerLinkClass('/contato')}
                    >
                      Contato e Sugestões
                    </Link>
                  </li>
                </ul>
                <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                  Mantido por <strong className="font-semibold text-slate-700">{SITE_MAINTAINER}</strong>.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:flex-row">
              <span>{`© ${year} ${SITE_MAINTAINER}. Todos os direitos reservados.`}</span>
              <span className="text-slate-500">Ferramentas gratuitas • Sem cadastro</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
