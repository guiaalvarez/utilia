import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ToolHeaderProps {
  category: string;
  title: string;
  highlight?: string;
  description: string;
  compact?: boolean;
}

export function ToolHeader({
  category,
  title,
  highlight,
  description,
  compact = false,
}: ToolHeaderProps) {
  return (
    <div className={compact ? 'pt-5 pb-3' : 'pt-6 pb-6 sm:pt-8'}>
      <nav aria-label="Navegação estrutural" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Link to="/" className="font-medium transition-colors hover:text-emerald-700">
          Início
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span className="text-slate-400">{category}</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span className="font-semibold text-slate-700 truncate">
          {highlight ? `${title} ${highlight}` : title}
        </span>
      </nav>

      {!compact && (
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {title}{' '}
            {highlight && <span className="text-emerald-600">{highlight}</span>}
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
