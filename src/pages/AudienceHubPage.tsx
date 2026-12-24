import { ArrowRight, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getToolIcon } from '../components/common/RelatedTools';
import { EmpresasDiagnosticoWidget } from '../components/reforma/EmpresasDiagnosticoWidget';
import { DiaADiaResumoWidget } from '../components/tributario/DiaADiaResumoWidget';
import { TrabalhistaCompletaWidget } from '../components/tributario/TrabalhistaCompletaWidget';
import { AUDIENCE_HUB_LIST, AUDIENCE_HUBS, AudienceId } from '../data/audiences';
import { HUB_TOOLS } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';

interface AudienceHubPageProps {
  audienceId: AudienceId;
}

export function AudienceHubPage({ audienceId }: AudienceHubPageProps) {
  const hub = AUDIENCE_HUBS[audienceId];

  usePageMeta({
    title: hub.seoTitle,
    description: hub.seoDescription,
    canonicalPath: hub.path,
  });

  const tools = hub.toolIds
    .map((id) => HUB_TOOLS.find((t) => t.id === id))
    .filter((t): t is (typeof HUB_TOOLS)[number] => Boolean(t));

  const otherHubs = AUDIENCE_HUB_LIST.filter((h) => h.id !== audienceId);

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-6 pb-10 sm:py-8">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Navegação estrutural" className="flex items-center gap-1.5 text-xs text-slate-600">
            <Link to="/" className="font-medium transition-colors hover:text-emerald-700 hover:underline">
              Início
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-slate-800">{hub.badge}</span>
          </nav>

          <Link
            to="/#ferramentas"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >
            Ver todas as ferramentas
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          {hub.badge}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {hub.title} <span className="text-emerald-600">{hub.highlight}</span>
        </h1>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {hub.subtitle}
        </p>
      </div>

      {/* Atalhos por tarefa */}
      <section aria-label="O que você precisa fazer agora">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          O que você precisa fazer?
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {hub.tasks.map((task) => (
            <Link
              key={task.to}
              to={task.to}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs transition-all hover:border-emerald-400 hover:bg-emerald-50/30"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                  {task.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{task.hint}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>

      {/* Painel interativo dedicado por perfil */}
      {audienceId === 'empresas' && <EmpresasDiagnosticoWidget />}
      {audienceId === 'trabalhadores' && <TrabalhistaCompletaWidget />}
      {audienceId === 'dia-a-dia' && <DiaADiaResumoWidget />}

      {/* Grade de ferramentas do público */}
      <section aria-label="Ferramentas recomendadas">
        <h2 className="text-lg font-bold text-slate-900">Ferramentas deste perfil</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {tools.map((tool) => {
            const Icon = getToolIcon(tool.id);
            return (
              <Link
                key={tool.id}
                to={tool.path}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    {tool.badge && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-slate-900 group-hover:text-emerald-700">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {tool.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    Abrir ferramenta
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Outros perfis + retorno ao catálogo completo */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Explorar outros perfis da Utilia
          </h2>
          <Link
            to="/#ferramentas"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            Ver todas as ferramentas (10)
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {otherHubs.map((other) => (
            <Link
              key={other.id}
              to={other.path}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              <div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-800">
                  {other.title} {other.highlight}
                </p>
                <p className="text-xs text-slate-600">{other.badge}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-emerald-600" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
