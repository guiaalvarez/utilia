import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBRL } from '../../utils/extrato/cleaner';
import {
  CurrentTaxRegime,
  SectorReduction,
} from '../../utils/tributario/reformaTributaria';

interface ChecklistStep {
  id: string;
  title: string;
  detail: string;
  actionLink?: { label: string; to: string };
}

interface ReformaChecklistProps {
  mode: 'transicao' | 'simples-hibrido';
  currentRegime: CurrentTaxRegime;
  sectorReduction: SectorReduction;
  clientType: 'b2b' | 'b2c';
  splitPayment2027: number;
  hasCreditSurplus: boolean;
  recommendedHibrido: boolean;
}

export function ReformaChecklist({
  mode,
  currentRegime,
  sectorReduction,
  clientType,
  splitPayment2027,
  hasCreditSurplus,
  recommendedHibrido,
}: ReformaChecklistProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const steps: ChecklistStep[] =
    mode === 'simples-hibrido'
      ? [
          {
            id: 'mapear-carteira',
            title:
              clientType === 'b2b'
                ? 'Levante o percentual exato da carteira B2B que exige crédito'
                : 'Confirme se há clientes PJ relevantes antes de cogitar o Híbrido',
            detail:
              clientType === 'b2b'
                ? 'Clientes no Lucro Real e Lucro Presumido passarão a comparar fornecedores pelo custo líquido após crédito de CBS/IBS.'
                : 'Se quase toda sua receita vem de pessoas físicas (B2C), permanecer no DAS tradicional costuma evitar aumento de carga e burocracia.',
          },
          {
            id: 'prazo-opcao',
            title: 'Alinhe com seu contador a janela semestral de opção pelo Simples Híbrido',
            detail: recommendedHibrido
              ? 'Pela LC 214/2025, a opção por recolher CBS/IBS por fora ocorre em janelas semestrais (setembro para janeiro; março para julho) — não deixe para a última semana.'
              : 'Mesmo mantendo o Simples Por Dentro agora, monitore a exigência dos clientes B2B a cada semestre.',
          },
          {
            id: 'revisar-precificacao',
            title: 'Revise contratos e propostas B2B com cláusula de repasse de IVA por fora',
            detail:
              'Defina previamente se o preço contratado é líquido de CBS/IBS (repassado por fora) ou bruto, evitando corrosão silenciosa de margem.',
          },
          {
            id: 'erp-xml',
            title: 'Valide a emissão de notas com as novas tags de CBS/IBS',
            detail:
              'Confirme se seu emissor/ERP já preenche os grupos <IBSCBS> nos XMLs fiscais.',
            actionLink: {
              label: 'Conferir XMLs no Conversor NF-e',
              to: '/ferramentas/xml-nfe-excel',
            },
          },
        ]
      : [
          {
            id: 'mapear-creditos',
            title: 'Mapeie todas as despesas com fornecedores que geram crédito integral',
            detail: currentRegime.startsWith('presumido')
              ? 'No Lucro Presumido você não aproveitava créditos de PIS/COFINS; com a CBS não cumulativa em 2027, insumos, softwares, aluguel PJ e energia passam a abater imposto.'
              : 'Revise seu plano de contas do Lucro Real para garantir que todas as aquisições vinculadas à atividade tenham documento fiscal idôneo.',
          },
          {
            id: 'split-payment-caixa',
            title: `Dimensione o capital de giro para o Split Payment (~${formatBRL(splitPayment2027)}/mês em 2027)`,
            detail:
              'Com a retenção automática de CBS/IBS no recebimento (Pix, cartão e boleto), o dinheiro do tributo deixa de transitar no seu caixa até o vencimento da guia.',
          },
          {
            id: 'enquadramento-setor',
            title:
              sectorReduction === 'padrao'
                ? 'Audite NCMs/NBS com o contador para verificar eventuais reduções setoriais'
                : 'Confirme formalmente o código NBS/NCM que garante sua redução setorial',
            detail:
              sectorReduction === 'padrao'
                ? 'Mesmo empresas na regra geral podem ter itens ou serviços específicos elegíveis a redução de 30%, 60% ou alíquota zero.'
                : 'Benefícios de 30%, 60% e Cesta Básica dependem da classificação fiscal correta (NCM/NBS) na nota emitida.',
          },
          ...(hasCreditSurplus
            ? [
                {
                  id: 'saldo-credor',
                  title: 'Estruture o processo de pedido de ressarcimento de saldo credor',
                  detail:
                    'Seu cenário gera crédito excedente mensal; acompanhe com a contabilidade o cronograma de ressarcimento da LC 214/2025 para não imobilizar caixa.',
                },
              ]
            : []),
          {
            id: 'precificacao-2027-2033',
            title: 'Revise precificação de contratos longos (virada 2027 e degrau 2032 → 2033)',
            detail:
              'Contratos plurianuais assinados em 2026/2027 devem prever reequilíbrio tributário para a entrada da CBS e a transição de ICMS/ISS para o IBS.',
            actionLink: {
              label: 'Conferir XMLs NF-e com CBS/IBS',
              to: '/ferramentas/xml-nfe-excel',
            },
          },
        ];

  const completedCount = steps.filter((s) => checkedIds[s.id]).length;

  const toggle = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-labelledby="reforma-checklist-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="reforma-checklist-heading" className="text-base font-bold text-slate-900">
              Próximos passos para o seu perfil
            </h3>
            <p className="text-xs text-slate-600">
              Checklist prático de preparação para 2027 baseado no cenário simulado acima
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
          {completedCount}/{steps.length} concluídos
        </span>
      </div>

      <ul className="mt-4 space-y-3">
        {steps.map((step) => {
          const done = Boolean(checkedIds[step.id]);
          return (
            <li
              key={step.id}
              className={`rounded-xl border p-3.5 transition-colors ${
                done
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
              }`}
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggle(step.id)}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="flex-1">
                  <span
                    className={`flex items-center gap-1.5 text-sm font-semibold ${
                      done ? 'text-emerald-900 line-through' : 'text-slate-900'
                    }`}
                  >
                    {done && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    )}
                    {step.title}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.detail}</p>
                  {step.actionLink && (
                    <Link
                      to={step.actionLink.to}
                      className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                    >
                      {step.actionLink.label} →
                    </Link>
                  )}
                </div>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
