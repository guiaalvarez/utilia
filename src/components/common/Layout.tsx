import { ChevronDown, LayoutGrid, Lock, Menu, ShieldCheck, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { SITE_MAINTAINER, SITE_REPO_URL } from '../../data/siteConfig';
import { HUB_TOOLS } from '../../data/tools';
import { AdSlot } from './AdSlot';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const year = new Date().getFullYear();

  const primaryTools = HUB_TOOLS.slice(0, 5);
  const overflowTools = HUB_TOOLS.slice(5);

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
                Utilia<span className="text-emerald-600">.</span>
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500">
                Finanças, Tributos & Documentos
              </span>
            </div>
          </Link>

          {/* Navegação desktop */}
          <nav aria-label="Ferramentas principais" className="hidden items-center gap-0.5 lg:flex">
            {primaryTools.map((tool) => (
              <NavLink
                key={tool.id}
                to={tool.path}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {tool.shortName}
              </NavLink>
            ))}

            {overflowTools.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  onBlur={() => window.setTimeout(() => setMoreOpen(false), 180)}
                  aria-expanded={moreOpen}
                  className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <span>Mais ({overflowTools.length})</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {overflowTools.map((tool) => (
                      <NavLink
                        key={tool.id}
                        to={tool.path}
                        onClick={() => setMoreOpen(false)}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`
                        }
                      >
                        {tool.shortName}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">100% local no navegador</span>
              <span className="sm:hidden flex items-center gap-1">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Privado
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menu de ferramentas"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold ${
                    isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                Todas as ferramentas (Início)
              </NavLink>
              {HUB_TOOLS.map((tool) => (
                <NavLink
                  key={tool.id}
                  to={tool.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {tool.shortName}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">{children}</main>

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
                <span>
                  Utilia<span className="text-emerald-600">.</span>
                </span>
              </Link>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                Hub gratuito de ferramentas financeiras, tributárias e de documentos para o Brasil.
                Processamento 100% client-side: seus arquivos nunca são enviados a servidores.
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
                Institucional
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <Link to="/sobre" className="transition-colors hover:text-emerald-700 hover:underline">
                    Sobre a Utilia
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
                Responsável & Código
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Projeto independente mantido por{' '}
                <strong className="font-semibold text-slate-800">{SITE_MAINTAINER}</strong>. Código
                público e auditável no{' '}
                <a
                  href={SITE_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-700 underline hover:text-emerald-800"
                >
                  GitHub
                </a>
                .
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400 sm:flex-row">
            <span>
              © {year} Utilia — Mantido por {SITE_MAINTAINER}.
            </span>
            <div className="flex items-center gap-4">
              <Link to="/privacidade" className="hover:text-slate-600 hover:underline">
                Privacidade
              </Link>
              <Link to="/termos" className="hover:text-slate-600 hover:underline">
                Termos
              </Link>
              <Link to="/contato" className="hover:text-slate-600 hover:underline">
                Contato
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
