import { ArrowLeft, Compass, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HUB_TOOLS } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFoundPage() {
  usePageMeta({
    title: 'Página não encontrada (404) | Utilia',
    description:
      'A página que você procurou não foi encontrada na Utilia. Escolha uma das nossas ferramentas gratuitas 100% no navegador.',
    robots: 'noindex, follow',
  });

  const featured = HUB_TOOLS.slice(0, 4);

  return (
    <div className="mx-auto max-w-3xl py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>

      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">
        Erro 404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Página não encontrada
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
        O endereço que você acessou não existe ou foi movido. Você pode voltar à página inicial ou
        abrir diretamente uma das ferramentas abaixo:
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para o início
        </Link>
        <Link
          to="/ferramentas/reforma-tributaria"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
        >
          <Scale className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Simulador Reforma 2027
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
        {featured.map((tool) => (
          <Link
            key={tool.id}
            to={tool.path}
            className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <p className="text-sm font-bold text-slate-900">{tool.name}</p>
            <p className="mt-1 text-xs text-slate-600">{tool.tagline}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
