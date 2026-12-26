import { BookOpen, CheckCircle2, ExternalLink, History, MessageSquareWarning, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageToc, SectionAnchorButton } from '../components/common/PageToc';
import { SITE_MAINTAINER, SITE_NAME } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

interface ReferenceTable {
  area: string;
  rule: string;
  sources: Array<{ label: string; url: string }>;
  lastReview: string;
  details: string;
}

const REFERENCE_TABLES: ReferenceTable[] = [
  {
    area: 'Reforma Tributária 2027–2033 (CBS, IBS e Simples Híbrido)',
    rule: 'Início efetivo em 01/03/2027 (ADIs 8.053/8.071 STF) • CBS ref. 10,5% • Efetiva mar/2027–2028: 10,4% + IBS 0,1% • IBS 2033 editável: 16,0%',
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
        label: 'Comunicado Conjunto RFB e CGIBS (23/12/2026) — Adiamento p/ 01/03/2027',
        url: 'https://cgibs.gov.br/comite-gestor-do-ibs-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria',
      },
      {
        label: 'Ato Conjunto RFB/CGIBS nº 15/2026 — PDF DOU (CGIBS)',
        url: 'https://cgibs.gov.br/upload/arquivos/202612/16081724-ato-conjunto-rfb-cgibs-15-14-12-dou.pdf',
      },
      {
        label: 'Nota Oficial AGU — Homologação do acordo STF (ADIs 8.053/8.071)',
        url: 'https://www.gov.br/agu/pt-br/comunicacao/noticias/ministro-toffoli-homologa-acordo-e-adia-inicio-da-reforma-tributaria-1',
      },
      {
        label: 'Lei Complementar nº 214/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
      },
      {
        label: 'Lei Complementar nº 227/2026 — CGIBS (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm',
      },
    ],
    lastReview: '24/12/2026',
    details:
      'Regra vigente (base constitucional e teste 2026): EC nº 132/2023 e LC nº 214/2025 instituem CBS, IBS e IS (alíquotas de teste 2026 dispensadas — Art. 346). Regra transitória (2027–2032): conforme o Comunicado Conjunto RFB/CGIBS (23/12/2026), em cumprimento ao acordo judicial homologado no STF em 21/12/2026 (ADIs 8.053 e 8.071, divulgado pela AGU) e regulamentado pelo Ato Conjunto RFB/CGIBS nº 15/2026, janeiro e fevereiro/2027 mantêm PIS/COFINS, ICMS e ISS sem recolhimento de CBS/IBS; a cobrança efetiva inicia em 01/03/2027 com CBS de 10,4% (referência 10,5% − 0,1 p.p.) + IBS inicial de 0,1%. Entre 2029 e 2032, ICMS/ISS caem 10% ao ano sobre a carga estadual/municipal até 60%/40%. Projeção dependente de regulamentação (2033): os 60% finais migram ao IBS em 2033 (Art. 128 do ADCT), mas as alíquotas definitivas do IBS e os anexos finais do Simples dependem de resoluções futuras do Senado Federal, leis estaduais/municipais e regulamentação complementar do CGSN. O simulador pondera o ano de 2027 (2 meses legados + 10 meses CBS/IBS), exibe referência de base líquida "por fora" (Art. 12 §2º LC 214/2025), usa a repartição oficial da LC 123/2006 (incluindo 6ª faixa fora do sublimite) e não inclui Imposto Seletivo (IS).',
  },
  {
    area: 'INSS Progressivo 2026',
    rule: '4 faixas progressivas (7,5%, 9%, 12%, 14%) • Mínimo R$ 1.621,00 • Teto R$ 8.475,55',
    sources: [
      {
        label: 'Tabelas de Contribuição Mensal — INSS (gov.br)',
        url: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
      },
    ],
    lastReview: '23/12/2026',
    details:
      'Baseado na Portaria Interministerial MPS/MF nº 13, de 09/01/2026 (faixa marginal — EC 103/2019), com teto máximo de contribuição de R$ 988,09. DAS MEI Serviços atualizado para R$ 86,05 (5% do mínimo + R$ 5,00 ISS).',
  },
  {
    area: 'IRRF por Competência (Jan–Abr/2025, Mai–Dez/2025 e 2026)',
    rule: 'Jan–Abr/25 (isento R$ 2.259,20) • Mai–Dez/25 (isento R$ 2.428,80) • 2026 (isento até R$ 5.000 e dividendos > R$ 50 mil)',
    sources: [
      {
        label: 'Lei nº 14.848/2024 — Tabela Jan–Abr/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/L14848.htm',
      },
      {
        label: 'Lei nº 15.191/2025 (MP nº 1.294/2025) — Tabela Mai–Dez/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15191.htm',
      },
      {
        label: 'Lei nº 15.270, de 26/11/2025 — Vigência 2026 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm',
      },
    ],
    lastReview: '24/12/2026',
    details:
      'O motor tributário seleciona automaticamente a tabela exata da competência: Jan–Abr/2025 (desconto simplificado R$ 564,80), Mai–Dez/2025 (desconto simplificado R$ 607,20) ou Jan–Dez/2026 (redutor adicional do Art. 3º-A da Lei nº 9.250/1995, inclusive no 13º). Competências fora das vigências oficiais cadastradas são sinalizadas expressamente como estimativa/indisponibilidade. Em 2026, o comparador CLT × PJ aplica IRRF de 10% sobre lucros/dividendos efetivamente distribuídos pela mesma PJ a um único sócio PF residente quando excederem R$ 50.000,00/mês (Art. 6º-A), com percentual de distribuição configurável.',
  },
  {
    area: 'Simples Nacional, Fator R, Provisão PJ e Lucro Presumido',
    rule: 'Anexos I/III/V (2026, 2027, 2028 e projeção 2033) • RBT12 × RBA × RBAA • Proporcionalização de início de atividade',
    sources: [
      {
        label: 'Lei Complementar nº 123/2006 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
      },
      {
        label: 'Resolução CGSN nº 140/2018 (alterada pelas Res. CGSN 190, 196 e 199/2026 — Portal Simples Nacional/RFB)',
        url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Documentos/Pagina.aspx?id=3',
      },
      {
        label: 'Lei Complementar nº 214/2025 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
      },
      {
        label: 'Lei Complementar nº 227/2026 (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm',
      },
      {
        label: 'Lei nº 8.212/1991 — Art. 22, III (CPP Patronal)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm',
      },
    ],
    lastReview: '24/12/2026',
    details:
      'Distingue expressamente RBT12 (faixa/alíquota do DAS — Art. 18, §1º da LC nº 123/2006, com janela de 12 meses imediatamente anteriores em 2026 e defasagem de 1 mês a partir de 2027, além de proporcionalização nos primeiros 12 meses pelo Art. 18, §2º e Art. 21 da Res. CGSN nº 140/2018), RBA (acumulado no ano-calendário corrente — Arts. 3º e 20) e RBAA (acumulado no ano-calendário anterior, avaliando separadamente sublimite de R$ 3,6M e limite geral de R$ 4,8M, dentro e acima da tolerância de 20%, com exclusão desde 1º/jan quando o limite geral foi superado no ano anterior). Respeita os efeitos temporais por mês do Período de Apuração (PA), jamais aplicando efeitos de excesso > 20% no próprio mês em que ocorreu o excesso para empresas já ativas, e aplica limites proporcionais (R$ 300 mil e R$ 400 mil × meses) com efeitos retroativos acima de 20% para empresas em início de atividade (Art. 3º, §§ 2º e 10–12; Art. 20, §1º-B; Arts. 12 e 81 Res. CGSN nº 140/2018). Utiliza tabelas próprias por vigência: 2026 (LC nº 123/2006 com faixas 3–5 do Anexo V conferidas no Planalto), 2027 e 2028 (LC nº 214/2025, LC nº 227/2026 e Resoluções CGSN nº 196 e nº 199/2026, com CBS + IBS inicial no DAS e ajuste de -0,10 p.p. na 6ª faixa) e 2033 sinalizada expressamente como dependente de regulamentação futura (INDETERMINADO). No comparador CLT × PJ, o FGTS CLT inclui 8% sobre 12 salários, 13º e 1/3 de férias gozadas (Art. 15 Lei nº 8.036/1990), e a reserva PJ usa a razão exata (1 + 1/3)/12 = 1/9 ≈ 11,1111%.',
  },
  {
    area: 'Verbas Trabalhistas (Rescisão, FGTS, Saque-Aniversário, Férias e 13º)',
    rule: 'Aviso proporcional (30–90d), separação Saldo × Base Fins Rescisórios × Multa (40%/20%) e Saque-Aniversário',
    sources: [
      {
        label: 'CLT — Decreto-Lei nº 5.452/1943',
        url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm',
      },
      {
        label: 'Lei nº 8.036/1990 — FGTS e Art. 20-A Saque-Aniversário (Planalto)',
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
    lastReview: '24/12/2026',
    details:
      'Validação rigorosa de datas sem fallbacks silenciosos (rejeitando datas inexistentes no calendário e datas invertidas). Separação explícita entre saldo disponível do FGTS, base histórica para fins rescisórios (não substituída silenciosamente pelo saldo atual após saques), multa rescisória e valor liberado para saque nas modalidades Saque-Rescisão e Saque-Aniversário (onde o saldo principal permanece retido, liberando-se apenas a multa, ressalvadas exceções legais).',
  },
  {
    area: 'Seguro-Desemprego 2026 (MTE / CODEFAT)',
    rule: 'Piso R$ 1.621,00 • Faixa 1 até R$ 2.222,17 (80%) • Faixa 2 até R$ 3.703,99 • Teto R$ 2.518,65',
    sources: [
      {
        label: 'Solicitar Seguro-Desemprego — Portal gov.br (MTE)',
        url: 'https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego',
      },
      {
        label: 'Lei nº 7.998/1990 (Seguro-Desemprego — Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l7998.htm',
      },
    ],
    lastReview: '24/12/2026',
    details:
      'Tabela oficial vigente a partir de 11/01/2026 (reajuste INPC de 3,90%). Calcula a parcela com base na média dos últimos 3 salários e define a quantidade de parcelas (3, 4 ou 5) conforme o número da solicitação (1ª: mín. 12m; 2ª: mín. 9m; 3ª+: mín. 6m).',
  },
  {
    area: 'Juros Compostos, IR Regressivo e Inflação (Ganho Real)',
    rule: 'Taxa equivalente: i_mensal = (1 + i_anual)^(1/12) − 1 • IR renda fixa 22,5% a 15% (Lei nº 11.033/2004)',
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
    lastReview: '24/12/2026',
    details:
      'Projeção mensal composta com aportes regulares e modo Meta Inversa (cálculo do aporte necessário para atingir um objetivo). Permite descontar a tabela regressiva de IR da renda fixa no resgate (modelo CDB/Tesouro sem come-cotas) e deflacionar pelo IPCA estimado para exibir o poder de compra real.',
  },
];

const CHANGELOG_ENTRIES = [
  {
    date: '24/12/2026',
    title: 'Tabelas tributárias por vigência (2025/2026), motor monetário em centavos, Web Workers e testes em 3 níveis',
    items: [
      'Tabelas de INSS, IRRF, MEI e Seguro-Desemprego migradas para arquitetura versionada por competência (2025 e 2026), permitindo cálculo histórico automático na Rescisão CLT conforme a data de desligamento.',
      'Motor de precisão monetária em centavos inteiros: o INSS progressivo agora soma as faixas em escala inteira exata com truncamento final de 2 casas (padrão eSocial/RFB), atingindo exatamente os tetos oficiais de R$ 988,09 (2026) e R$ 951,63 (2025).',
      'Processamento em lote de ZIP/XML NF-e e extratos OFX/CSV movido para processamento local em segundo plano no navegador (Web Workers), com limites consistentes de quantidade, tamanho, tempo máximo e isolamento de arquivos corrompidos.',
      'Lotes .zip no XML NF-e, filtros CFOP/NCM/CST, 6 abas no Excel, catálogo unificado de ferramentas, regras locais no LimpaExtrato, QR Pix no Recibo, IR/IPCA nos Juros Compostos e suíte automatizada em 3 níveis (unitário, fronteiras, integração Excel e regressão).',
      'Gerador de Recibo em PDF ganhou modo Cobrança com QR Code Pix (BR Code oficial do Banco Central), além de salvamento local opcional do emitente e numeração sequencial.',
      'Juros Compostos atualizado com tabela regressiva de IR da renda fixa, desconto de inflação (ganho real) e modo Meta Inversa; CLT vs PJ ganhou gráfico do ponto de equilíbrio.',
      'Rescisão CLT passou a estimar Seguro-Desemprego pela tabela oficial 2026 (MTE/CODEFAT); Férias e 13º ganharam calendários visuais de prazos legais; Home ganhou barra discreta de Favoritos e Recentes salvos no navegador.',
    ],
  },
  {
    date: '23/12/2026',
    title: 'Reforma Tributária 2027 (CBS/IBS), metodologia pública e acessibilidade WCAG',
    items: [
      'Lançamento do Simulador da Reforma Tributária 2027 (transição 2026–2033, Simples Nacional Híbrido B2B e alerta de Split Payment).',
      'Upgrade no Conversor de XML NF-e para Excel com extração automática das novas tags de CBS e IBS (NT 2025.002).',
      'Botão "Copiar resumo" (WhatsApp), blocos de ferramentas relacionadas, guias editoriais e FAQ com dados estruturados em todas as 10 ferramentas.',
      'Publicação desta página de Metodologia e Registro de Atualizações com links oficiais clicáveis, validação inline, máscara monetária em tempo real e acessibilidade completa (label/id + focus-visible).',
    ],
  },
  {
    date: '22/12/2026',
    title: 'Tabelas oficiais 2026 e novas calculadoras trabalhistas e financeiras',
    items: [
      'Atualização do motor de INSS para a Portaria Interministerial MPS/MF nº 13/2026 (mínimo R$ 1.621,00 e teto R$ 8.475,55) e IRRF 2026 (Lei nº 15.270/2025).',
      'Lançamento das calculadoras de Férias CLT 2026, 13º Salário 2026 e Simulador de Juros Compostos.',
      'Suporte a extratos .ofc (Banco do Brasil e Caixa) no LimpaExtrato e guias editoriais completos em todas as ferramentas.',
    ],
  },
  {
    date: '21/12/2026',
    title: 'Lançamento da Utilia com 6 ferramentas 100% client-side',
    items: [
      'Disponibilização do LimpaExtrato (OFX/CSV → Excel), Conversor de XML NF-e para Excel, Comparador CLT vs PJ, Rescisão CLT, PDF Privado e Gerador de Recibo em PDF.',
      'Suíte automatizada de testes unitários cobrindo cálculos tributários, parsers OFX/CSV/XML e geração de PDFs.',
    ],
  },
];

export function MetodologiaPage() {
  usePageMeta({
    title: `Como Calculamos — Metodologia e Registro de Atualizações | ${SITE_NAME}`,
    description:
      'Veja exatamente como a Utilia calcula INSS 2026, IRRF 2026, Simples Nacional, CLT e juros compostos, com links para as leis oficiais e histórico de atualizações.',
    canonicalPath: '/metodologia',
  });

  return (
    <div className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        <BookOpen className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Transparência técnica</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Como calculamos: <span className="text-emerald-600">Metodologia e Atualizações</span>
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">
        As calculadoras da {SITE_NAME} são mantidas por{' '}
        <strong className="font-semibold text-slate-800">{SITE_MAINTAINER}</strong> com base na
        legislação brasileira vigente. Abaixo estão todas as tabelas, fórmulas resumidas, links
        oficiais e o histórico de revisões do site.
      </p>

      <div className="mt-6">
        <PageToc
          items={[
            { id: 'tabelas-oficiais', label: 'Tabelas vigentes (2026)' },
            { id: 'como-auditamos', label: 'Precisão e privacidade' },
            { id: 'changelog', label: 'Registro de atualizações' },
            { id: 'reportar-divergencia', label: 'Reportar divergência' },
          ]}
        />
      </div>

      {/* Tabelas oficiais */}
      <section aria-labelledby="tabelas-oficiais" className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="tabelas-oficiais"
            className="inline-flex scroll-mt-32 items-center text-xl font-bold text-slate-900"
          >
            <span>Tabelas e regras vigentes (2026)</span>
            <SectionAnchorButton id="tabelas-oficiais" label="Tabelas e regras vigentes (2026)" />
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Revisado em Dezembro/2026
          </span>
        </div>

        <div className="space-y-3">
          {REFERENCE_TABLES.map((item) => (
            <article
              key={item.area}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">{item.area}</h3>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  Revisão: {item.lastReview}
                </span>
              </div>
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

      {/* Processamento local e limites */}
      <section
        aria-labelledby="como-auditamos"
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2
            id="como-auditamos"
            className="inline-flex scroll-mt-32 items-center text-lg font-bold text-slate-900"
          >
            <span>Como mantemos a precisão e a privacidade</span>
            <SectionAnchorButton id="como-auditamos" label="Como mantemos a precisão e a privacidade" />
          </h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Testes automatizados:</strong> todas as alterações nas fórmulas de INSS, IRRF,
            Simples Nacional, rescisão, férias, 13º, juros compostos e parsers OFX/CSV/XML passam
            por uma suíte de testes automatizados antes de cada publicação.
          </li>
          <li>
            <strong>Processamento 100% local:</strong> nenhum arquivo ou valor inserido nas
            ferramentas é enviado para servidores externos — todos os parsers e geradores de
            planilha Excel (.xlsx nativo) e PDF rodam integralmente no seu navegador, sob política de
            segurança (CSP) restritiva.
          </li>
          <li>
            <strong>Caráter estimativo:</strong> convenções coletivas sindicais, pensão alimentícia,
            coparticipações, adicionais variáveis e ISS municipal podem gerar diferenças em relação ao
            holerite ou TRCT oficial. Em caso de dúvida jurídica ou contábil, consulte um contador ou
            o RH.
          </li>
        </ul>
      </section>

      {/* Registro de Atualizações */}
      <section aria-labelledby="changelog" className="mt-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h2
            id="changelog"
            className="inline-flex scroll-mt-32 items-center text-xl font-bold text-slate-900"
          >
            <span>Registro de Atualizações (Changelog)</span>
            <SectionAnchorButton id="changelog" label="Registro de Atualizações (Changelog)" />
          </h2>
        </div>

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
