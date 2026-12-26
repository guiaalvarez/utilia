# PRODUCT.md — Utilia (useutilia.com.br)

> Este documento reúne duas camadas:
> - **Parte 1 — Norte e Regras do Produto:** diretrizes para decidir o que manter, simplificar ou cortar.
> - **Parte 2 — Estado Atual e Diagnóstico:** fotografia do que já existe no código e foi observado em desktop (`1280×800`), na branch `audit/quinta-rodada-simples-2026` (24–26/12/2026).
>
> Itens marcados com **[a confirmar em 360px]** ainda precisam ser verificados em largura mobile real (a janela do navegador embutido manteve renderização desktop ~1280px).

---

# Parte 1 — Norte e Regras do Produto

## 1. Visão Geral
A **Utilia** (`useutilia.com.br`) é um hub de ferramentas e utilitários gratuitos que rodam **100% no navegador (client-side)**, sem exigir cadastro ou login. O objetivo é resolver problemas rápidos (conversões, cálculos, formatações) com fricção mínima e gerar receita via anúncios (AdSense) e tráfego orgânico (SEO).

## 2. Público-Alvo e Uso
- Pessoas que pesquisam uma tarefa específica no Google (ex.: *"converter extrato"*, *"calcular rescisão"*), entram, resolvem o problema em poucos segundos e saem — ou descobrem outra ferramenta útil no site.
- Maioria do acesso provavelmente virá de **celular (mobile-first)** e busca rápida no desktop.

## 3. Regras de Ouro de UX/UI (Inegociáveis)
- **Utilidade acima da dobra:** A ferramenta principal deve aparecer imediatamente ao abrir a página, sem banners gigantes ou textos longos empurrando os botões para baixo.
- **Zero fricção:** Sem login, sem modais/pop-ups bloqueando a tela, feedback imediato ao clicar ou colar dados.
- **Consistência visual:** Todas as ferramentas seguem o mesmo padrão de layout, botões, cores e tipografia (estilo limpo, confiável e direto ao ponto).

## 4. Arquitetura e Navegação
- **Home:** Barra de busca rápida + ferramentas agrupadas por categoria clara (nada de listas soltas sem ordem).
- **Páginas de Ferramenta:**
  1. Título claro (`H1`) + subtítulo de **1 linha** explicando o que ela faz.
  2. A ferramenta interativa.
  3. Links para **2–3 ferramentas relacionadas**.
  4. Bloco de conteúdo SEO/FAQ **abaixo** da ferramenta (para ranquear no Google sem atrapalhar quem só quer usar).

## 5. Diretrizes de Monetização e SEO
- **Espaços para anúncios:** Prever áreas reservadas (ex.: abaixo da ferramenta ou lateral no desktop) com altura definida para evitar pulos de layout (CLS) quando o anúncio carregar — **nunca** perto da área de envio (dropzone) nem do botão de baixar.
- **SEO técnico:** Cada ferramenta em sua própria URL amigável, com `title` e `meta description` únicos focados no termo que o usuário busca no Google.
- **Performance:** Manter carregamento leve e evitar bibliotecas pesadas desnecessárias.

## 6. Regra de Corte (Como lidar com novas ideias)
- Antes de adicionar ou manter uma ferramenta, perguntar: *"Alguém pesquisa isso toda semana no Google ou precisa repetir essa tarefa todo mês?"* Se for algo muito genérico ou redundante com outra ferramenta do site, simplificar ou remover da navegação principal.

---

# Parte 2 — Estado Atual e Diagnóstico

## 7. Como o projeto está implementado hoje
- **Stack:** React 19, TypeScript, Vite, Tailwind 4, React Router, deploy na Vercel.
- **Operação:** marca operada por "Utilia Soluções Digitais".
- **Monetização:** AdSense preparado mas desligado (`ADSENSE_ENABLED = false` em `src/data/siteConfig.ts`).
- **Fonte única do catálogo:** `src/data/seoCatalog.json` (consumida por `tools.ts`, menu, busca, SEO e `scripts/postbuild-seo.mjs`).
- **Carregamento:** páginas com `React.lazy` + retry; título da aba definido imediatamente na troca de rota.

## 8. Mapa de rotas

| Rota | Conteúdo |
|---|---|
| `/` | Home: título, atalhos "Quero…", busca/filtros, catálogo, favoritos/recentes, FAQ |
| `/para-empresas` · `/para-trabalhadores` · `/dia-a-dia` | Hubs por público (`AudienceHubPage`), cada um com um widget de diagnóstico |
| `/ferramentas/<id>` (10 rotas) | As ferramentas (tabela abaixo) |
| `/guias` · `/guias/:slug` | Índice e artigos (12) |
| `/sobre` · `/metodologia` · `/privacidade` · `/termos` · `/contato` | Institucionais |
| `*` | 404 |

## 9. Ferramentas agrupadas por categoria

Categorias do catálogo (`ToolCategory`) e hub de público primário (`TOOL_PRIMARY_HUB`):

### 9.1 Reforma 2027 — 1 ferramenta
| Ferramenta | O que faz | Hub |
|---|---|---|
| **Simulador Reforma Tributária 2027** (`reforma-tributaria`) | Duas abas: (a) transição CBS/IBS 2026–2033 por regime, setor e CNAE, com comparativo multicliente e exportação Excel/PDF; (b) Simples Nacional "Por Dentro × Híbrido", com RBT12/RBA/RBAA, período de apuração, início de atividade, tabelas 2026/2027/2028/2033 | Empresas |

### 9.2 Planilhas & Notas — 2 ferramentas
| Ferramenta | O que faz | Hub |
|---|---|---|
| **LimpaExtrato — OFX, OFC e CSV** (`limpa-extrato`) | Converte extratos bancários em Excel categorizado, com regras locais, recorrências, gráficos | Empresas (também listado em Dia a Dia) |
| **XML de NF-e para Excel** (`xml-nfe-excel`) | Lê XMLs e lotes `.zip`, audita inconsistências, CFOP/NCM/CST, CBS/IBS, exporta Excel | Empresas |

### 9.3 Trabalhista & Renda — 5 ferramentas
| Ferramenta | O que faz | Hub |
|---|---|---|
| **CLT vs PJ & Salário Líquido** (`clt-vs-pj`) | Compara CLT × PJ, proposta ideal, ponto de equilíbrio, INSS/IRRF | Trabalhadores (também em Empresas) |
| **Calculadora de Rescisão CLT** (`rescisao-clt`) | Aviso, férias, 13º, FGTS, multa, seguro-desemprego | Trabalhadores |
| **Calculadora de Férias CLT** (`ferias-clt`) | 1/3, abono, prazos | Trabalhadores |
| **Calculadora de 13º Salário** (`decimo-terceiro`) | 1ª e 2ª parcelas líquidas | Trabalhadores |
| **Simulador de Juros Compostos** (`juros-compostos`) | Projeção com IR regressivo, IPCA e meta inversa | Dia a Dia |

### 9.4 Documentos PDF — 2 ferramentas
| Ferramenta | O que faz | Hub |
|---|---|---|
| **PDF Privado** (`pdf-privado`) | Juntar, dividir, rotacionar, fotos → PDF | Dia a Dia |
| **Gerador de Recibo em PDF** (`gerador-recibo-pdf`) | Recibo/cobrança com QR Pix, 1 ou 2 vias | Dia a Dia (também em Empresas) |

### 9.5 Guias (12) e componentes compartilhados
- **Guias:** Rescisão & Trabalhista (4), Extratos OFX & CSV (3), XML NF-e & Fiscal (3), Reforma 2027 & PJ (2).
- **Componentes compartilhados:** `ToolHeader`, `ToolGuide`, `ToolFaq`, `RelatedTools`, `PageToc`, `StickyResultBar`, `CurrencyInput`, `CalculationFeedbackBar`, `AdSlot`, `Layout` (cabeçalho/mega-menu/busca Ctrl+K/rodapé).
- **Widgets de hub:** `EmpresasDiagnosticoWidget`, `TrabalhistaCompletaWidget`, `DiaADiaResumoWidget`.

## 10. Públicos atendidos hoje (inferido do código e dos textos)

| Público | Quem parece ser | Ferramentas que o atendem | Intenção típica |
|---|---|---|---|
| **Profissionais e pequenas empresas** (hub Empresas) | Contador, analista fiscal/financeiro, dono de ME/EPP | Reforma, XML NF-e, LimpaExtrato | Trabalho recorrente com volume (lotes de XML, extratos de clientes); exporta para Excel/PDF e "manda para o contador" |
| **Trabalhadores CLT/PJ** (hub Trabalhadores) | Pessoa física decidindo proposta, demitida ou planejando férias/13º | CLT vs PJ, Rescisão, Férias, 13º | Consulta pontual e emocional; alto volume de busca orgânica |
| **Pessoa física no dia a dia** (hub Dia a Dia) | Qualquer pessoa | Juros Compostos, PDF Privado, Recibo | Tarefa avulsa, utilitária |

## 11. Onde o site atual está confuso, redundante ou desalinhado com a Parte 1

### 11.1 Dois eixos de organização concorrentes
O catálogo usa **4 categorias** (Reforma 2027, Planilhas & Notas, Trabalhista & Renda, Documentos PDF) e a navegação por perfil usa **3 hubs** (Empresas, Trabalhadores, Dia a Dia). Os dois eixos não se alinham:
- **Juros Compostos** está em "Trabalhista & Renda" mas no hub "Dia a Dia".
- **LimpaExtrato** e **Recibo** aparecem em **dois hubs**, e **CLT vs PJ** em Empresas e Trabalhadores, mas cada um tem um "hub primário" único para o breadcrumb.
- Os **guias** têm uma terceira taxonomia ("Reforma 2027 & PJ", "XML NF-e & Fiscal"…).

### 11.2 Categoria "Reforma 2027" com 1 ferramenta só, e atrelada a uma data
É a única categoria de item único, e o nome carrega um ano (vai envelhecer). Ao mesmo tempo é a ferramenta mais complexa e a que recebe atalho fixo no cabeçalho, enquanto as ferramentas de maior apelo orgânico (rescisão, férias, 13º) ficam dentro do dropdown.

### 11.3 A ferramenta mais densa empurra o resultado para baixo (fere "Utilidade acima da dobra")
`ReformaTributariaPage` (~2.750 linhas) concentra presets, busca de CNAE, 2 abas, comparativo de regimes, sensibilidade de margem, comparativo multicliente, simulação do Simples (RBT12, RBA, RBAA, mês do PA, mês do excesso, data de início de atividade, tabela por ano, horizonte, alíquota externa), exportação, checklist, guia e FAQ. Na 5ª rodada a aba do Simples ficou com **18 IDs de campo** (`simp-*`, vários condicionais) contra **11** na aba Transição (`ref-*`).
- **Confirmado visualmente em desktop (1280×800):** há 5 faixas empilhadas antes do resultado (cabeçalho, breadcrumb/H1/subtítulo de 3 linhas, barra `NESTA PÁGINA`, 5 presets e abas que quebram em 2 linhas), fazendo os 3 cards principais do painel escuro aparecerem cortados na borda inferior dos 800px.
- O cabeçalho **duplica o nome da ferramenta ativa** em duas pílulas verdes lado a lado (`Ferramentas • Simulador Reforma Tributária 2027` e o atalho fixo `Simulador Reforma Tributária 2027`).
- O preset `Profissão Regulamentada` trunca `"Contadores, Advogados..."`.
- **[a confirmar em 360px]** altura do formulário até o resultado no mobile real e overflow horizontal.

### 11.4 Nomes diferentes para a mesma coisa
`name`, `shortName` e `tagline` divergem entre catálogo, menu, cards e rótulos "Quero…". O nome "LimpaExtrato" não diz o que faz para quem não conhece (extrato → Excel).

### 11.5 Hubs têm widgets úteis, mas repetem a home abaixo deles
**Confirmado no código e visualmente em desktop:** os três widgets já calculam e exibem resultados úteis e sem cortes por si sós — **Empresas** (`Raio-X Fiscal 2027`), **Trabalhadores** (`Calculadora Trabalhista Completa`) e **Dia a Dia** (`Simulador Rápido`). A redundância é estrutural nos 3 hubs: topo com 4 atalhos *"O que você precisa fazer?"*, widget com os mesmos links de ação e, logo abaixo, `Ferramentas deste perfil` repetindo os cards grandes.

### 11.6 Promessa de privacidade e selos competem com o conteúdo
A mensagem "100% local / sem cadastro" e selos de status ("Tabelas 2026", "Novo • 2027", "Lê CBS/IBS") se espalham por cabeçalho, rodapé, selos, home e FAQ, disputando atenção com o título e a tarefa.

### 11.7 Cobertura desigual de guias (e guia fora de tema no Recibo)
Os 12 guias cobrem só 4 temas. **Férias, 13º, Juros Compostos, PDF Privado e Recibo não têm guia próprio.** No **Gerador de Recibo**, confirmado visualmente que sob *"Guias sobre este tema"* aparece **1 único guia fora de tema** (`CLT ou PJ em 2026: tabela por faixa salarial`).

### 11.8 Redundância no rodapé, no menu e na home
O rodapé repete o mega-menu; há dois caminhos para o catálogo (`Ferramentas (10)` e `Todas as ferramentas (Início)`); a home oferece três formas de filtrar os mesmos 10 itens (filtros por categoria, hubs por perfil e atalhos "Quero…").

### 11.9 Densidade e microtextos
Páginas de ferramenta empilham formulário, resultado, guia, FAQ, relacionadas, anúncio e aviso legal. Há alta concentração de classes pequenas/cinzas claros (`ReformaTributariaPage.tsx`: 132 `text-xs`, 23 `text-[11px]`, 3 `text-[10px]`, 10 `text-slate-500`, 8 `text-slate-400`; `Layout.tsx`: 25 `text-xs`, 10 `text-[11px]`, 3 `text-[10px]`, 13 `text-slate-500`). Em desktop a legibilidade sobre fundo claro é boa; o ponto mais discreto é o texto de premissas estimadas no painel escuro da aba Simples. No `GeradorReciboPage`, **Baixar PDF** e **Copiar resumo** estão coerentes (`disabled={!canGenerate}` + avisos âmbar claros). **[a confirmar em 360px]** overflow horizontal e altura total em mobile real.

### 11.10 Governança, branch e comunicação regulatória
- Autor/revisor dos guias aparece como marca ("Utilia"), por decisão de privacidade; o rodapé não traz CNPJ/responsável.
- A 5ª rodada do Simples Nacional está commitada na branch `audit/quinta-rodada-simples-2026`, **ainda não mesclada** na `main` (o site publicado reflete a `main`).
- A Reforma mistura regra vigente, transitória e projeção dependente de regulamentação (2033); o texto da home ainda não marca essa diferença com o mesmo cuidado do simulador.

## 12. Tensões de produto para guiar o próximo passo
1. Alinhar um único eixo claro de navegação (categorias × hubs × guias).
2. Enxugar a primeira dobra das páginas de ferramenta (especialmente Reforma Tributária: subtítulo de 1 linha, sem duplicar pílula no cabeçalho, sem `NESTA PÁGINA` empurrando o simulador).
3. Eliminar guias únicos fora de tema e redundâncias nos hubs/rodapé.
4. Padronizar nomes de ferramentas e remover selos/avisos repetidos.
5. Validar `360px` reais antes ou durante o redesign.
