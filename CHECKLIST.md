# CHECKLIST.md — Auditoria Adversarial de QA, UX/UI e Coerência (Utilia)

> Referência viva para validar cada tela, controle interativo, cálculo e regra de layout antes de publicar alterações no **useutilia** (`https://useutilia.com.br`).
> Alinhado ao [PRODUCT.md](./PRODUCT.md).

---

## 1. Contradições entre Controle, Texto e Resultado
- [ ] Todos os botões de preset/atalho (ex.: CDI/SELIC em Juros Compostos, presets da Reforma, exemplos) refletem visualmente o estado selecionado (`aria-pressed` + highlight consistente) e perdem o highlight se o usuário editar o valor manualmente.
- [ ] Alternar toggles/checkboxes (ex.: *Incluir canceladas* no XML NF-e, *Ocultar descrições originais* no LimpaExtrato, *Já recebi o 13º* na Rescisão, *Descontar IR / IPCA* em Juros) atualiza **todos** os banners, subtítulos, badges e resumos copiáveis — nenhum texto estático pode contradizer a seleção ativa.
- [ ] Alertas críticos do formulário (ex.: 13º em dezembro na Rescisão, projeção `12×` vs. `RBA real`, sublimite/teto do Simples, chave Pix inválida no Recibo, data implausível) aparecem também no **painel principal de resultado** e nos **cards de hub** correspondentes.
- [ ] Nenhum botão de ação principal (*Baixar PDF*, *Exportar Excel/CSV*, *Enviar*) permanece ativo/verde quando os dados são inválidos ou vazios sem explicação clara junto ao botão.

## 2. Vazamento de Privacidade e Estado Escondido
- [ ] Com toggle de ocultação ligado (ex.: ocultar descrições originais no LimpaExtrato), nenhum dado bruto/ID permanece no DOM, `title`, `aria-label` ou tooltips de hover.
- [ ] `PrivacidadePage` descreve com precisão o código real: execução local dos arquivos/cálculos (zero upload), uso de hospedagem estática + Vercel Web Analytics (sem cookies persistentes), e lista fiel de chaves salvas em `localStorage`/`sessionStorage` com botão funcional de limpeza.
- [ ] Nenhuma página afirma *"não possui servidor"* ou *"tudo é descartado ao fechar"* contradizendo analytics/hospedagem ou preferências locais persistentes.

## 3. Coerência de Cálculos, Rótulos e Datas
- [ ] Casos extremos testados: vazio (`""`), zero (`0`), negativo (`-10`), valores altos (`400.000`, milhões), e datas críticas (`20/12`, `26/12`, `31/12`, `01/01`).
- [ ] Sem arredondamento enganoso em percentuais (ex.: `2,5%` nunca vira `3%`); uso de vírgula decimal em pt-BR em todos os textos e tabelas.
- [ ] `"p.p."` usado **exclusivamente** para diferença real em pontos percentuais (ex.: `5% − 2,5% = +2,5 p.p.`), nunca como texto fixo (`−15 p.p.`) quando limitado a um piso.
- [ ] Datas de vigência consistentes entre introdução, lógica, tabelas, guias e SEO (ex.: Reforma Tributária CBS/IBS efetiva a partir de **mar/2027 — `01/03/2027`**).
- [ ] Projeção anual (`mensal × 12`) claramente distinguida de acumulado real (`RBA`) em todos os selos e alertas.

## 4. Navegação, Estados de Filtro e Busca
- [ ] Filtros por categoria (Home e `/guias`) e botão *"Mostrar todos"* deixam **apenas** a pill ativa destacada (`aria-pressed="true"`).
- [ ] Breadcrumbs têm todos os níveis intermediários clicáveis levando ao hub/seção correta, em sincronia com o schema `BreadcrumbList`.
- [ ] Ferramentas relacionadas e guias relacionados fazem sentido temático (sem links desconexos ou empurrando artigo único fora de tema).
- [ ] Busca rápida (`Ctrl+K`) funciona a partir da Home, de uma ferramenta e de um guia, com ranking coerente (`Ferramenta > Hub > Guia`), navegação por teclado (`↑`/`↓`/`Enter`/`Esc`) e suporte a sinônimos.

## 5. Legibilidade, Layout e Posicionamento de Referências
- [ ] Resultado principal visível acima da dobra em desktop **`1280×800`** (sem banners gigantes ou seções intermediárias empurrando o cálculo para baixo).
- [ ] Valores monetários grandes não quebram em duas linhas (`whitespace-nowrap` + tamanho responsivo).
- [ ] Textos secundários e botões desabilitados mantêm contraste legível (sem `slate-400`/`slate-500` apagados sobre fundo claro ou escuro), e botões desabilitados explicam o motivo visivelmente (não só em `title`).
- [ ] **Fontes oficiais, referências legais, notas de atualização/modificação e botão de erro** ficam posicionados **ao final da página** (abaixo da ferramenta/guia), nunca interrompendo o fluxo principal acima ou no meio do formulário.
- [ ] Validar explicitamente em **`360px` reais** quando o navegador suportar; se o webview embutido não emular `360px`, registrar essa limitação no relatório.

## 6. Regras de Integridade de Cálculo e Legislação

Toda alteração futura nas calculadoras ou tabelas tributárias **deve** respeitar estas 4 travas permanentes:

1. **Sem fallback silencioso:** nunca mapear um ano/regra ausente para outro ano sem aviso explícito e bloqueio de conclusão (usar `switch` exaustivo com `never` check ou lançar erro explícito).
2. **Dado crítico ausente = `INDETERMINADO`:** campos que definem enquadramento ou elegibilidade (como RBAA do ano anterior para empresas já ativas, mês do excesso ou alíquota externa após sublimite) não podem ser ignorados para gerar recomendação definitiva (`isConclusive` deve ser `false`).
3. **Aviso exige caminho de cálculo real:** é proibido adicionar apenas um alerta textual para uma regra excepcional (como jan–fev/2027) se o motor continuar aplicando a fórmula padrão.
4. **Fonte oficial obrigatória:** toda alteração de alíquota, teto ou tabela precisa citar a norma/resolução oficial e atualizar o teste unitário correspondente no mesmo commit.

---

## 7. Validação Técnica Pré-Entrega
- [ ] `npx tsc -b` sem erros.
- [ ] `npx vitest run --pool=threads --maxWorkers=1` passando 100% (com testes novos para cada bug de lógica/ranking corrigido).
- [ ] `npm run build` (incl. `postbuild-seo.mjs`) passando sem erros.
- [ ] Conferência interativa no navegador em `vite preview` cobrindo Home, Hubs, as 10 ferramentas, Guias e páginas institucionais.
