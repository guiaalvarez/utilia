import { ChevronDown, LayoutGrid, Menu, Search, X } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { SITE_MAINTAINER } from '../../data/siteConfig';
import { HUB_TOOLS } from '../../data/tools';
import { trackToolOpen } from '../../utils/analytics';
import { recordRecentTool } from '../../utils/userPreferences';
import { AdSlot } from './AdSlot';

interface LayoutProps {
  children: ReactNode;
  hideFooter?: boolean;
}

export function Layout({ children, hideFooter = false }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  useEffect(() => {
    const matched = HUB_TOOLS.find((t) => t.path === location.pathname);
    if (matched) {
      recordRecentTool(matched.id);
      trackToolOpen(matched.id);
    }
    setSearchOpen(false);
    setNavQuery('');
    setMobileOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  const navSearchResults = useMemo(() => {
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const q = normalize(navQuery.trim());
    if (!q) return HUB_TOOLS;

    return HUB_TOOLS.map((tool) => {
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
  }, [navQuery]);

  const primaryIds = ['reforma-tributaria', 'xml-nfe-excel', 'clt-vs-pj', 'limpa-extrato'];
  const primaryTools = primaryIds
    .map((id) => HUB_TOOLS.find((t) => t.id === id))
    .filter((t): t is (typeof HUB_TOOLS)[number] => Boolean(t));
  const overflowTools = HUB_TOOLS.filter((t) => !primaryIds.includes(t.id));
  const activeOverflowTool = overflowTools.find((t) => location.pathname === t.path);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 shadow-sm">
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
                Utilia
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500">
                Finanças, Tributos & Documentos
              </span>
            </div>
          </Link>

          {/* Navegação desktop */}
          <nav aria-label="Ferramentas principais" className="hidden items-center gap-0.5 lg:flex">
            {primaryTools.map((tool) => {
              const isActive = location.pathname === tool.path;
              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tool.shortName}
                </Link>
              );
            })}

            {overflowTools.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  onBlur={() => window.setTimeout(() => setMoreOpen(false), 180)}
                  aria-expanded={moreOpen}
                  className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    activeOverflowTool
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>
                    {activeOverflowTool
                      ? `${activeOverflowTool.shortName} (+${overflowTools.length - 1})`
                      : `Outras Ferramentas (${overflowTools.length})`}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {overflowTools.map((tool) => {
                      const isActive = location.pathname === tool.path;
                      return (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setMoreOpen(false)}
                          className={`block rounded-lg px-3 py-2 text-xs font-semibold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {tool.shortName}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Busca rápida no menu */}
            <div className="relative ml-1">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Buscar ferramenta"
                aria-expanded={searchOpen}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buscar</span>
              </button>
              {searchOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="relative">
                    <label htmlFor="header-tool-search" className="sr-only">
                      Buscar qualquer ferramenta da Utilia
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      id="header-tool-search"
                      type="text"
                      value={navQuery}
                      onChange={(e) => setNavQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setSearchOpen(false);
                        if (e.key === 'Enter' && navSearchResults.length > 0) {
                          navigate(navSearchResults[0].path);
                          setSearchOpen(false);
                        }
                      }}
                      placeholder="Buscar ferramenta..."
                      title="Digite o nome ou sinônimo (ex.: OFX, NF-e, CLT, Pix, PDF)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white focus:outline-none"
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
                  <ul className="mt-2 max-h-64 space-y-0.5 overflow-y-auto">
                    {navSearchResults.length === 0 ? (
                      <li className="px-3 py-3 text-center text-xs text-slate-500">
                        Nenhuma ferramenta encontrada.
                      </li>
                    ) : (
                      navSearchResults.map((tool) => (
                        <li key={tool.id}>
                          <Link
                            to={tool.path}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-emerald-50"
                          >
                            <span className="font-semibold text-slate-900">{tool.name}</span>
                          </Link>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label={mobileOpen ? 'Fechar menu de ferramentas' : 'Abrir menu de ferramentas'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {mobileOpen && (
          <div className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-800 hover:bg-slate-100'
                  }`
                }
              >
                Todas as ferramentas (Início)
              </NavLink>

              <p className="mt-2.5 px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Reforma & Fiscal
              </p>
              {primaryTools.map((tool) => (
                <NavLink
                  key={tool.id}
                  to={tool.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {tool.shortName}
                </NavLink>
              ))}

              <p className="mt-2.5 px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Outras Ferramentas
              </p>
              {overflowTools.map((tool) => (
                <NavLink
                  key={tool.id}
                  to={tool.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {tool.shortName}
                </NavLink>
              ))}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 px-2">
                <Link
                  to="/guias"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
                >
                  Guias Práticos
                </Link>
                <Link
                  to="/metodologia"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Metodologia
                </Link>
                <Link
                  to="/privacidade"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Privacidade
                </Link>
                <Link
                  to="/contato"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Contato
                </Link>
              </div>
            </div>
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
                Ferramentas
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                {HUB_TOOLS.map((t) => (
                  <li key={t.id}>
                    <Link to={t.path} className="transition-colors hover:text-emerald-700 hover:underline">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Institucional & Perfis
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <Link to="/para-empresas" className="transition-colors hover:text-emerald-700 hover:underline">
                    Utilia para Empresas
                  </Link>
                </li>
                <li>
                  <Link to="/para-trabalhadores" className="transition-colors hover:text-emerald-700 hover:underline">
                    Utilia para Trabalhadores
                  </Link>
                </li>
                <li>
                  <Link to="/dia-a-dia" className="transition-colors hover:text-emerald-700 hover:underline">
                    Utilia para o Dia a Dia
                  </Link>
                </li>
                <li>
                  <Link to="/guias" className="transition-colors hover:text-emerald-700 hover:underline">
                    Guias Práticos
                  </Link>
                </li>
                <li>
                  <Link to="/sobre" className="transition-colors hover:text-emerald-700 hover:underline">
                    Sobre a Utilia
                  </Link>
                </li>
                <li>
                  <Link to="/metodologia" className="transition-colors hover:text-emerald-700 hover:underline">
                    Metodologia e Atualizações
                  </Link>
                </li>
                <li>
                  <Link to="/privacidade" className="transition-colors hover:text-emerald-700 hover:underline">
                    Política de Privacidade
                  </Link>
                </li>
                <li>
                  <Link to="/termos" className="transition-colors hover:text-emerald-700 hover:underline">
                    Termos de Uso
                  </Link>
                </li>
                <li>
                  <Link to="/contato" className="transition-colors hover:text-emerald-700 hover:underline">
                    Contato e Sugestões
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Transparência
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Projeto independente mantido por{' '}
                <strong className="font-semibold text-slate-800">{SITE_MAINTAINER}</strong>, com
                fórmulas documentadas na página de{' '}
                <Link to="/metodologia" className="font-medium text-emerald-700 underline hover:text-emerald-800">
                  Metodologia
                </Link>
                .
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
