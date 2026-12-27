# Utilia

Hub gratuito e **100% client-side** de ferramentas financeiras, tributárias e de documentos para o Brasil. Todos os arquivos e cálculos rodam localmente na memória do navegador (incluindo Web Workers dedicados para lotes pesados), sem envio de dados para servidores — reforçado tecnicamente por `Content-Security-Policy` restritivo (`script-src 'self'`, `worker-src 'self'`, `connect-src 'self' blob:`) e **zero vulnerabilidades conhecidas** em `npm audit`.

🌐 **Site em produção:** https://useutilia.com.br  
📘 **Metodologia e registro de atualizações:** https://useutilia.com.br/metodologia

## Ferramentas incluídas (10 ferramentas + 3 hubs por público)

### Reforma 2027 & Fiscal
- **Simulador Reforma Tributária 2027** (`/ferramentas/reforma-tributaria`) — Projeção 2026–2033 com **CBS de referência de 10,5%**, **CBS efetiva de 10,4% em 2027–2028** e **IBS inicial de 0,1%** (início efetivo em 01/03/2027 — ADIs 8.053/8.071 STF e Comunicado Conjunto RFB/CGIBS de 23–24/12/2026; Cartilha RFB 18/12/2026, LC nº 214/2025 e LC nº 227/2026), presets por CNAE, comparação de regimes/margens, **Simples Nacional versionado ano a ano (`2026` a `2033`)** com **Res. CGSN nº 196/2026 e nº 199/2026**, **Ato Conjunto RFB/CGIBS nº 15/2026** (somente regime regular, não DAS), **RBAA obrigatória**, **status regulatório granular (6 dimensões)**, tratamento explícito de **jan–fev/2027** (`INDETERMINADO` por ambiguidade normativa), sublimite (> R$ 3,6M), modo dedicado **B2B vs B2C**, saldo credor separado do caixa, comparativo multicliente salvo localmente e exportação Excel/PDF.
- **XML de NF-e para Excel** (`/ferramentas/xml-nfe-excel`) — Extrai lotes de NF-e/NFC-e (`.xml` e `.zip` em Web Worker com defesa anti zip-bomb), exclui notas canceladas/denegadas dos totais por padrão, filtros por CFOP/NCM/CST e planilha `.xlsx` nativa com **6 abas** (`Notas Fiscais`, `Itens das Notas`, `Por Fornecedor`, `Por CFOP`, `Resumo Mensal` e `Auditoria Fiscal`), incluindo tags **CBS/IBS** (NT 2025.002).
- **CLT vs PJ & Salário Líquido** (`/ferramentas/clt-vs-pj`) — Comparador anualizado por competência (`Jan–Abr/2025`, `Mai–Dez/2025` e `2026`), FGTS completo (salários + 13º + 1/3 férias gozadas), provisão financeira `(1 + 1/3)/12` (~11,11%, reserva patrimonial e não tributo), percentual configurável de distribuição mensal de lucros (Lei nº 15.270/2025 > R$ 50 mil/mês), CPP patronal no Lucro Presumido, ponto de equilíbrio e calculadora **"Qual proposta PJ pedir?"**.
- **LimpaExtrato — OFX, OFC e CSV** (`/ferramentas/limpa-extrato`) — Converte e categoriza extratos bancários OFX (SGML/ISO-8859-1 e XML), OFC e CSV em Web Worker para Excel (`.xlsx`) e CSV BR protegido contra *formula injection*, com regras locais editáveis e organizador financeiro local.

### Trabalhista, Finanças & Documentos PDF
- **Calculadora de Rescisão CLT** (`/ferramentas/rescisao-clt`) — Verbas rescisórias com seleção automática da tabela tributária por competência exata pela data de desligamento, validação rigorosa de datas (sem fallbacks silenciosos), separação explícita entre **saldo disponível do FGTS**, **base histórica para fins rescisórios**, **multa (40%/20%)** e **modalidade Saque-Rescisão × Saque-Aniversário**, aviso prévio proporcional (Lei 12.506/2011), comparador de datas e estimativa de Seguro-Desemprego.
- **Calculadora de Férias CLT** (`/ferramentas/ferias-clt`) — 1/3 constitucional, venda de 10 dias (abono pecuniário isento), férias em dobro (Art. 137 CLT), adiantamento do 13º, calendário de períodos aquisitivo/concessivo e descontos oficiais.
- **Calculadora de 13º Salário** (`/ferramentas/decimo-terceiro`) — 1ª e 2ª parcelas líquidas (integral ou proporcional) com tributação exclusiva e calendário legal.
- **Simulador de Juros Compostos** (`/ferramentas/juros-compostos`) — Taxa equivalente composta, IR regressivo (Lei 11.033/2004), ganho real (IPCA) e modo Meta Inversa líquida.
- **PDF Privado** (`/ferramentas/pdf-privado`) — Juntar, dividir, rotacionar páginas e converter imagens (JPG/PNG/WebP) em PDF localmente via `pdf-lib`.
- **Gerador de Recibo em PDF** (`/ferramentas/gerador-recibo-pdf`) — Recibos e cobranças com QR Code Pix validado (EMVCo), 1 ou 2 vias A4, valor por extenso e validação de CPF/CNPJ.

## Arquitetura, Precisão e Engenharia

- **Stack:** React 19 + TypeScript + Vite 8 (Rolldown) + Tailwind CSS v4 (`React.lazy` em todas as rotas de ferramentas, hubs, guias e páginas institucionais + índice leve `seoGuidesIndex.ts` para bundle principal enxuto).
- **Motor Excel Nativo Sem CVEs (`src/utils/xlsxWriter.ts`):** gerador OOXML (`.xlsx`, padrão ECMA-376) construído sobre `fflate` com formatação monetária BRL, AutoFilter, larguras de coluna e `inlineStr` anti-injeção de fórmulas — eliminando integralmente a dependência legada `xlsx@0.18.5` (`npm audit`: **0 vulnerabilidades**).
- **Tabelas Tributárias por Competência (`src/utils/tributario/taxConfigs.ts`):** `resolveTaxConfig(data)` seleciona automaticamente `Jan–Abr/2025` (Lei nº 14.848/2024), `Mai–Dez/2025` (MP nº 1.294/2025 / Lei nº 15.191/2025) ou `Jan–Dez/2026` (Lei nº 15.270/2025 + Portaria MPS/MF nº 13/2026), sinalizando explicitamente indisponibilidade/estimativa para competências fora do cadastro oficial.
- **Precisão Monetária (`src/utils/tributario/money.ts`):** aritmética em centavos inteiros e soma exata em pontos-base no INSS progressivo com truncamento final eSocial e reconciliação exata por maior resto entre faixas (`soma(faixas) === total` ao centavo).
- **Web Workers & Limites Consistentes (`src/utils/processingLimits.ts`):** descompactação `.zip`/decodificação de XMLs NF-e e parsing de extratos OFX/CSV fora da thread principal, com limites de quantidade, tamanho individual/total, timeout e isolamento de arquivos corrompidos.
- **Segurança & CSP (`vercel.json`):** `Content-Security-Policy` estrito (`script-src 'self'`, `worker-src 'self'`, `connect-src 'self' blob:`, `object-src 'none'`, `frame-ancestors 'none'`).
- **Telemetria Privada (`src/utils/analytics.ts`):** exatamente 5 eventos categóricos anônimos (`tool_open`, `calculation_complete`, `file_import_success`, `export_download`, `tool_error`) validados por *allowlist* estrita de enums em tempo de compilação e execução — sem texto livre, valores financeiros ou nomes de arquivos, documentados integralmente na [Política de Privacidade](/privacidade).
- **SEO Unificado & Conteúdo por Intenção (`src/data/seoCatalog.json`, `src/data/seoGuides.json` + `scripts/postbuild-seo.mjs`):** fonte única para UI e HTML estático por rota (`canonical`, `og:image`, `WebApplication`, `Article`, `BreadcrumbList`, `FAQPage`, `404.html`), **16 guias práticos** (incluindo 4 guias de Juros Compostos & Renda Fixa) conferidos contra o motor de cálculo e `sitemap.xml` com **36 URLs**.
- **Testes Automatizados:** **189 testes** em **16 arquivos** via Vitest + jsdom (executados também no GitHub Actions CI), cobrindo precisão monetária, competências históricas (Jan–Abr vs Mai–Dez/2025 e 2026), validação estrita de datas, FGTS/Saque-Aniversário, reconciliação de faixas INSS, CLT vs PJ, Reforma Tributária (tabelas literais `2029–2033` — `360/360` células conferidas contra LC 214/2025, LC 227/2026 e Res. CGSN 199/2026 — redistribuição legal da 5ª faixa, soma 100% nas 144 faixas, 6ª faixa 2029–2033, jan–fev/2027, RBAA, status regulatório granular, sublimite R$ 3,6M, limite R$ 4,8M, B2C, créditos), segurança (allowlist analytics, fórmula CSV/XLSX), integração ponta a ponta (XML → `.xlsx` 6 abas) e sincronização editorial/SEO.

## Fontes oficiais e limitações conhecidas

- **Fontes primárias utilizadas:** CLT (Decreto-Lei nº 5.452/1943), Lei nº 8.036/1990 (FGTS e Art. 20-A Saque-Aniversário), Lei nº 12.506/2011 (Aviso Prévio), Lei nº 14.848/2024, MP nº 1.294/2025 / Lei nº 15.191/2025, Lei nº 15.270/2025 (IRRF 2026 e dividendos), Portarias Interministeriais MPS/MF nº 6/2025 e nº 13/2026, LC nº 123/2006 (Simples Nacional), EC nº 132/2023, LC nº 214/2025, LC nº 227/2026, Resoluções CGSN nº 196/2026 e nº 199/2026 (DOU Extra 22/12/2026), Ato Conjunto RFB/CGIBS nº 15/2026 (DOU Extra 15/12/2026), Cartilhas RFB e Comunicado Conjunto RFB/CGIBS de 23–24/12/2026 (ADIs 8.053/8.071 STF).
- **Limitações declaradas:** simulações educativas que não substituem conferência contábil, jurídica ou de departamento pessoal. Alíquota plena do IBS em 2033 (16,0% editável) e eventuais revisões legislativas futuras para `2029–2033` mantêm esses períodos como `INDETERMINADO` para recomendação definitiva (mesmo com as 360 células vigentes já conferidas literalmente); em `2030` Anexo III (`5ª faixa > 14,92537%`), os coeficientes literais da LC nº 227/2026 somam `99,99%` por arredondamento legislativo; Imposto Seletivo (IS), MEI e regimes específicos não integram a projeção base da Reforma.

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # executa os 189 testes Vitest (16 arquivos)
npm run build    # build + geração de HTMLs SEO, 404.html, JSON-LD, sitemap.xml e robots.txt
```

## Licença

Distribuído sob a licença MIT — veja [LICENSE](./LICENSE).
