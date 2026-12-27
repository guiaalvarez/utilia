# PRODUCT.md — Utilia (`useutilia.com.br`)

> Documento central de referência do produto **Utilia**, mantido por **Utilia Soluções Digitais**.
> Última revisão integral: **27/12/2026** (branch `fix/auditoria-tabelas-2029-2033`).
> Critérios operacionais de verificação: [CHECKLIST.md](./CHECKLIST.md).

---

## 1. Identidade e proposta de valor

A **Utilia** (`https://useutilia.com.br`) é um hub web gratuito de calculadoras trabalhistas/tributárias e utilitários de documentos para o Brasil. Todos os cálculos e manipulações de arquivos rodam localmente no navegador (*client-side*), sem cadastro ou login.

- **Objetivo:** resolver tarefas recorrentes e consultas de alta intenção (rescisão, férias, 13º, CLT × PJ, Reforma Tributária, conversão de extratos/XMLs, PDF e recibos) com atrito mínimo.
- **Públicos-alvo:**
  - **Empresas, contadores e analistas fiscais** (`/para-empresas`) — lotes de XML de NF-e, extratos bancários e simulação da transição da Reforma Tributária / Simples Nacional.
  - **Trabalhadores CLT e PJs** (`/para-trabalhadores`) — conferência de rescisão, férias, 13º e comparação CLT × PJ.
  - **Pessoa física no dia a dia** (`/dia-a-dia`) — simulação de juros compostos, manipulação de PDFs e emissão de recibos com QR Code Pix.
- **Diretrizes de produto:**
  - Ferramenta principal visível logo acima da dobra em desktop (`1280×800`).
  - Zero fricção: sem conta obrigatória, sem pop-ups bloqueantes e feedback imediato.
  - Consistência visual e textual: um único catálogo (`src/data/seoCatalog.json`), fontes e avisos sempre ao final da página, e conteúdo SEO/FAQ abaixo da ferramenta.
  - Regra de corte: novas ferramentas só entram na navegação principal se houver busca recorrente ou necessidade mensal clara.

---

## 2. Catálogo de ferramentas (10 ferramentas, 3 categorias)

As ferramentas estão organizadas em **3 categorias unificadas** (`ToolCategory` em `src/data/tools.ts`), alinhadas aos **3 hubs por público** (`src/data/audiences.ts`).

### 2.1 Fiscal & Empresas (Hub primário: `/para-empresas`)

#### 1. Simulador Reforma Tributária 2027 (`/ferramentas/reforma-tributaria`)
- **Finalidade:** projetar o impacto da substituição de PIS, COFINS, ICMS e ISS por CBS e IBS (2026–2033) e comparar Simples Nacional tradicional (*Por Dentro*) vs. *Simples Híbrido* (*Por Fora*).
- **Público:** contadores, consultores, MEs/EPPs e empresas no Lucro Presumido ou Lucro Real.
- **Entradas:**
  - *Aba Transição 2027–2033:* presets por perfil/CNAE, faturamento mensal, compras com crédito, regime atual, alíquota subnacional (ICMS/ISS), enquadramento setorial (padrão, −30%, −60%, alíquota zero), perfil de crédito das compras, CBS de referência e IBS estimado para 2033.
  - *Aba Simples Híbrido:* faturamento mensal, compras com crédito, Anexo (I, III ou V), tipo de cliente (B2B/B2C), política de preço (*manter margem* ou *mesmo preço*), ano/tabela (`2026` a `2033`), mês do PA, RBT12/RBA (estimada `12×` ou manual), RBAA do ano anterior (ou confirmação explícita de ausência de excesso), data de início de atividade, mês de excesso de sublimite/teto e alíquota externa de ICMS/ISS.
- **Resultados:** carga atual vs. mar/2027 vs. 2033 (est.), saldo credor separado do caixa imediato, gráfico empilhado 2026–2033, sensibilidade por proporção de compras (`decimal` pt-BR, `deltaPp` exato e microcopy de teto 100%), comparativo multicliente salvo em `localStorage`, alertas do Simples com conclusão primeiro e `<details>` expansível, decomposição granular do status regulatório (`regulatoryBreakdown`, 6 dimensões), formatação compacta anti-overflow para valores extremos (`formatCompactCurrency.ts`), checklist de preparação e exportação Excel/PDF.
- **Regras e premissas:**
  - *Vigente:* LC nº 123/2006 (limite R$ 4,8M, sublimite R$ 3,6M, tolerância de 20% e proporcionalização em início de atividade), EC nº 132/2023, LC nº 214/2025 e LC nº 227/2026.
  - *Transitória oficial:* Resoluções CGSN nº 196/2026 e nº 199/2026 (DOU Extra 22/12/2026 — tabelas `2027–2028`; Anexo V 1ª faixa: CBS `16,96%`, IBS `0,19%`, ISS `14,00%`, IRPJ `25,00%`, CSLL `15,00%`, CPP `28,85%`; 6ª faixa ajustada em −0,10 p.p. em `2027–2028` e restaurada a `19,00%` / `33,00%` / `30,50%` a partir de `2029`; teto progressivo de ISS `5,0%` → `4,5%` → `4,0%` → `3,5%` → `3,0%` → `0%`); Ato Conjunto RFB/CGIBS nº 15/2026 (aplicável somente ao regime regular, não ao DAS).
  - *Ambiguidade operacional jan–fev/2027:* Comunicado Conjunto RFB/CGIBS de 23–24/12/2026 / ADIs 8.053 e 8.071 STF distinguem Simples puro (dispensado de destaque/alteração até `28/02/2027`), Simples Híbrido (cronograma de testes Ato Conjunto nº 4/2026 sem cobrança efetiva até `28/02/2027`) e Regime Regular (PIS/COFINS/IPI até `28/02/2027`, CBS/IBS/IS em `01/03/2027`). O motor usa a tabela legada `2026` em `jan–fev/2027` e marca o período como `INDETERMINADO` (`isConclusive = false`).
  - *Tabelas legais expressas 2029–2033:* substituído `buildTransitionYearTables()` por tabelas literais conferidas em `27/12/2026` diretamente na **LC nº 214/2025 (Anexo XVIII)**, **LC nº 227/2026 (Anexo XX)** e **Res. CGSN nº 199/2026 (Art. 3º)** — corrigindo `148` divergências reais de `CBS`/`IBS` e zerando `subnationalShare` em `2033` (extinção ICMS/ISS). Fórmulas de **redistribuição proporcional da 5ª faixa acima do teto de ISS** implementadas (`Anexo III`: `AE > 14,92537%`, LC nº 227/2026; `Anexo V`: `AE > 21,28%`, Res. CGSN nº 199/2026). **Validação normativa:** tabelas de `2029–2033` conferidas célula a célula (`360/360`), porém os anos `2029–2033` continuam retornando `INDETERMINADO` (`isConclusive = false`) porque as alíquotas definitivas do IBS no regime regular e eventuais revisões legislativas futuras ainda antecedem a vigência efetiva.
  - *Ato Conjunto RFB/CGIBS nº 15/2026:* aplicável somente ao regime regular (Decreto nº 12.955/2026 e Res. CGIBS nº 6/2026), não ao DAS; ainda menciona *"janeiro a outubro de 2027"* aguardando ajuste formal pós-acordo STF (item 5 do Comunicado de `24/12/2026`).
  - *Bloqueios de integridade:* `normalizeSimplesPeriod()` usa `switch` exaustivo + `assertNever` (sem fallback silencioso); empresa já ativa sem RBAA nem confirmação explícita retorna `INDETERMINADO`.
- **Limitações conhecidas:** Imposto Seletivo (IS) e regimes específicos não entram na projeção base; MEI não é simulado nesta ferramenta; `2030` Anexo III na LC nº 227/2026 tem soma literal de `99,99%` nos coeficientes da 5ª faixa por arredondamento legislativo; alíquotas de referência finais do IBS (`2029–2033`) e ato harmonizador de `jan–fev/2027` ainda pendentes.
- **Estado:** implementado, com validação matemática e conferência normativa literal das `360` células (`2029–2033`) e fórmulas da 5ª faixa em `reformaTabelas2029_2033.test.ts` (não declarado como definitivamente concluído para vigências futuras).

#### 2. XML de NF-e para Excel (`/ferramentas/xml-nfe-excel`)
- **Finalidade:** ler lotes de XMLs de NF-e/NFC-e (avulsos ou `.zip`), auditar divergências e exportar planilha `.xlsx` com 6 abas.
- **Público:** contadores, escritórios fiscais e setores financeiros.
- **Entradas:** arquivos `.xml` ou `.zip` (ou exemplo fictício com 2 NF-e incluindo CBS/IBS e 1 cancelada), filtros de texto/CFOP/NCM/CST e toggle *Incluir canceladas nos totais*.
- **Resultados:** KPIs, banners dinâmicos coerentes com o toggle de canceladas, abas *Resumo*, *Auditoria & Mensal*, *Itens*, *Por Fornecedor*, *Por CFOP* e download `.xlsx` nativo (6 abas: `Notas Fiscais`, `Itens das Notas`, `Por Fornecedor`, `Por CFOP`, `Resumo Mensal`, `Auditoria Fiscal`).
- **Limitações:** limites locais de `200` arquivos, `5 MB`/XML, `25 MB`/`.zip` e `40 MB` total (`25s` timeout). Não valida assinatura digital SEFAZ online.
- **Estado:** implementado e validado por testes unitários/integração (`nfe.test.ts`, `nfeIntegration.test.ts`) e inspeção em navegador.

#### 3. LimpaExtrato — OFX, OFC e CSV para Excel (`/ferramentas/limpa-extrato`)
- **Finalidade:** limpar, categorizar e converter extratos bancários (OFX SGML/XML, OFC e CSV) em Excel (`.xlsx`) ou CSV compatível com Excel em pt-BR.
- **Público:** PMEs, autônomos e pessoas físicas que conciliam extratos.
- **Entradas:** arquivos `.ofx`, `.ofc` ou `.csv` (ou exemplo), regras locais de categorização (criação, edição e exclusão), filtros, busca e toggle *Mostrar texto original (IDs do banco)*.
- **Resultados:** resumo mensal, gráfico por categoria, possíveis recorrências (exige ≥ 2 ocorrências para confirmar recorrência), tabela filtrável e exportação `.xlsx`/`.csv` com proteção contra *formula injection* (`csvSafe.ts`). Com o toggle de IDs desligado, textos brutos não permanecem no DOM nem em atributos `title`.
- **Limitações:** limites de `20` arquivos, `15 MB`/arquivo, `30 MB` total (`20s` timeout). Regras ficam apenas no navegador atual (`localStorage`).
- **Estado:** implementado e validado por testes (`extrato.test.ts`) e inspeção em navegador.

### 2.2 Trabalhista (Hub primário: `/para-trabalhadores`)

#### 4. CLT vs PJ & Salário Líquido (`/ferramentas/clt-vs-pj`)
- **Finalidade:** comparar patrimônio líquido anual CLT × PJ, estimar salário líquido e sugerir proposta PJ mínima/conservadora.
- **Público:** profissionais avaliando propostas CLT ou PJ.
- **Entradas:** 3 abas (*Comparador CLT × PJ*, *Qual proposta PJ pedir?*, *Salário Líquido*), salário bruto, benefícios CLT, dependentes, custos PJ (contabilidade, plano de saúde, outros), meses faturados/ano, regime PJ (MEI, Simples Fator R, Anexo III, Anexo V, Lucro Presumido) e competência/IRRF 2026.
- **Resultados:** comparação mensal e anual reconciliada (custos fixos nos 12 meses), ponto de equilíbrio com gráfico `BreakEvenChart` (sem sobreposição de rótulos), alertas de teto MEI/Simples e retenção sobre dividendos > R$ 50 mil/mês (Lei nº 15.270/2025).
- **Premissas:** provisão financeira CLT de férias + 1/3 + 13º (`(1 + 1/3) / 12`), FGTS sobre salário, 13º e 1/3 de férias; não substitui enquadramento tributário municipal de ISS/CNAE.
- **Estado:** implementado e validado por testes (`calculators.test.ts`, `calculosAuditEdgeCases.test.ts`, `precisionAndTaxYears.test.ts`) e inspeção em navegador (`1280×800` e `360×800`).

#### 5. Calculadora de Rescisão CLT (`/ferramentas/rescisao-clt`)
- **Finalidade:** estimar verbas rescisórias do TRCT, saque de FGTS/multa e elegibilidade/parcelas de Seguro-Desemprego.
- **Público:** trabalhadores CLT em desligamento ou conferência prévia.
- **Entradas:** salário bruto, datas de admissão/desligamento (validação estrita de calendário e cronologia), modalidade (sem justa causa, pedido de demissão, acordo Art. 484-A, justa causa, término de experiência, rescisão indireta), aviso prévio, férias vencidas, dependentes, saldo atual do FGTS, base histórica de depósitos para multa e modalidade (*Saque-Rescisão* ou *Saque-Aniversário*), além de checkbox *Já recebi o 13º salário deste ano*.
- **Resultados:** líquido do TRCT, FGTS sacável separado da base da multa (40%/20%), alerta de 13º em saídas **a partir de 20/dez** tanto no formulário quanto no card escuro de resultado (e como checkbox reversível no widget do Hub Trabalhadores), comparador de datas e estimativa de Seguro-Desemprego 2026.
- **Premissas:** seleção automática de tabela por competência (`Jan–Abr/2025`, `Mai–Dez/2025`, `Jan–Dez/2026` via `taxConfigs.ts`), sinalizando explicitamente estimativa/indisponibilidade fora do cadastro oficial.
- **Limitações:** médias de horas extras, adicionais, comissões e convenções coletivas não são calculadas automaticamente.
- **Estado:** implementado e validado por testes (`rescisao.test.ts`, `auditVerification.test.ts`) e inspeção em navegador.

#### 6. Calculadora de Férias CLT (`/ferramentas/ferias-clt`)
- **Finalidade:** calcular férias líquidas (integrais ou proporcionais), 1/3 constitucional, venda de 10 dias (abono pecuniário), férias em dobro (Art. 137 CLT) e prazos de pagamento.
- **Entradas:** salário bruto, dias de férias, dependentes, checkboxes *Vender 10 dias* (restaura `30 dias` ao desmarcar), *Adiantar 1ª parcela do 13º*, *Férias em dobro* e *IRRF 2026*, mais data de admissão/início opcional.
- **Resultados:** demonstrativo bruto/descontos/líquido, alerta explícito na combinação *Vender 10 dias + Férias em dobro* (dobra apenas os 20 dias gozados) e calendário de período aquisitivo/concessivo e data-limite de pagamento.
- **Estado:** implementado e validado por testes (`novasCalculadoras.test.ts`) e inspeção em navegador.

#### 7. Calculadora de 13º Salário (`/ferramentas/decimo-terceiro`)
- **Finalidade:** calcular 1ª e 2ª parcelas líquidas do 13º salário integral ou proporcional (regra dos 15 dias).
- **Entradas:** salário bruto, meses trabalhados, dependentes e toggle *IRRF 2026*.
- **Resultados:** valor da 1ª parcela (sem descontos), 2ª parcela (com INSS/IRRF exclusivos na fonte) e total líquido.
- **Estado:** implementado e validado por testes (`novasCalculadoras.test.ts`) e inspeção em navegador.

### 2.3 Dia a Dia & PDF (Hub primário: `/dia-a-dia`)

#### 8. Simulador de Juros Compostos (`/ferramentas/juros-compostos`)
- **Finalidade:** projetar crescimento patrimonial com aportes mensais ou calcular o aporte necessário (*Meta Inversa*).
- **Entradas:** modo (*Projetar Patrimônio* ou *Meta Inversa*), valor inicial, aporte mensal ou meta desejada, taxa (anual/mensal) com presets com estado ativo (`aria-pressed`: *CDI/Selic 12%*, *LCI/LCA 10%* — desmarca IR automaticamente, *IPCA + 6%*, *1% a.m.*), prazo, toggles *IR regressivo* (Lei nº 11.033/2004) e *Descontar inflação (IPCA)*.
- **Resultados:** montante bruto, IR, líquido final (com formatação compacta anti-overflow para valores extremos), poder de compra real, renda passiva estimada, gráfico e tabela de evolução.
- **Limitações:** usa taxa constante e distribuição mensal uniforme `(1 + taxa anual)^(1/12) − 1`; não simula come-cotas, IOF de 30 dias nem taxa de custódia B3.
- **Estado:** implementado e validado por testes (`novasCalculadoras.test.ts`) e inspeção em navegador.

#### 9. PDF Privado (`/ferramentas/pdf-privado`)
- **Finalidade:** juntar, dividir/extrair páginas, rotacionar páginas e converter imagens (JPG/PNG/WebP) em PDF localmente via `pdf-lib`.
- **Limitações:** limites de `30` arquivos, `50 MB`/PDF (`25 MB`/imagem), `100 MB` total e `30s` timeout. Rejeita intervalos inválidos, invertidos (`3-1`) e vírgulas extras (`1,,2`) em `parsePageRanges`. Não faz compressão avançada nem OCR.
- **Estado:** implementado e validado por testes (`pdfAndRecibo.test.ts`) e inspeção em navegador.

#### 10. Gerador de Recibo em PDF (`/ferramentas/gerador-recibo-pdf`)
- **Finalidade:** emitir recibos e cobranças em PDF (1 ou 2 vias A4) com valor por extenso e QR Code Pix opcional (payload EMVCo).
- **Validações:** estado inicial neutro (sem erros vermelhos antes da interação); botões *Baixar PDF* e *Copiar resumo* ficam desabilitados com lista clara de pendências quando obrigatórios faltam ou a chave Pix é inválida. Salva dados do emitente/numeração em `localStorage` somente se o usuário ativar *Lembrar*.
- **Estado:** implementado e validado por testes (`pdfAndRecibo.test.ts`) e inspeção em navegador.

---

## 3. Arquitetura, tecnologia e organização

- **Stack:** React 19, TypeScript 5.7, Vite 8 (Rolldown), Tailwind CSS v4, React Router 7, Vitest 5 + jsdom.
- **Dependências de produção (`package.json`):** `@fontsource/inter` (fonte auto-hospedada, sem Google Fonts externo), `@vercel/analytics`, `fflate`, `lucide-react`, `papaparse`, `pdf-lib`, `qrcode`, `react`, `react-dom`, `react-router-dom`.
- **Motor Excel nativo:** `src/utils/xlsxWriter.ts` (OOXML sobre `fflate`, sem dependência legada `xlsx`).
- **Processamento assíncrono:** Web Workers dedicados para extratos (`src/utils/extrato/extrato.worker.ts`) e lotes de XML/ZIP (`src/utils/nfe/nfeBatch.worker.ts`), com limites e timeout centralizados em `src/utils/processingLimits.ts`.
- **Fonte única de catálogo e SEO:**
  - `src/data/seoCatalog.json` → consumido por `src/data/tools.ts`, navegação, busca e `scripts/postbuild-seo.mjs`.
  - `src/data/seoGuides.json` (**16 guias**) + índice leve `src/data/seoGuidesIndex.ts` → bundle inicial enxuto e geração estática de HTML/OG/JSON-LD/`sitemap.xml` (**36 URLs**).
- **Organização de rotas (`src/App.tsx`):** `React.lazy` em todas as páginas, `Skeleton` de carga, redirect `/ferramentas` → `/` e `404` dedicada (`NotFoundPage`).
- **CI/CD e hospedagem:** GitHub Actions (`.github/workflows/ci.yml`: `npm ci`, `npm test`, `npm run build`), Dependabot agrupado (`.github/dependabot.yml`), hospedagem estática na Vercel com `cleanUrls: true` (`vercel.json`).

---

## 4. Regras de negócio transversais e confiabilidade

- **Precisão monetária:** `src/utils/tributario/money.ts` opera em centavos inteiros e pontos-base (INSS progressivo com truncamento eSocial e reconciliação exata das faixas).
- **Versionamento por competência:** `src/utils/tributario/taxConfigs.ts` seleciona `Jan–Abr/2025`, `Mai–Dez/2025` e `Jan–Dez/2026`. Fora dessas vigências, sinaliza explicitamente `unavailable-estimate` / `isFallback: true`.
- **Integridade do domínio (trava permanente):** sem fallback silencioso de anos/regras, dado crítico ausente retorna `INDETERMINADO` (`isConclusive = false`), todo aviso excepcional precisa de caminho de cálculo real, status regulatório deve ser decomposto por dimensão, e alterações normativas exigem fonte oficial + teste unitário (detalhes em [CHECKLIST.md](./CHECKLIST.md#6-regras-de-integridade-de-cálculo-e-legislação)).
- **Posicionamento de referências:** nas 10 ferramentas, blocos de fontes oficiais, metodologia e `CalculationFeedbackBar` ficam ao **final da página** (após `ToolGuide`, `RelatedTools` e `ToolFaq`).

---

## 5. Privacidade, segurança e integrações externas

- **Processamento local:** arquivos (OFX/OFC/CSV, XML/ZIP, PDF, imagens) e valores financeiros não são enviados a servidores próprios nem gravados em banco de dados.
- **Armazenamento local real (`localStorage` / `sessionStorage`):**
  - `utilia_favorites_v1` e `utilia_recents_v1` (`src/utils/userPreferences.ts`).
  - `LIMPAEXTRATO_RULES_KEY` (`src/utils/extrato/userRules.ts`).
  - `RECIBO_PREFS_KEY` (`src/utils/pdf/pixPayload.ts`, opt-in *Lembrar*).
  - `REFORMA_SCENARIOS_KEY` (`src/utils/tributario/reformaScenarios.ts`).
  - `CHUNK_RELOAD_KEY` em `sessionStorage` (`src/App.tsx`, prevenção de loop em chunk desatualizado).
  - `/privacidade` oferece botão de limpeza (`localStorage.clear()` + `sessionStorage.clear()`).
- **Cabeçalhos de segurança (`vercel.json`):** CSP estrito (`default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'none'; upgrade-insecure-requests`), além de `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` e `Permissions-Policy`.
- **Telemetria (`src/utils/analytics.ts`):** `@vercel/analytics` (sem cookies persistentes) com exatamente 5 eventos categóricos (`tool_open`, `calculation_complete`, `file_import_success`, `export_download`, `tool_error`) filtrados por *allowlist* estrita — sem valores, documentos, nomes de arquivo ou texto livre.
- **Publicidade:** infraestrutura pronta (`AdSlot` com altura reservada contra CLS, longe de dropzones e botões de ação), atualmente desligada (`ADSENSE_ENABLED = false` em `src/data/siteConfig.ts`). A ativação exigirá atualizar a CSP em `vercel.json`.

---

## 6. SEO, conteúdo e experiência de navegação

- **Cabeçalho desktop (`Layout.tsx`):** enxuto e alinhado em altura `h-9` — `[Ferramentas ⌄]` (mega-menu com as 10 ferramentas agrupadas nas 3 categorias), `[Guias]` e `[Buscar Ctrl+K]` (sem pílula duplicada de ferramenta).
- **Cabeçalho mobile (`360×800`):** subtítulo ocultado abaixo de `sm:` e botão `Menu` sem corte lateral (`x = 252,41..340,00px`).
- **Busca rápida (`Ctrl+K` — `src/utils/siteSearch.ts`):** suporte a sinônimos, favoritos/recentes quando vazia, teclado (`↑`/`↓`/`Enter`/`Esc`) e ordenação estrita por tier (`Ferramenta → Hub → Guia`).
- **Guias práticos (16 artigos em `/guias`):**
  - *Rescisão & Trabalhista* (4), *Extratos OFX & CSV* (3), *XML NF-e & Fiscal* (3), *Reforma 2027 & PJ* (2), *Juros Compostos & Renda Fixa* (4 — publicados em 26/12/2026 com autoria `Equipe Utilia` linkada a `/metodologia`).
  - Guias relacionados priorizam a mesma categoria do artigo atual (`src/data/seoGuides.ts`).
  - *Cobertura pendente:* **Férias**, **13º**, **PDF Privado** e **Gerador de Recibo** ainda não possuem guias exclusivos (e não há guia de auditoria da Reforma publicado).
- **Contato (`/contato`):** `mailto:` direto (sem backend), botão desabilitado legível com motivo visível; em `?assunto=revisao-calculo`, o envio permanece bloqueado enquanto o texto-modelo não for preenchido.

---

## 7. Estado atual e próximos passos planejados

- **Concluído na branch `fix/auditoria-tabelas-2029-2033`:** substituição de `buildTransitionYearTables()` por tabelas literais oficiais (`2029–2033`, `360/360` células conferidas contra LC 214/2025, LC 227/2026 e Res. CGSN 199/2026), implementação das fórmulas legais de redistribuição da 5ª faixa (`Anexo III` e `Anexo V`, `2027–2032`), `subnationalShare = 0` em `2033` com teto IBS via `ibsShare` na 6ª faixa, revisão literal de `jan–fev/2027` e `Ato Conjunto nº 15/2026`, além de testes independentes célula a célula.
- **Pendências conhecidas / roadmap:**
  - Acompanhar ajuste formal do Ato Conjunto RFB/CGIBS nº 15/2026 e harmonização normativa de `jan–fev/2027`.
  - Acompanhar alíquotas definitivas do IBS no regime regular e eventuais revisões legislativas dos anexos de `2029–2033`.
  - Expandir a busca `Ctrl+K` para retornar ferramentas individuais ao pesquisar `"trabalhadores"`.
  - Adicionar dica visual de scroll na barra horizontal `PERFIS:` em `ReformaTributariaPage` (`360px`).
  - Criar guias exclusivos para **Férias CLT**, **13º Salário**, **PDF Privado** e **Gerador de Recibo** (conforme demanda orgânica no Search Console).
  - Acompanhar publicação de tabelas oficiais de `2027` (INSS/IRRF/Seguro-Desemprego) e anexos CGSN definitivos de `2029–2033`.
  - Avaliar ativação do Google AdSense após volume orgânico consolidado (atualizando `vercel.json` / CSP).

---

## 8. Regra de manutenção contínua

**Toda alteração relevante no produto deve ser acompanhada da atualização da documentação correspondente no mesmo commit/PR:**

- Nova ferramenta ou remoção/renomeação → atualizar o catálogo neste `PRODUCT.md` e os critérios em [CHECKLIST.md](./CHECKLIST.md).
- Mudança de regra de cálculo, premissa ou vigência legal → atualizar seção 2/4 deste documento, testes unitários e itens de precisão no checklist.
- Mudança de arquitetura, dependências ou fluxo de dados/armazenamento → atualizar seções 3 e 5.
- Correção ou descoberta de defeito → atualizar estado (`[x]`, `[!]`, `[ ]`) e evidência/data no `CHECKLIST.md`.
