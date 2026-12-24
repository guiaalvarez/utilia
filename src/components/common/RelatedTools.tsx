import {
  ArrowRight,
  BookOpen,
  Calculator,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Gift,
  Receipt,
  Scale,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getGuidesByToolId } from '../../data/seoGuides';
import { HUB_TOOLS } from '../../data/tools';

export function getToolIcon(id: string) {
  switch (id) {
    case 'reforma-tributaria':
      return Scale;
    case 'limpa-extrato':
      return FileSpreadsheet;
    case 'xml-nfe-excel':
      return FileCode2;
    case 'clt-vs-pj':
      return Calculator;
    case 'rescisao-clt':
      return FileCheck2;
    case 'ferias-clt':
      return Sun;
    case 'decimo-terceiro':
      return Gift;
    case 'juros-compostos':
      return TrendingUp;
    case 'gerador-recibo-pdf':
      return Receipt;
    case 'pdf-privado':
    default:
      return FileText;
  }
}

interface RelatedToolsProps {
  currentToolId: string;
}

export function RelatedTools({ currentToolId }: RelatedToolsProps) {
  const current = HUB_TOOLS.find((t) => t.id === currentToolId);
  const sameCategory = HUB_TOOLS.filter(
    (t) => t.id !== currentToolId && current && t.category === current.category,
  );
  const otherCategory = HUB_TOOLS.filter(
    (t) => t.id !== currentToolId && (!current || t.category !== current.category),
  );
  const others = [...sameCategory, ...otherCategory].slice(0, 3);
  const matchingGuides = getGuidesByToolId(currentToolId);

  return (
    <div className="mx-auto max-w-6xl">
      {matchingGuides.length > 0 && (
        <section aria-label="Guias práticos relacionados" className="pt-8 pb-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Guias práticos sobre esta ferramenta
            </h2>
            <Link
              to="/guias"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              Ver todos os guias
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {matchingGuides.slice(0, 3).map((guide) => (
              <Link
                key={guide.slug}
                to={`/guias/${guide.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-sm"
              >
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Guia prático • {guide.readingMinutes} min
                  </span>
                  <h3 className="mt-1 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                    {guide.title}
                  </h3>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  Ler passo a passo
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Outras ferramentas na Utilia" className="py-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">
          Outras ferramentas gratuitas na Utilia
        </h2>
        <Link
          to="/"
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
        >
          Ver todas
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {others.map((tool) => {
          const Icon = getToolIcon(tool.id);
          return (
            <Link
              key={tool.id}
              to={tool.path}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {tool.category}
                  </span>
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                  {tool.shortName}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {tool.tagline}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                Abrir ferramenta
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
    </div>
  );
}
