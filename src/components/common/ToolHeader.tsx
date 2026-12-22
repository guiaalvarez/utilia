import { ChevronRight, Lock, ShieldCheck } from 'lucide-react';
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
          <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs">
            <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>100% no seu navegador • Seus dados nunca saem do seu computador</span>
          </div>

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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Processamento local
          </span>
        </div>
      )}
    </div>
  );
}
