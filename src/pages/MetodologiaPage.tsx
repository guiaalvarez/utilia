import { BookOpen, ExternalLink, History, MessageSquareWarning, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageToc, SectionAnchorButton } from '../components/common/PageToc';
import { SITE_MAINTAINER, SITE_NAME } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

interface ReferenceTable {
  area: string;
  rule: string;
  sources: Array<{ label: string; url: string }>;
  details: string;
}

interface ChangelogEntry {
  date: string;
  title: string;
  items: string[];
}

const REFERENCE_TABLES: ReferenceTable[] = [
  {
    area: 'Reforma Tributária 2027–2033 (CBS, IBS e Simples Híbrido)',
    rule: 'Início em 01/03/2027 • CBS 10,4% + IBS 0,1% (2027–2028) • Trava de 26,5% na soma',
    sources: [
      {
        label: 'Emenda Constitucional nº 132/2023 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm',
      },
      {
        label: 'Cartilhas da Receita Federal — Reforma Tributária',
        url: 'https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/cartilhas',
      },
      {
        label: 'Comunicado Conjunto RFB e CGIBS (dez/2026)',
        url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs',
      },
      {
        label: 'Ato Conjunto RFB/CGIBS nº 15/2026 (DOU)',
        url: 'https://www.in.gov.br/web/dou/-/ato-conjunto-rfb/cgibs-n-15-de-14-de-dezembro-de-2026-750092860',
      },
      {
        label: 'Nota Oficial AGU — ADIs 8.053 e 8.071 (STF)',
        url: 'https://www.gov.br/agu/pt-br/comunicacao/noticias/ministro-toffoli-homologa-acordo-e-adia-inicio-da-reforma-tributaria-1',
      },
      {
        label: 'Lei Complementar nº 214/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
      },
      {
        label: 'Lei Complementar nº 227/2026 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm',
      },
    ],
    details:
      'Janeiro e fevereiro de 2027 mantêm as regras atuais de PIS, COFINS, ICMS e ISS. A cobrança efetiva da CBS (10,4%, com referência de 10,5%) e do IBS (0,1%) começa em 1º de março de 2027. Entre 2029 e 2032, ICMS e ISS caem 10% ao ano enquanto o IBS sobe na mesma proporção, até a extinção dos impostos antigos em 2033. O percentual pleno do IBS em 2033 (16,0% por padrão) é editável, porque o valor definitivo ainda será fixado pelo Senado. O cálculo não inclui Imposto Seletivo (IS) nem MEI.',
  },
  {
    area: 'INSS Progressivo 2026',
    rule: '4 faixas (7,5%, 9%, 12% e 14%) • Mínimo R$ 1.621,00 • Teto R$ 8.475,55',
    sources: [
      {
        label: 'Tabelas de Contribuição Mensal — INSS (gov.br)',
        url: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
      },
    ],
    details:
      'Calculado por faixa salarial conforme a Portaria Interministerial MPS/MF nº 13/2026, respeitando o teto máximo de contribuição de R$ 988,09. Para MEI de serviços, o valor mensal considerado é de R$ 86,05 (5% do salário mínimo + R$ 5,00 de ISS).',
  },
  {
    area: 'IRRF (2025 e 2026)',
    rule: 'Jan–Abr/2025 (isento até R$ 2.259,20) • Mai–Dez/2025 (R$ 2.428,80) • 2026 (isento até R$ 5.000,00)',
    sources: [
      {
        label: 'Lei nº 14.848/2024 — Jan–Abr/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/L14848.htm',
      },
      {
        label: 'Lei nº 15.191/2025 — Mai–Dez/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15191.htm',
      },
      {
        label: 'Lei nº 15.270/2025 — Vigência 2026 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm',
      },
    ],
    details:
      'O imposto de renda usa a tabela correspondente ao período escolhido, aplicando o desconto simplificado ou as deduções legais (o que for mais vantajoso). Em 2026, também considera o redutor para rendimentos até R$ 5.000,00 (inclusive no 13º salário) e, no comparador CLT × PJ, a retenção de 10% sobre lucros distribuídos acima de R$ 50.000,00 por mês a um mesmo sócio pessoa física.',
  },
  {
    area: 'Simples Nacional, Fator R e Lucro Presumido',
    rule: 'Anexos I, III e V • Sublimite R$ 3,6 milhões • Limite geral R$ 4,8 milhões',
    sources: [
      {
        label: 'Lei Complementar nº 123/2006 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
      },
      {
        label: 'Resolução CGSN nº 140/2018 (Portal Simples Nacional/RFB)',
        url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Documentos/Pagina.aspx?id=3',
      },
      {
        label: 'Resolução CGSN nº 199/2026 (DOU)',
        url: 'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-199-de-18-de-dezembro-de-2026-752249777',
      },
      {
        label: 'Lei nº 8.212/1991 — Art. 22, III (CPP Patronal)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm',
      },
    ],
    details:
      'A alíquota efetiva do DAS considera a receita dos últimos 12 meses (RBT12), enquanto o sublimite de R$ 3,6 milhões e o limite geral de R$ 4,8 milhões consideram a receita acumulada no ano (e no ano anterior, quando aplicável). Para empresas em início de atividade, os limites são proporcionais aos meses de funcionamento. No comparador CLT × PJ, o lado CLT soma FGTS de 8% sobre salários, 13º e 1/3 de férias; o lado PJ reserva uma provisão equivalente para férias e 13º.',
  },
  {
    area: 'Rescisão CLT, FGTS, Férias e 13º Salário',
    rule: 'Aviso prévio proporcional (30 a 90 dias) • Multa FGTS de 40% ou 20% • Saque-Rescisão e Saque-Aniversário',
    sources: [
      {
        label: 'CLT — Decreto-Lei nº 5.452/1943',
        url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm',
      },
      {
        label: 'Lei nº 8.036/1990 — FGTS e Saque-Aniversário (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm',
      },
      {
        label: 'Lei nº 12.506/2011 (Aviso Prévio)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm',
      },
      {
        label: 'Lei nº 4.090/1962 (13º Salário)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l4090.htm',
      },
    ],
    details:
      'A rescisão calcula saldo de salário, aviso prévio proporcional (30 dias + 3 dias por ano trabalhado, até 90 dias), férias vencidas/proporcionais com 1/3 e 13º proporcional conforme a modalidade de desligamento. A multa do FGTS (40% na demissão sem justa causa ou 20% no acordo) é separada do saldo disponível na conta — no Saque-Aniversário, apenas a multa é liberada para saque.',
  },
  {
    area: 'Seguro-Desemprego 2026',
    rule: 'Piso R$ 1.621,00 • Teto R$ 2.518,65 • 3, 4 ou 5 parcelas',
    sources: [
      {
        label: 'Solicitar Seguro-Desemprego — Portal gov.br',
        url: 'https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego',
      },
      {
        label: 'Lei nº 7.998/1990 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l7998.htm',
      },
    ],
    details:
      'Usa a tabela oficial vigente a partir de 11/01/2026. O valor da parcela parte da média dos últimos 3 salários, e o número de parcelas (de 3 a 5) depende do tempo trabalhado e de quantas vezes o benefício já foi solicitado.',
  },
  {
    area: 'Juros Compostos, IR Regressivo e Inflação',
    rule: 'Capitalização mensal composta • IR de renda fixa de 22,5% a 15%',
    sources: [
      {
        label: 'Banco Central do Brasil (Taxa Selic)',
        url: 'https://www.bcb.gov.br/estabilidadefinanceira/selic',
      },
      {
        label: 'Tesouro Direto',
        url: 'https://www.tesourodireto.com.br/',
      },
      {
        label: 'Lei nº 11.033/2004 (Tabela Regressiva de IR)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm',
      },
    ],
    details:
      'Converte a taxa anual em taxa mensal equivalente e projeta a evolução mês a mês com aportes regulares. Quando ativados, desconta o IR regressivo sobre os rendimentos no resgate e corrige o valor final pela inflação estimada (IPCA) para mostrar o poder de compra real.',
  },
];

const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    date: '27/12/2026',
    title: 'Lançamento oficial da Utilia',
    items: [
      'Publicação do site com 10 ferramentas gratuitas em Fiscal & Empresas, Trabalhista e Dia a Dia & PDF.',
      '16 guias práticos com exemplos e links para a legislação oficial.',
      'Tabelas e regras de referência de 2026 e projeções da Reforma Tributária (2027–2033).',
    ],
  },
];

export function MetodologiaPage() {
  usePageMeta({
    title: `Como Calculamos — Metodologia e Atualizações | ${SITE_NAME}`,
    description:
      'Entenda como a Utilia calcula INSS 2026, IRRF 2026, Simples Nacional, CLT, Reforma Tributária e juros compostos, com links para as leis oficiais.',
    canonicalPath: '/metodologia',
  });

  return (
    <div className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        <BookOpen className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Metodologia</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Como calculamos: <span className="text-emerald-600">Metodologia e Atualizações</span>
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">
        As calculadoras da {SITE_NAME} são mantidas por{' '}
        <strong className="font-semibold text-slate-800">{SITE_MAINTAINER}</strong> com base na
        legislação brasileira vigente. Abaixo você encontra um resumo direto das regras, tabelas e
        fontes oficiais usadas em cada cálculo.
      </p>

      <div className="mt-6">
        <PageToc
          items={[
            { id: 'tabelas-oficiais', label: 'Tabelas e regras' },
            { id: 'limites', label: 'Caráter estimativo' },
            { id: 'changelog', label: 'Atualizações' },
            { id: 'reportar-divergencia', label: 'Reportar divergência' },
          ]}
        />
      </div>

      {/* Tabelas e regras */}
      <section aria-labelledby="tabelas-oficiais" className="mt-8 space-y-4">
        <h2
          id="tabelas-oficiais"
          className="inline-flex scroll-mt-32 items-center text-xl font-bold text-slate-900"
        >
          <span>Tabelas e regras usadas nos cálculos</span>
          <SectionAnchorButton id="tabelas-oficiais" label="Tabelas e regras usadas nos cálculos" />
        </h2>

        <div className="space-y-3">
          {REFERENCE_TABLES.map((item) => (
            <article
              key={item.area}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h3 className="text-base font-bold text-slate-900">{item.area}</h3>
              <p className="mt-1.5 text-sm font-semibold text-emerald-800">{item.rule}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.details}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5">
                {item.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Limites e privacidade */}
      <section
        aria-labelledby="limites"
        className="mt-8 space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2
            id="limites"
            className="inline-flex scroll-mt-32 items-center text-lg font-bold text-slate-900"
          >
            <span>Aviso sobre estimativas</span>
            <SectionAnchorButton id="limites" label="Aviso sobre estimativas" />
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">
          Os resultados servem como referência para planejamento e conferência. Convenções coletivas,
          adicionais variáveis, pensão alimentícia, coparticipações de benefícios e regras
          municipais de ISS podem gerar diferenças em relação ao holerite, TRCT ou guia oficial. Em
          situações específicas, consulte um contador ou o setor de RH.
        </p>
      </section>

      {/* Registro de Atualizações */}
      <section aria-labelledby="changelog" className="mt-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h2
            id="changelog"
            className="inline-flex scroll-mt-32 items-center text-xl font-bold text-slate-900"
          >
            <span>Registro de Atualizações</span>
            <SectionAnchorButton id="changelog" label="Registro de Atualizações" />
          </h2>
        </div>

        {CHANGELOG_ENTRIES.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            Nenhuma atualização registrada ainda. As próximas novidades e revisões de tabelas serão
            listadas aqui a partir do lançamento.
          </div>
        ) : (
          <div className="space-y-4">
            {CHANGELOG_ENTRIES.map((entry) => (
              <div
                key={entry.date}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-emerald-400 tabular-nums">
                    {entry.date}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{entry.title}</h3>
                </div>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                  {entry.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA Reportar Divergência */}
      <section
        id="reportar-divergencia"
        className="mt-8 scroll-mt-32 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <MessageSquareWarning className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Encontrou alguma diferença no cálculo ou uma tabela desatualizada?</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-emerald-900/90">
              Você pode nos avisar sem enviar nenhum dado pessoal ou documento real — informe apenas
              a ferramenta e os valores aproximados para revisarmos.
            </p>
          </div>
          <Link
            to="/contato?assunto=revisao-calculo"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            Reportar divergência
          </Link>
        </div>
      </section>
    </div>
  );
}
