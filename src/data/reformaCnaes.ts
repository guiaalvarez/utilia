import { CurrentTaxRegime, SectorReduction } from '../utils/tributario/reformaTributaria';

export interface CnaeProfile {
  code: string;
  label: string;
  regime: CurrentTaxRegime;
  sectorReduction: SectorReduction;
  subnationalRate: number;
  purchaseRatio: number; // fração típica de compras com crédito sobre faturamento
  note: string;
}

export const REFORMA_CNAE_PROFILES: CnaeProfile[] = [
  {
    code: '6201-5',
    label: 'Desenvolvimento de Software e TI',
    regime: 'presumido-servicos',
    sectorReduction: 'padrao',
    subnationalRate: 5,
    purchaseRatio: 0.18,
    note: 'Alíquota padrão (sem redução setorial); atenção à baixa proporção de compras com crédito.',
  },
  {
    code: '7020-4',
    label: 'Consultoria em Gestão Empresarial',
    regime: 'presumido-servicos',
    sectorReduction: 'padrao',
    subnationalRate: 5,
    purchaseRatio: 0.15,
    note: 'Serviços empresariais B2B com alíquota padrão; clientes PJ aproveitam crédito integral.',
  },
  {
    code: '8630-5',
    label: 'Clínica Médica e Serviços de Saúde',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-60',
    subnationalRate: 5,
    purchaseRatio: 0.25,
    note: 'Benefício de 60% de redução na alíquota de CBS e IBS (LC nº 214/2025).',
  },
  {
    code: '8630-5/04',
    label: 'Odontologia e Consultório Dentário',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-60',
    subnationalRate: 5,
    purchaseRatio: 0.28,
    note: 'Serviços de saúde com redução de 60% de CBS/IBS e créditos sobre insumos clínicos.',
  },
  {
    code: '8599-6',
    label: 'Educação, Cursos e Treinamentos',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-60',
    subnationalRate: 5,
    purchaseRatio: 0.2,
    note: 'Serviços educacionais enquadrados na redução de 60% (conferir lista oficial de cursos).',
  },
  {
    code: '6920-6',
    label: 'Escritório de Contabilidade e Auditoria',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-30',
    subnationalRate: 5,
    purchaseRatio: 0.15,
    note: 'Profissão regulamentada com redução de 30% na alíquota de referência.',
  },
  {
    code: '6911-7',
    label: 'Serviços Advocatícios',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-30',
    subnationalRate: 5,
    purchaseRatio: 0.12,
    note: 'Profissão intelectual regulamentada com redução de 30% na LC nº 214/2025.',
  },
  {
    code: '7112-0',
    label: 'Engenharia e Arquitetura',
    regime: 'presumido-servicos',
    sectorReduction: 'reducao-30',
    subnationalRate: 5,
    purchaseRatio: 0.22,
    note: 'Profissão regulamentada com redução de 30% de CBS/IBS.',
  },
  {
    code: '4711-3',
    label: 'Comércio Varejista Geral',
    regime: 'lucro-real-comercio',
    sectorReduction: 'padrao',
    subnationalRate: 18,
    purchaseRatio: 0.65,
    note: 'Alta participação de compras com crédito; não cumulatividade plena tende a aliviar carga.',
  },
  {
    code: '4711-3/01',
    label: 'Supermercado / Alimentos Cesta Básica',
    regime: 'lucro-real-comercio',
    sectorReduction: 'aliquota-zero',
    subnationalRate: 12,
    purchaseRatio: 0.72,
    note: 'Itens da Cesta Básica Nacional têm alíquota zero com manutenção de créditos (saldo credor).',
  },
  {
    code: '5611-2',
    label: 'Restaurantes, Bares e Alimentação',
    regime: 'presumido-comercio',
    sectorReduction: 'reducao-60',
    subnationalRate: 12,
    purchaseRatio: 0.45,
    note: 'Regime específico de bares e restaurantes na LC 214/2025 (simulação aproximada via redução).',
  },
  {
    code: '4930-2',
    label: 'Transporte Rodoviário de Cargas',
    regime: 'lucro-real-servicos',
    sectorReduction: 'padrao',
    subnationalRate: 12,
    purchaseRatio: 0.55,
    note: 'Créditos amplos sobre combustíveis, manutenção, pedágios e frota.',
  },
  {
    code: '2511-0',
    label: 'Indústria e Fabricação',
    regime: 'lucro-real-comercio',
    sectorReduction: 'padrao',
    subnationalRate: 18,
    purchaseRatio: 0.62,
    note: 'Crédito financeiro amplo (inclui energia, bens de capital e serviços administrativos).',
  },
  {
    code: '7311-4',
    label: 'Agência de Marketing e Publicidade',
    regime: 'presumido-servicos',
    sectorReduction: 'padrao',
    subnationalRate: 5,
    purchaseRatio: 0.2,
    note: 'Alíquota padrão; clientes empresas aproveitam crédito integral sobre honorários.',
  },
];
