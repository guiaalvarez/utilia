export interface GuideBullet {
  label?: string;
  text: string;
}

export interface GuideTable {
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  bullets?: GuideBullet[];
  table?: GuideTable;
}

export interface ToolGuideData {
  title: string;
  intro: string;
  sections: GuideSection[];
}

export const TOOL_GUIDES: Record<string, ToolGuideData> = {
  'limpa-extrato': {
    title: 'Como baixar e converter extratos OFX, OFC e CSV para Excel',
    intro:
      'Entenda onde encontrar o arquivo de extrato nos principais bancos do Brasil, qual a diferença entre os formatos OFX, OFC e CSV e como gerar uma planilha limpa pronta para o Excel em português.',
    sections: [
      {
        heading: 'Onde baixar o extrato OFX, OFC ou CSV nos bancos brasileiros',
        paragraphs: [
          'A maioria dos bancos libera a exportação em OFX ou OFC principalmente pelo Internet Banking no computador (em alguns bancos o aplicativo mobile oferece apenas PDF). Veja o caminho mais comum em cada instituição:',
        ],
        bullets: [
          {
            label: 'Itaú (PF e Empresas)',
            text: 'Acesse Conta Corrente → Extrato → selecione o período → Salvar em outros formatos → OFX (Money 2000 ou superior).',
          },
          {
            label: 'Banco do Brasil',
            text: 'No Internet Banking, vá em Extrato → Conta Corrente → ícone de disquete/salvar → escolha Money 2000+ (.OFX) ou Money 98/99 (.OFC).',
          },
          {
            label: 'Bradesco e Santander',
            text: 'No menu Extrato, filtre o mês desejado e clique em Exportar → formato OFX ou CSV.',
          },
          {
            label: 'Caixa Econômica Federal',
            text: 'Em Minha Conta → Extrato por período → clique em Gerar arquivo para gerenciadores financeiros (.OFX ou .OFC).',
          },
          {
            label: 'Nubank, Inter e C6 Bank',
            text: 'Na fatura do cartão ou extrato da conta (app ou site), utilize a opção Exportar CSV ou OFX — o LimpaExtrato reconhece automaticamente o cabeçalho de cada banco.',
          },
        ],
      },
      {
        heading: 'Diferença entre OFX/OFC e CSV',
        paragraphs: [
          'O formato OFX (Open Financial Exchange) e seu antecessor OFC são padrões bancários criados para conciliação financeira e contábil. Eles trazem identificadores únicos por lançamento (FITID), permitindo que o LimpaExtrato remova automaticamente transações duplicadas quando você sobe extratos de períodos sobrepostos.',
          'Já o CSV é uma tabela de texto simples, muito comum em faturas de cartão de crédito. O problema habitual ao abrir um CSV direto no Excel brasileiro é a quebra de acentos (ISO-8859-1 vs UTF-8) e a confusão entre vírgula e ponto e vírgula. Aqui a detecção de codificação e separador é automática.',
        ],
      },
      {
        heading: 'O que a planilha Excel (.xlsx) exportada inclui',
        bullets: [
          {
            label: 'Aba Lançamentos',
            text: 'Data padronizada (DD/MM/AAAA), descrição limpa (sem códigos repetitivos de terminal), valor numérico formatado em Reais (R$), tipo (Entrada/Saída) e categoria editável.',
          },
          {
            label: 'Aba Resumo por Categoria',
            text: 'Totais consolidados de receitas e despesas agrupados por categoria para facilitar o controle mensal ou o envio ao contador.',
          },
          {
            label: 'Processamento local',
            text: 'A leitura do arquivo ocorre no seu navegador, sem enviar extratos bancários a servidores externos.',
          },
        ],
      },
    ],
  },

  'xml-nfe-excel': {
    title: 'Guia completo: extração de XML de NF-e e NFC-e para Excel',
    intro:
      'Organize notas fiscais eletrônicas em lote para fechamento contábil, conferência de estoque e apuração de impostos — inclusive com CBS/IBS (NT 2025.002) e auditoria de notas canceladas.',
    sections: [
      {
        heading: 'NF-e (Modelo 55) vs NFC-e (Modelo 65): o que o conversor extrai',
        paragraphs: [
          'Os arquivos XML autorizados pela SEFAZ (versões 3.10 e 4.00) seguem um padrão estruturado que contém tanto o cabeçalho financeiro da nota quanto cada produto comercializado. A ferramenta lê ambos os modelos em lote e ignora automaticamente XMLs duplicados usando a chave de acesso de 44 dígitos.',
        ],
        table: {
          headers: ['Aba no Excel', 'Principais colunas extraídas', 'Uso prático'],
          rows: [
            [
              '1. Notas Fiscais',
              'Data, Número, Série, Status SEFAZ, Emitente, CNPJ, Destinatário, ICMS, IPI, PIS, COFINS, CBS, IBS, Valor Total e Chave 44 dígitos',
              'Conciliação de faturamento, conferência de compras e apuração mensal',
            ],
            [
              '2. Itens das Notas',
              'Nº NF, Código, Descrição, NCM, CFOP, CST/CSOSN, Unidade, Quantidade, Unitário, Desconto, CBS e IBS',
              'Entrada de estoque, auditoria de NCM/CFOP e formação de preço',
            ],
            [
              '3. Por Fornecedor e 4. Por CFOP',
              'Totais agrupados por CNPJ emitente e por código CFOP (bruto, desconto, líquido, CBS e IBS)',
              'Escrituração fiscal e análise de compras por fornecedor',
            ],
            [
              '5. Resumo Mensal e 6. Auditoria Fiscal',
              'Evolução mês a mês, notas canceladas/denegadas, duplicidades, divergências de vProd e NCM/CFOP ausentes',
              'Evitar escriturar nota cancelada e validar integridade do lote',
            ],
          ],
        },
      },
      {
        heading: 'Dicas para fechamento contábil e conferência fiscal',
        bullets: [
          {
            label: 'Valide NCM e CFOP na aba de itens',
            text: 'Filtre rapidamente produtos com NCM divergente ou CFOP de substituição tributária (ex.: 5405 / 6403) direto no autofiltro do Excel.',
          },
          {
            label: 'Chave de acesso sem perda de dígitos',
            text: 'No CSV exportado, a chave de 44 dígitos é formatada como texto para impedir que o Excel a transforme em notação científica (ex.: 3,52E+43).',
          },
          {
            label: 'Arquivos fiscais locais (LGPD)',
            text: 'XMLs contêm CNPJs, valores comerciais, fornecedores e clientes; o processamento permanece no seu dispositivo.',
          },
        ],
      },
    ],
  },

  'clt-vs-pj': {
    title: 'Como comparar CLT vs PJ e entender o INSS e IRRF 2026',
    intro:
      'Comparar apenas o valor bruto mensal entre CLT e PJ costuma levar a decisões equivocadas. Entenda as tabelas vigentes de 2026, o impacto do Fator R no Simples Nacional e como usar o ponto de equilíbrio na negociação.',
    sections: [
      {
        heading: 'Tabela progressiva de INSS 2026 (empregado CLT)',
        paragraphs: [
          'O desconto do INSS no Brasil é progressivo por faixa: cada alíquota incide apenas sobre a parcela do salário dentro daquele intervalo, até atingir o teto previdenciário.',
        ],
        table: {
          headers: ['Faixa salarial (R$)', 'Alíquota da faixa'],
          rows: [
            ['Até R$ 1.621,00', '7,5%'],
            ['De R$ 1.621,01 até R$ 2.902,84', '9,0%'],
            ['De R$ 2.902,85 até R$ 4.354,27', '12,0%'],
            ['De R$ 4.354,28 até R$ 8.475,55 (teto)', '14,0%'],
          ],
        },
      },
      {
        heading: 'Regra do IRRF 2026 (isenção até R$ 5.000)',
        paragraphs: [
          'Com a regra de redução adicional do IRRF em 2026, trabalhadores com renda mensal tributável de até R$ 5.000,00 ficam totalmente isentos de imposto retido na fonte. Entre R$ 5.000,01 e R$ 7.350,00 aplica-se um redutor linear gradual; acima de R$ 7.350,00 vale a tabela progressiva tradicional (com escolha automática entre deduções legais ou desconto simplificado mensal).',
        ],
      },
      {
        heading: 'Simples Nacional (Anexo III, Anexo V e Fator R) vs MEI',
        bullets: [
          {
            label: 'MEI (Microempreendedor Individual)',
            text: 'Possui guia DAS fixa mensal e dispensa contabilidade obrigatória, mas tem teto anual de R$ 81.000 e não permite profissões regulamentadas ou atividades intelectuais (como engenharia, medicina, advocacia ou desenvolvimento de software).',
          },
          {
            label: 'Simples Nacional com Fator R (28%)',
            text: 'Atividades de serviços intelectuais que normalmente cairiam no Anexo V (a partir de 15,5%) podem migrar para o Anexo III (a partir de 6%) quando o pró-labore representa pelo menos 28% do faturamento bruto.',
          },
          {
            label: 'Ponto de equilíbrio na negociação',
            text: 'Como regra prática, uma proposta PJ costuma precisar ser 35% a 55% maior que o salário bruto CLT para compensar 13º salário, 1/3 de férias, FGTS (8%), benefícios isentos (VR/VA/saúde), contabilidade e meses sem faturamento durante o descanso anual.',
          },
        ],
      },
    ],
  },

  'rescisao-clt': {
    title: 'Guia da Rescisão CLT 2026: direitos, cálculos e prazos',
    intro:
      'Confira quais verbas você recebe em cada tipo de desligamento, como funciona o aviso prévio proporcional da Lei 12.506/2011 e o que sofre ou não desconto de INSS e IRRF.',
    sections: [
      {
        heading: 'Tabela comparativa de direitos por motivo da rescisão',
        table: {
          headers: ['Motivo', 'Aviso Prévio', '13º e Férias Prop.', 'Multa FGTS', 'Saque FGTS', 'Seguro-Desemprego'],
          rows: [
            ['Sem Justa Causa', 'Sim (30 a 90 dias)', 'Sim', '40%', '100%', 'Sim*'],
            ['Acordo Mútuo (Art. 484-A)', '50% (se indenizado)', 'Sim', '20%', '80%', 'Não'],
            ['Pedido de Demissão', 'Cumpre ou desconta', 'Sim', 'Não', 'Não', 'Não'],
            ['Justa Causa', 'Não', 'Não (só vencidas)', 'Não', 'Não', 'Não'],
            ['Término de Experiência', 'Não', 'Sim', 'Não', '100%', 'Não'],
          ],
        },
      },
      {
        heading: 'O que tem desconto de INSS/IRRF e o que é isento',
        bullets: [
          {
            label: 'Tributados (INSS e IRRF)',
            text: 'Saldo de salário (dias trabalhados no mês da demissão) e 13º salário proporcional (calculado em separado com tributação exclusiva).',
          },
          {
            label: 'Isentos de INSS e IRRF',
            text: 'Aviso prévio indenizado, férias vencidas e proporcionais indenizadas + 1/3 constitucional, e multa rescisória do FGTS (40% ou 20%).',
          },
          {
            label: 'Regra dos 15 dias por avo',
            text: 'Para ganhar 1/12 de 13º ou de férias proporcionais em um mês incompleto, é necessário ter trabalhado (ou projetado com aviso prévio) pelo menos 15 dias naquele mês.',
          },
          {
            label: 'Prazo legal de pagamento',
            text: 'Pela Reforma Trabalhista (Art. 477 §6º da CLT), a empresa tem até 10 dias corridos contados a partir do término do contrato para pagar as verbas rescisórias e entregar os documentos do TRCT.',
          },
        ],
      },
    ],
  },

  'pdf-privado': {
    title: 'Como juntar e dividir PDFs localmente no navegador',
    intro:
      'Manipule contratos, boletos, holerites e documentos pessoais sem enviar arquivos para servidores externos e use intervalos de páginas com agilidade.',
    sections: [
      {
        heading: 'Por que evitar sites que fazem upload dos seus PDFs?',
        paragraphs: [
          'Boa parte dos editores de PDF gratuitos da internet envia seu arquivo para um servidor remoto para processá-lo. Quando o documento contém RG, CPF, comprovante de residência, contrato social, declaração de Imposto de Renda ou folha de pagamento, esse envio cria um risco desnecessário de exposição.',
          'No PDF Privado da Utilia, a biblioteca pdf-lib lê, reordena, combina ou extrai as páginas inteiramente dentro da memória do seu navegador. Se você desconectar a internet depois de abrir a página, a ferramenta continua funcionando normalmente.',
        ],
      },
      {
        heading: 'Exemplos práticos de intervalos ao dividir PDF',
        bullets: [
          {
            label: 'Extrair apenas uma página',
            text: 'Digite apenas o número, por exemplo: 1 (gera um PDF só com a capa ou primeira folha).',
          },
          {
            label: 'Extrair um bloco contínuo',
            text: 'Use hífen para intervalos, por exemplo: 2-5 (extrai as páginas 2, 3, 4 e 5).',
          },
          {
            label: 'Combinar páginas soltas e intervalos',
            text: 'Separe por vírgula, por exemplo: 1-3, 7, 10-12. A prévia em tempo real mostra exatamente quantas páginas serão geradas antes do download.',
          },
        ],
      },
    ],
  },

  'gerador-recibo-pdf': {
    title: 'Como preencher um recibo de pagamento válido no Brasil',
    intro:
      'Saiba quais elementos tornam um recibo juridicamente claro segundo o Código Civil, quando usar o modelo de 2 vias na mesma folha A4 e qual a diferença entre recibo simples e nota fiscal.',
    sections: [
      {
        heading: 'Requisitos de um recibo válido (Código Civil, Art. 320)',
        paragraphs: [
          'Para servir como prova formal de quitação de um pagamento (como aluguel residencial, serviços autônomos, sinal de compra ou reembolso), o recibo deve identificar com clareza quem pagou, quem recebeu, o valor exato (em algarismos e por extenso para evitar rasuras), o motivo do pagamento, a data, o local e a assinatura do emitente.',
        ],
        bullets: [
          {
            label: 'Valor por extenso automático',
            text: 'Reduz o risco de erro ou contestação — ao digitar R$ 1.250,50, o PDF já escreve automaticamente "um mil, duzentos e cinquenta reais e cinquenta centavos".',
          },
          {
            label: 'Modelo em 2 vias A4',
            text: 'Ideal para entregas presenciais: a 1ª Via fica com o Pagador (comprovante de pagamento) e a 2ª Via fica arquivada com o Emitente, separadas por linha pontilhada de corte.',
          },
          {
            label: 'Forma de pagamento registrada',
            text: 'Especificar se o recebimento ocorreu via Pix, dinheiro, transferência ou cartão reforça a rastreabilidade em caso de conferência bancária.',
          },
        ],
      },
      {
        heading: 'Recibo comum vs RPA vs Nota Fiscal (NFS-e)',
        paragraphs: [
          'O recibo simples comprova a entrega de dinheiro entre pessoas físicas ou jurídicas, mas não substitui a Nota Fiscal de Serviço (NFS-e) quando a prestação é feita por empresa (CNPJ/MEI) obrigada à emissão fiscal. Já em contratações de autônomos por empresas (PJ), costuma-se utilizar o RPA (Recibo de Pagamento Autônomo) com retenção de INSS e IRRF quando aplicável.',
        ],
      },
    ],
  },

  'ferias-clt': {
    title: 'Como funciona o cálculo de Férias CLT e o abono pecuniário',
    intro:
      'Entenda como o adicional de 1/3 constitucional, a venda de 10 dias (abono pecuniário), o adiantamento do 13º salário e os descontos de INSS e IRRF 2026 afetam o valor líquido das suas férias.',
    sections: [
      {
        heading: 'Componentes do cálculo de férias na CLT',
        bullets: [
          {
            label: 'Remuneração dos dias gozados + 1/3 constitucional',
            text: 'Você recebe o salário proporcional aos dias de descanso (30, 20, 15 ou 14 dias) acrescido de um terço (33,33%) garantido pela Constituição. INSS e IRRF incidem sobre essa soma.',
          },
          {
            label: 'Abono pecuniário (vender 10 dias)',
            text: 'Pelo Art. 143 da CLT, o trabalhador pode converter até 1/3 das férias (10 dias) em dinheiro. Tanto os 10 dias vendidos quanto o 1/3 sobre esse abono são isentos de INSS e Imposto de Renda.',
          },
          {
            label: 'Adiantamento da 1ª parcela do 13º',
            text: 'Ao pedir o adiantamento de 50% do 13º nas férias, esse valor entra sem descontos agora — os descontos do 13º só ocorrem na 2ª parcela em dezembro.',
          },
        ],
      },
      {
        heading: 'Regras de fracionamento e prazo de pagamento',
        paragraphs: [
          'Com a Reforma Trabalhista, as férias de 30 dias podem ser divididas em até 3 períodos (desde que um deles tenha pelo menos 14 dias corridos e os demais não sejam inferiores a 5 dias cada). O depósito deve ocorrer até 2 dias antes do início das férias.',
        ],
      },
    ],
  },

  'decimo-terceiro': {
    title: 'Guia do 13º Salário 2026: parcelas, datas e descontos',
    intro:
      'Veja exatamente como calcular o décimo terceiro integral ou proporcional, quais são os prazos legais das duas parcelas e por que os descontos se concentram em dezembro.',
    sections: [
      {
        heading: 'Calendário e regra das duas parcelas (Lei 4.090/1962)',
        table: {
          headers: ['Parcela', 'Prazo legal', 'Como é calculada'],
          rows: [
            ['1ª Parcela', 'Entre 1º de fevereiro e 30 de novembro', '50% do valor bruto proporcional (sem descontos de INSS/IRRF)'],
            ['2ª Parcela', 'Até 20 de dezembro', '50% restantes menos o INSS e o IRRF calculados sobre o total bruto do 13º'],
          ],
        },
      },
      {
        heading: 'Como contar os avos (meses trabalhados) e horas extras',
        bullets: [
          {
            label: 'Regra dos 15 dias',
            text: 'Qualquer mês do ano em que você tenha trabalhado 15 dias ou mais garante 1/12 avo de 13º salário.',
          },
          {
            label: 'Médias variáveis',
            text: 'Horas extras habituais, adicional noturno, insalubridade, periculosidade e comissões entram na média usada como base de cálculo do 13º.',
          },
          {
            label: 'Tributação exclusiva em 2026',
            text: 'INSS e IRRF incidem sobre o 13º em separado do salário normal de dezembro, aplicando também a regra de isenção de IRRF até R$ 5.000 em 2026.',
          },
        ],
      },
    ],
  },

  'juros-compostos': {
    title: 'Como funcionam os Juros Compostos nos investimentos',
    intro:
      'Entenda a fórmula dos juros sobre juros, a diferença entre taxa nominal e taxa equivalente composta e o papel do tempo e dos aportes mensais na construção de patrimônio.',
    sections: [
      {
        heading: 'A fórmula dos juros compostos e o efeito bola de neve',
        paragraphs: [
          'Nos juros compostos, o rendimento de cada mês passa a integrar o saldo principal e também gera juros nos meses seguintes. Por isso, quanto maior o prazo (10, 15 ou 20 anos), maior é a fatia do patrimônio final formada exclusivamente por rendimentos — superando com folga o total que saiu do seu bolso.',
        ],
        bullets: [
          {
            label: 'Taxa anual equivalente composta',
            text: 'No mercado financeiro brasileiro (Tesouro Direto, CDB, LCI/LCA), 12% ao ano não é 12% ÷ 12 = 1% ao mês, mas sim (1,12)^(1/12) − 1 ≈ 0,9489% ao mês. Nossa calculadora aplica a conversão exata.',
          },
          {
            label: 'Aportes mensais constantes',
            text: 'Mesmo começando com pouco capital inicial, investir um valor fixo todos os meses acelera drasticamente a curva exponencial no médio e longo prazo.',
          },
          {
            label: 'Renda passiva estimada',
            text: 'O indicador de renda mensal mostra quanto o patrimônio final renderia por mês mantendo a mesma taxa — útil para planejar independência financeira ou aposentadoria complementar.',
          },
        ],
      },
    ],
  },

  'reforma-tributaria': {
    title: 'Guia prático da transição da Reforma Tributária (2026–2033)',
    intro:
      'Entenda como a substituição de PIS, COFINS, ICMS e ISS pelo IVA Dual (CBS e IBS) impacta empresas do Lucro Presumido, Lucro Real e Simples Nacional a partir de mar/2027 (01/03/2027).',
    sections: [
      {
        heading: 'O que muda em cada etapa do cronograma (LC nº 214/2025)',
        table: {
          headers: ['Período', 'Tributos que saem', 'Tributos que entram'],
          rows: [
            ['2026', 'Nenhum (fase de teste)', 'CBS 0,9% e IBS 0,1% (destaque operacional dispensado)'],
            ['2027–2028 (a partir de mar/2027)', 'Extinção de PIS/COFINS e redução geral do IPI', 'CBS 10,4% (ref. 10,5% − 0,1 p.p.) + IBS 0,1% + Imposto Seletivo'],
            ['2029–2032', 'Redução escalonada de ICMS e ISS (10% ao ano até 60%)', 'CBS 10,5% + aumento gradual do IBS (10% a 40%)'],
            ['2033 (projeção plena)', 'Extinção definitiva dos 60% finais de ICMS e ISS', 'IVA Dual pleno: 100% CBS + 100% IBS (teto legal de referência 26,5%)'],
          ],
        },
      },
      {
        heading: 'Simples Nacional Híbrido e Split Payment: pontos de atenção',
        bullets: [
          {
            label: 'Por Dentro vs. Por Fora no Simples (B2B)',
            text: 'No DAS tradicional, seu cliente empresa recebe apenas um crédito pequeno (equivalente à fração paga no DAS). No Simples Híbrido, você recolhe CBS e IBS por fora no regime regular e transfere crédito integral ao cliente B2B.',
          },
          {
            label: 'Não cumulatividade plena',
            text: 'Quase todas as aquisições tributadas vinculadas à atividade (mercadorias, softwares, aluguel PJ, serviços de terceiros) passam a gerar crédito integral de CBS e IBS. Folha de pagamento CLT continua não gerando crédito.',
          },
          {
            label: 'Impacto do Split Payment no capital de giro',
            text: 'Com a retenção automática do imposto no momento do pagamento (Pix, boleto ou cartão), empresas que antes usavam o dinheiro do imposto como capital de giro até o mês seguinte precisarão revisar prazos e fluxo de caixa.',
          },
        ],
      },
    ],
  },
};
