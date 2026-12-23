import { BookOpen, MessageSquareWarning } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CalculationFeedbackBarProps {
  toolName: string;
}

export function CalculationFeedbackBar({ toolName }: CalculationFeedbackBarProps) {
  const reportUrl = `/contato?assunto=revisao-calculo&ferramenta=${encodeURIComponent(toolName)}`;

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
      <Link
        to="/metodologia"
        className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700 hover:underline"
      >
        <BookOpen className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
        <span>Ver metodologia completa e registro de atualizações</span>
      </Link>

      <Link
        to={reportUrl}
        className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
      >
        <MessageSquareWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>O resultado não bateu? Reportar (sem dados pessoais)</span>
      </Link>
    </div>
  );
}
