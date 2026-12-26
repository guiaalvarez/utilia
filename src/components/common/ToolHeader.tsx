import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getToolById, getToolPrimaryHub, HUB_TOOLS, ToolId } from '../../data/tools';

interface ToolHeaderProps {
  category: string;
  title: string;
  highlight?: string;
  description: string;
  compact?: boolean;
  toolId?: ToolId;
}

export function ToolHeader({
  category,
  title,
  highlight,
  description,
  compact = false,
  toolId,
}: ToolHeaderProps) {
  const location = useLocation();
  const matchedTool = toolId
    ? getToolById(toolId)
    : HUB_TOOLS.find((t) => t.path === location.pathname);
  const hub = matchedTool ? getToolPrimaryHub(matchedTool.id) : null;
  const canonicalToolName = matchedTool
    ? matchedTool.name
    : highlight
      ? `${title} ${highlight}`
      : title;

  return (
    <div className={compact ? 'pt-4 pb-2.5' : 'pt-4 pb-4 sm:pt-5 sm:pb-5'}>
      <nav
        aria-label="Navegação estrutural"
        className="mb-3 flex min-w-0 items-center gap-1 text-xs text-slate-600 sm:gap-1.5"
      >
        <Link
          to="/"
          className="shrink-0 font-medium transition-colors hover:text-emerald-700 hover:underline"
        >
          Início
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        {hub ? (
          <Link
            to={hub.path}
            className="shrink-0 font-medium text-slate-600 transition-colors hover:text-emerald-700 hover:underline"
          >
            <span className="sm:hidden">
              {hub.id === 'empresas'
                ? 'Empresas'
                : hub.id === 'trabalhadores'
                  ? 'Trabalhadores'
                  : 'Dia a Dia'}
            </span>
            <span className="hidden sm:inline">{hub.badge}</span>
          </Link>
        ) : (
          <Link
            to="/"
            className="shrink-0 font-medium text-slate-600 transition-colors hover:text-emerald-700 hover:underline"
          >
            {category}
          </Link>
        )}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <span
          title={canonicalToolName}
          aria-current="page"
          className="min-w-0 truncate font-semibold text-slate-800"
        >
          {canonicalToolName}
        </span>
      </nav>

      {!compact && (
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {title} {highlight && <span className="text-emerald-600">{highlight}</span>}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {description}
          </p>
        </div>
      )}

      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {title} {highlight && <span className="text-emerald-600">{highlight}</span>}
          </h1>
        </div>
      )}
    </div>
  );
}
