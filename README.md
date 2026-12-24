# Utilia

Hub gratuito e **100% client-side** de ferramentas financeiras, tributárias e de documentos para o Brasil. Todos os arquivos e cálculos rodam localmente na memória do navegador (incluindo Web Workers dedicados para lotes pesados), sem envio de dados para servidores — reforçado tecnicamente por `Content-Security-Policy` restritivo (`script-src 'self'`, `worker-src 'self'`, `connect-src 'self' blob:`).

🌐 **Site em produção:** https://useutilia.com.br  
📘 **Metodologia e registro de atualizações:** https://useutilia.com.br/metodologia

## Ferramentas incluídas (10 ferramentas + 3 hubs por público)

### Reforma 2027 & Fiscal
- **Simulador Reforma Tributária 2027** (`/ferramentas/reforma-tributaria`) — Projeção 2026–2033 com **CBS de referência de 10,5%**, **CBS efetiva de 10,4% em 2027–2028** e **IBS inicial de 0,1%** (Cartilha RFB 18/12/2026 e LC nº 214/2025), presets por CNAE, comparação de regimes/margens, cenários salvos localmente e exportação Excel/PDF.
- **XML de NF-e para Excel** (`/ferramentas/xml-nfe-excel`) — Extrai lotes de NF-e/NFC-e (`.xml` e `.zip` em Web Worker com defesa anti zip-bomb), filtros por CFOP/NCM/CST e planilha `.xlsx` com **6 abas** (`Notas Fiscais`, `Itens das Notas`, `Por Fornecedor`, `Por CFOP`, `Resumo Mensal` e `Auditoria Fiscal`), incluindo tags **CBS/IBS** (NT 2025.002).
- **CLT vs PJ & Salário Líquido** (`/ferramentas/clt-vs-pj`) — Comparador anualizado (tabelas versionadas `2025`/`2026`, Simples Nacional Anexo III/V/Fator R, MEI, Lucro Presumido), ponto de equilíbrio e calculadora **"Qual proposta PJ pedir?"**.
- **LimpaExtrato** (`/ferramentas/limpa-extrato`) — Converte e categoriza extratos bancários OFX (SGML/ISO-8859-1 e XML), OFC e CSV em Web Worker para Excel (`.xlsx`) e CSV BR protegido contra *formula injection*, com regras locais personalizadas e organizador financeiro local.

### Trabalhista, Finanças & Documentos PDF
- **Calculadora de Rescisão CLT** (`/ferramentas/rescisao-clt`) — Verbas rescisórias com seleção automática da tabela tributária (`2025`/`2026`) pela data de desligamento, aviso prévio proporcional (Lei 12.506/2011), comparador de datas, FGTS (40%/20%) e estimativa de Seguro-Desemprego.
- **Calculadora de Férias CLT** (`/ferramentas/ferias-clt`) — 1/3 constitucional, venda de 10 dias (abono pecuniário isento), adiantamento do 13º, calendário de períodos aquisitivo/concessivo e descontos oficiais.
- **Calculadora de 13º Salário** (`/ferramentas/decimo-terceiro`) — 1ª e 2ª parcelas líquidas (integral ou proporcional) com tributação exclusiva e calendário legal.
- **Simulador de Juros Compostos** (`/ferramentas/juros-compostos`) — Taxa equivalente composta, IR regressivo (Lei 11.033/2004), ganho real (IPCA) e modo Meta Inversa líquida.
- **PDF Privado** (`/ferramentas/pdf-privado`) — Juntar, dividir, rotacionar páginas e converter imagens (JPG/PNG/WebP) em PDF localmente via `pdf-lib`.
- **Gerador de Recibo em PDF** (`/ferramentas/gerador-recibo-pdf`) — Recibos e cobranças com QR Code Pix validado (EMVCo), 1 ou 2 vias A4, valor por extenso e validação de CPF/CNPJ.

## Arquitetura, Precisão e Engenharia

- **Stack:** React 19 + TypeScript + Vite 8 (Rolldown) + Tailwind CSS v4 (`React.lazy` code-splitting por rota)
- **Tabelas Tributárias por Vigência (`src/utils/tributario/taxConfigs.ts`):** estrutura `TaxYearConfig` / `TAX_CONFIGS` (`2025` e `2026`, pronta para `2027`), aplicando automaticamente as faixas da data de referência em cálculos históricos.
- **Precisão Monetária (`src/utils/tributario/money.ts`):** aritmética em centavos inteiros e soma exata em pontos-base no INSS progressivo com truncamento final de 2 casas (padrão eSocial/RFB: teto oficial `R$ 988,09` em 2026 e `R$ 951,63` em 2025).
- **Web Workers & Limites Consistentes (`src/utils/processingLimits.ts`):** descompactação `.zip`/decodificação de XMLs NF-e e parsing de extratos OFX/CSV fora da thread principal, com limites de quantidade, tamanho individual/total, tempo máximo (timeout) e isolamento de arquivos corrompidos.
- **Segurança & CSP (`vercel.json`):** `Content-Security-Policy` estrito (`script-src 'self'`, `worker-src 'self'`, `connect-src 'self' blob:`, `object-src 'none'`, `frame-ancestors 'none'`), compatível com Vercel Web Analytics em mesma origem (`/_vercel/insights/*`).
- **SEO Unificado & Conteúdo por Intenção (`src/data/seoCatalog.json`, `src/data/seoGuides.json` + `scripts/postbuild-seo.mjs`):** fonte única para UI e HTML estático por rota (`canonical`, `og:image`, `WebApplication`, `Article`, `BreadcrumbList`, `FAQPage`, `404.html`), 12 guias práticos em `/guias/:slug` e `sitemap.xml` com 32 URLs.
- **Telemetria Privada (`src/utils/analytics.ts`):** eventos anônimos via Vercel Web Analytics (`tool_open`, `calculation_complete`, `file_import_success`, `export_download`, `tool_error`) com allowlist estrita que impede envio de valores financeiros ou nomes/conteúdos de arquivos.
- **Testes Automatizados:** **106 testes** em 13 arquivos via Vitest + jsdom (executados também no GitHub Actions CI), cobrindo 3 níveis: unitário/precisão monetária, fronteiras de faixas/limites, integração ponta a ponta (XML → `.xlsx` com 6 abas), auditoria matemática independente (oráculo `BigInt`), regressão e auditoria de SEO/analytics.

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # executa os 106 testes Vitest
npm run build    # build + geração de HTMLs SEO, 404.html, JSON-LD, sitemap.xml e robots.txt
```

## Licença

Distribuído sob a licença MIT — veja [LICENSE](./LICENSE).
