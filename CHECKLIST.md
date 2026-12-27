# CHECKLIST.md — Controle de Qualidade e Auditoria Contínua (Utilia)

> Instrumento operacional de auditoria e desenvolvimento contínuo do **Utilia** (`https://useutilia.com.br`), complementar ao [PRODUCT.md](./PRODUCT.md).
> **Este arquivo é um registro vivo** — não deve ser marcado integralmente como concluído sem evidência real e atualizada.
>
> **Legenda de estados:**
> - `[x]` Verificado e aprovado, com evidência suficiente registrada e data.
> - `[ ]` Pendente de verificação (ou sem evidência recente suficiente).
> - `[!]` Problema identificado ou correção necessária.
> - `[-]` Não aplicável (com justificativa).
>
> Última revisão integral: **27/12/2026** (branch `fix/auditoria-tabelas-2029-2033`).

---

## 1. Verificação dedicada — Reforma Tributária e Simples Nacional

### 1.1 Validação Matemática (consistência aritmética e precisão)
- [x] `SimplesTablePeriod` cobre individualmente `2026` a `2033` com `switch` exaustivo + `assertNever` (sem redirecionar `2029–2032` para `2033`). *Verificação (27/12/2026):* `reformaTributaria.ts` + `reformaTributaria.test.ts`.
- [x] Fechamento aritmético exato de **100%** nas **144 faixas** (`8 anos × 3 anexos × 6 faixas`) e `subnationalShare === 0` nas 18 linhas de `2033`. *Verificação (27/12/2026):* `reformaTributaria.test.ts` + `reformaTabelas2029_2033.test.ts`.
- [x] `buildTransitionYearTables()` removido e substituído por tabelas literais explícitas (`SIMPLES_BRACKETS_2029`..`2033`), sem proporcionalização nem clonagem. *Verificação (27/12/2026):* `reformaTributaria.ts`.
- [x] Fórmulas de **redistribuição da 5ª faixa** testadas com valores reais e nos limites exatos (`Anexo III`: `RBT12 = 2.068.274` vs `2.068.275`, `3.600.000` dentro e fora do sublimite; `Anexo V`: `3.600.000` com `AE = 21,275%` e `AE = 22,00%`), além do teto IBS na 6ª faixa de `2033` (Caso A via `row5.ibsShare`). *Verificação (27/12/2026):* `reformaTabelas2029_2033.test.ts`.
- [x] `buildMarginSensitivity` mantém fração decimal pt-BR (`2,5%`), `deltaPp` real e microcopy de teto `100%`.

### 1.2 Validação Normativa (conferência célula a célula contra fontes primárias)
- [x] **360/360 células** (`2029–2033` × Anexos I, III e V × 6 faixas × CBS/IBS/Subnacional/Não-consumo) conferidas literalmente em `27/12/2026` contra: **LC nº 214/2025 Anexo XVIII** (Planalto), **LC nº 227/2026 Anexo XX** (Senado) e **Res. CGSN nº 199/2026 Art. 3º** (DOU Extra 22/12/2026). **148 divergências reais** (`74 CBS` + `74 IBS`) e **15 semânticas** (`subnationalShare` em `2033`) corrigidas e cobertas por testes independentes (`reformaTabelas2029_2033.test.ts`).
- [x] **2027–2028:** Anexo V 1ª faixa = CBS `16,96%`, IBS `0,19%`, ISS `14,00%`, IRPJ `25,00%`, CSLL `15,00%`, CPP `28,85%`; Anexo III faixas 3 e 4 corrigidas para `16,41%` (LC nº 227/2026); 6ª faixa ajustada em −0,10 p.p. (`18,90% / 32,90% / 30,40%`).
- [x] **2029–2033 — 6ª faixa e Anexo V 1ª faixa 2033:** `19,00% / 33,00% / 30,50%` e `CBS 17,15% / IBS 14,00%` preservados e confirmados literalmente.
- [x] **Arredondamento legislativo documentado:** em `2030` Anexo III (`5ª faixa > 14,92537%`), os coeficientes literais da LC nº 227/2026 somam **`99,99%`** (`5,46 + 4,78 + 21,31 + 59,29 + 9,15`).
- [x] **Jan–fev/2027 (Comunicado Conjunto RFB/CGIBS de 24/12/2026 + Ato Conjunto nº 15/2026):** Simples puro dispensado de destaque até `28/02/2027`, Híbrido em teste sem cobrança (Ato nº 4/2026), Regime regular inicia CBS/IBS em `01/03/2027`, e Ato Conjunto nº 15/2026 (Decreto nº 12.955/2026 e Res. CGIBS nº 6/2026) não altera o DAS. Mantido como `INDETERMINADO` (`isConclusive = false`).
- [x] **RBAA obrigatória e `regulatoryBreakdown` (6 dimensões):** preservados e testados.
- [ ] **Ajuste normativo pós-acordo STF:** acompanhar republicação/ajuste do **Ato Conjunto RFB/CGIBS nº 15/2026** (que ainda cita *"janeiro a outubro de 2027"* — item 5 do Comunicado de 24/12/2026) e harmonização de `jan–fev/2027` com as Res. CGSN nº 196/199.
- [ ] **Alíquotas finais do IBS (2029–2033):** acompanhar resoluções futuras do Senado, leis estaduais/municipais e novas resoluções do CGSN antes da vigência efetiva de cada ano.

---

## 2. Funcionalidades e demais regras de negócio

- [x] Catálogo unificado em 3 categorias (`Fiscal & Empresas`, `Trabalhista`, `Dia a Dia & PDF`) alinhado aos 3 hubs (`/para-empresas`, `/para-trabalhadores`, `/dia-a-dia`).
- [x] Presets de taxa em `JurosCompostosPage` refletem estado ativo (`aria-pressed` + highlight verde), e *LCI/LCA* desmarca IR automaticamente; *Meta Inversa* exibe mensagem própria ao zerar meta.
- [x] `FeriasCltPage` restaura `30 dias` ao desmarcar *Vender 10 dias* e explica combinação com *Férias em dobro*.
- [x] Alerta de 13º em dezembro (saída ≥ `20/12`) aparece no formulário, no card escuro de resultado de `RescisaoCltPage` e como checkbox reversível no widget do Hub Trabalhadores.
- [x] Banner de exemplo em `XmlNfePage` muda dinamicamente ao alternar *Incluir canceladas nos totais*.
- [x] `GeradorReciboPage` inicia sem erros vermelhos prematuros e bloqueia *Baixar PDF* / *Copiar resumo* quando obrigatórios faltam ou a chave Pix é inválida.
- [x] `PdfPrivadoPage` rejeita intervalos inválidos, invertidos (`3-1`) e vírgulas vazias (`1,,2`) em `parsePageRanges`.
- [x] `ContatoPage` mantém envio desabilitado com texto explicativo quando vazio ou com template `?assunto=revisao-calculo` não alterado.
- [x] `taxConfigs.ts` versiona `Jan–Abr/2025`, `Mai–Dez/2025` e `Jan–Dez/2026`, sinalizando explicitamente indisponibilidade/estimativa fora do cadastro.
- [ ] Revisão jurídica externa independente dos cálculos de **Rescisão CLT** (médias/adicionais/convenções coletivas) e **CLT vs PJ** (regras municipais de ISS/CNAE).
- [ ] Publicação e cadastro das tabelas oficiais de **2027** (INSS, IRRF, salário mínimo, Seguro-Desemprego).
- [ ] Cobertura de **Imposto Seletivo (IS)** e regimes específicos na Reforma Tributária (hoje declarados como fora do escopo).

---

## 3. Cobertura e qualidade dos testes

- [x] Os 2 testes que falhavam no CI foram corrigidos (`auditEvolution2026.test.ts`: `readingMinutes: 4` em `quanto-rende-1000-e-10000-reais`; `calculosAuditEdgeCases.test.ts`: separação entre RBAA ausente e dados completos em `2033`).
- [x] Suíte completa aprovada em `27/12/2026`: **189/189 testes** em **16/16 arquivos** (incl. `360/360` células literais de `2029–2033` e redistribuição legal da 5ª faixa), verificação de tipos, `vite build`, `postbuild-seo.mjs` (36 URLs) e `npm audit` (0 vulnerabilidades).
- [ ] Testes E2E automatizados no navegador (ex.: Playwright) cobrindo fluxos críticos em desktop e `360px`.

---

## 4. Segurança, dependências e privacidade

- [x] Dependência legada `xlsx@0.18.5` removida (substituída por `src/utils/xlsxWriter.ts` nativo sobre `fflate`).
- [x] Cabeçalhos de segurança configurados em `vercel.json` (`CSP` estrito `script-src 'self'`, `worker-src 'self'`, `connect-src 'self' blob:`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`).
- [x] Limites consistentes de tamanho/quantidade/timeout em `src/utils/processingLimits.ts` (XML/ZIP, OFX/CSV, PDF e imagens).
- [x] Arquivo `LICENSE` presente na raiz do repositório.
- [x] Com *Mostrar texto original (IDs do banco)* desligado em `LimpaExtratoPage`, nenhum dado bruto/ID permanece no DOM nem em atributo `title`/`aria-label`.
- [x] `src/utils/analytics.ts` restringe telemetria aos 5 eventos categóricos por *allowlist* estrita.
- [x] Chaves reais de armazenamento local inventariadas e limpas pelo botão de `/privacidade`: `utilia_favorites_v1`, `utilia_recents_v1`, `LIMPAEXTRATO_RULES_KEY`, `RECIBO_PREFS_KEY`, `REFORMA_SCENARIOS_KEY` (`localStorage`) e `CHUNK_RELOAD_KEY` (`sessionStorage`).
- [ ] Validar cabeçalhos HTTP de resposta em produção (`https://useutilia.com.br`) após cada mudança em `vercel.json`.
- [ ] Ao ativar `ADSENSE_ENABLED = true` (`src/data/siteConfig.ts`), revisar CSP, banner/consentimento LGPD e política de privacidade.

---

## 5. SEO, UX, performance e responsividade

- [x] `scripts/postbuild-seo.mjs` gera `canonical`, `og:image`, `JSON-LD` e HTML estático para Home, 10 ferramentas, **16 guias**, 9 páginas e `sitemap.xml` (**36 URLs**).
- [x] Guias relacionados priorizam a mesma categoria do artigo atual (`src/data/seoGuides.ts`).
- [x] Overflow de valores extremos (`R$ 999.999.999`) corrigido em `ReformaTributariaPage` e `JurosCompostosPage` com `formatCompactCurrency.ts`.
- [x] Cabeçalho desktop enxuto (`[Ferramentas ⌄] [Guias] | [Buscar Ctrl+K]`) e mobile `360×800` sem corte no botão `Menu`.
- [x] Fontes oficiais, metodologia e `CalculationFeedbackBar` ao final da página nas 10 ferramentas.
- [x] `React.lazy`, índice leve `seoGuidesIndex.ts`, fonte `Inter` auto-hospedada (`@fontsource/inter`) e Web Workers.
- [!] Busca `Ctrl+K` ao pesquisar `"trabalhadores"` retorna apenas o Hub `/para-trabalhadores` e não lista as 4 ferramentas trabalhistas individuais.
- [!] Na barra horizontal `PERFIS:` de `ReformaTributariaPage` em `360×800`, o botão *Comércio Varejista* fica parcialmente cortado sem indicação visual de scroll.
- [ ] Criar guias exclusivos (conforme demanda orgânica) para **Férias CLT**, **13º Salário**, **PDF Privado** e **Gerador de Recibo**.
- [ ] Auditoria completa com leitor de tela (NVDA/VoiceOver), contraste WCAG AA automatizado, dispositivos físicos reais e Core Web Vitals em produção.

---

## 6. Regras de Integridade de Cálculo e Legislação

Toda alteração futura nas calculadoras ou tabelas tributárias **deve** respeitar estas 4 travas permanentes:

1. **Sem fallback silencioso:** nunca mapear um ano/regra ausente para outro ano sem aviso explícito e bloqueio de conclusão (`switch` exaustivo + `assertNever`).
2. **Dado crítico ausente = `INDETERMINADO`:** campos que definem enquadramento ou elegibilidade (RBAA do ano anterior, mês do excesso, alíquota externa após sublimite) não podem ser ignorados para gerar recomendação definitiva (`isConclusive = false`).
3. **Aviso exige caminho de cálculo real:** proibido adicionar apenas alerta textual para regra excepcional (como `jan–fev/2027`) enquanto o motor aplica a fórmula padrão.
4. **Fonte oficial obrigatória:** toda alteração de alíquota, teto ou tabela precisa citar a norma/resolução oficial e atualizar o teste unitário correspondente no mesmo commit.

---

## 7. Documentação e CI/CD

- [x] `PRODUCT.md`, `CHECKLIST.md` e `README.md` sincronizados na branch `fix/auditoria-simples-ci-docs-2026`.
- [x] Workflow `.github/workflows/ci.yml` e Dependabot agrupado (`.github/dependabot.yml`) configurados.
- [ ] Confirmar execução verde do CI no GitHub após push da branch `fix/auditoria-simples-ci-docs-2026` e merge em `main`.
