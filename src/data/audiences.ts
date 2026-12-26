export type AudienceId = 'empresas' | 'trabalhadores' | 'dia-a-dia';

export interface AudienceTaskShortcut {
  label: string;
  to: string;
  hint: string;
}

export interface AudienceHubConfig {
  id: AudienceId;
  path: string;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
  toolIds: string[];
  tasks: AudienceTaskShortcut[];
}

export const AUDIENCE_HUBS: Record<AudienceId, AudienceHubConfig> = {
  empresas: {
    id: 'empresas',
    path: '/para-empresas',
    badge: 'Profissionais & Empresas',
    title: 'Utilia para',
    highlight: 'Contadores, PJs e Empresas',
    subtitle:
      'Simule a transição da Reforma Tributária 2027, audite lotes de XML de NF-e, organize extratos bancários em Excel e emita recibos ou cobranças com QR Pix.',
    seoTitle: 'Utilia para Empresas e Contadores — Reforma Tributária 2027, XML NF-e e Extratos',
    seoDescription:
      'Ferramentas fiscais e financeiras gratuitas para contadores, PJs e MEIs: Simulador Reforma Tributária 2027, Analisador de XML NF-e (.zip), LimpaExtrato e Recibo com QR Pix.',
    toolIds: ['reforma-tributaria', 'xml-nfe-excel', 'limpa-extrato', 'gerador-recibo-pdf', 'clt-vs-pj'],
    tasks: [
      {
        label: 'Quero simular os impactos da Reforma Tributária 2027',
        to: '/ferramentas/reforma-tributaria',
        hint: 'CBS, IBS, CNAE e Simples Híbrido',
      },
      {
        label: 'Quero organizar e auditar lotes de XML de NF-e',
        to: '/ferramentas/xml-nfe-excel',
        hint: 'Aceita .zip, CFOP, NCM e CST',
      },
      {
        label: 'Quero consolidar extratos bancários em Excel',
        to: '/ferramentas/limpa-extrato',
        hint: 'OFX/CSV + regras + duplicados',
      },
      {
        label: 'Quero emitir recibo ou cobrança com QR Pix',
        to: '/ferramentas/gerador-recibo-pdf',
        hint: 'PDF em 1 ou 2 vias A4',
      },
    ],
  },
  trabalhadores: {
    id: 'trabalhadores',
    path: '/para-trabalhadores',
    badge: 'Trabalhadores CLT & PJ',
    title: 'Utilia para',
    highlight: 'Trabalhadores',
    subtitle:
      'Compare propostas CLT × PJ, simule rescisão, férias, 13º salário e salário líquido com tabelas oficiais de 2026 — tudo em um só lugar.',
    seoTitle: 'Utilia para Trabalhadores — Calculadora Trabalhista Completa, CLT vs PJ e Rescisão',
    seoDescription:
      'Simulador trabalhista integrado com tabelas 2026: compare CLT vs PJ, calcule rescisão com Seguro-Desemprego, férias com 1/3 e 13º salário líquido.',
    toolIds: ['clt-vs-pj', 'rescisao-clt', 'ferias-clt', 'decimo-terceiro'],
    tasks: [
      {
        label: 'Quero comparar uma proposta CLT com PJ',
        to: '/ferramentas/clt-vs-pj',
        hint: 'Descubra qual proposta PJ pedir',
      },
      {
        label: 'Quero calcular minha rescisão CLT e FGTS',
        to: '/ferramentas/rescisao-clt',
        hint: 'Inclui Seguro-Desemprego 2026',
      },
      {
        label: 'Quero calcular minhas férias e prazos',
        to: '/ferramentas/ferias-clt',
        hint: '1/3, abono e período concessivo',
      },
      {
        label: 'Quero ver quanto cai na 1ª e 2ª parcela do 13º',
        to: '/ferramentas/decimo-terceiro',
        hint: 'Integral ou proporcional',
      },
    ],
  },
  'dia-a-dia': {
    id: 'dia-a-dia',
    path: '/dia-a-dia',
    badge: 'Finanças Pessoais & Documentos',
    title: 'Utilia para o',
    highlight: 'Dia a Dia',
    subtitle:
      'Planeje investimentos com juros compostos (IR e inflação), manipule PDFs sem enviar arquivos, gere recibos em PDF e organize seus gastos bancários.',
    seoTitle: 'Utilia para o Dia a Dia — Juros Compostos, PDF Privado, Recibos e Extratos',
    seoDescription:
      'Ferramentas práticas e gratuitas para o cotidiano: Simulador de Juros Compostos com IR e IPCA, PDF Privado (juntar, dividir, rotacionar, fotos → PDF), Recibo Pix e LimpaExtrato.',
    toolIds: ['juros-compostos', 'pdf-privado', 'gerador-recibo-pdf', 'limpa-extrato'],
    tasks: [
      {
        label: 'Quero simular juros compostos ou meta de investimento',
        to: '/ferramentas/juros-compostos',
        hint: 'Com IR regressivo, IPCA e meta inversa',
      },
      {
        label: 'Quero juntar, dividir, rotacionar ou criar PDF de fotos',
        to: '/ferramentas/pdf-privado',
        hint: 'Sem marca d’água',
      },
      {
        label: 'Quero gerar um recibo de pagamento ou aluguel',
        to: '/ferramentas/gerador-recibo-pdf',
        hint: 'Com valor por extenso e QR Pix',
      },
      {
        label: 'Quero organizar meus extratos bancários do mês',
        to: '/ferramentas/limpa-extrato',
        hint: 'Gráfico de gastos e assinaturas',
      },
    ],
  },
};

export const AUDIENCE_HUB_LIST: AudienceHubConfig[] = [
  AUDIENCE_HUBS.empresas,
  AUDIENCE_HUBS.trabalhadores,
  AUDIENCE_HUBS['dia-a-dia'],
];
