# Utilia

Hub gratuito e **100% client-side** de ferramentas financeiras, tributárias e de documentos para o Brasil. Todos os arquivos e cálculos rodam localmente na memória do navegador, sem envio de dados para servidores — reforçado tecnicamente por `Content-Security-Policy` restritivo (`script-src 'self'`, `connect-src 'self' blob:`).

🌐 **Site em produção:** https://useutilia.com.br  
📘 **Metodologia e registro de atualizações:** https://useutilia.com.br/metodologia

## Ferramentas incluídas (10 ferramentas)

### Reforma 2027 & Fiscal
- **Simulador Reforma Tributária 2027** (`/ferramentas/reforma-tributaria`) — Projeção 2026–2033 com CBS oficial de 10,4% em 2027–2028 (Cartilha RFB 18/12/2026), IBS 0,1% inicial e estimativa editável 2033, decomposição por tributo, saldo credor, Split Payment e comparador Simples Nacional Híbrido (B2B).
- **XML de NF-e para Excel** (`/ferramentas/xml-nfe-excel`) — Extrai notas fiscais NF-e/NFC-e em lote com resumo tributário (incluindo novas tags **CBS/IBS** da NT 2025.002) e itens detalhados (NCM/CFOP).
- **CLT vs PJ & Salário Líquido 2026** (`/ferramentas/clt-vs-pj`) — Comparador anualizado (INSS 2026 Portaria Interministerial MPS/MF nº 13/2026, IRRF 2026 Lei nº 15.270/2025, Simples Nacional Anexo III/V/Fator R, MEI, Lucro Presumido) com ponto de equilíbrio.
- **LimpaExtrato** (`/ferramentas/limpa-extrato`) — Converte e categoriza extratos bancários OFX (SGML/ISO-8859-1 e XML), OFC e CSV para Excel (`.xlsx`) e CSV BR protegido contra *formula injection*.

### Trabalhista, Finanças & Documentos PDF
- **Calculadora de Rescisão CLT** (`/ferramentas/rescisao-clt`) — Verbas rescisórias, aviso prévio proporcional (Lei 12.506/2011), INSS/IRRF 2026 e FGTS (40%/20%).
- **Calculadora de Férias CLT** (`/ferramentas/ferias-clt`) — 1/3 constitucional, venda de 10 dias (abono pecuniário isento), adiantamento do 13º e descontos 2026.
- **Calculadora de 13º Salário** (`/ferramentas/decimo-terceiro`) — 1ª e 2ª parcelas líquidas (integral ou proporcional) com tributação exclusiva.
- **Simulador de Juros Compostos** (`/ferramentas/juros-compostos`) — Taxa equivalente composta, aportes mensais, gráfico de evolução e renda passiva estimada.
- **PDF Privado** (`/ferramentas/pdf-privado`) — Juntar e dividir arquivos PDF localmente via `pdf-lib`.
- **Gerador de Recibo em PDF** (`/ferramentas/gerador-recibo-pdf`) — Recibos de pagamento em 1 ou 2 vias A4 com valor por extenso automático e validação de CPF/CNPJ.

## Stack e Engenharia

- React 19 + TypeScript + Vite + Tailwind CSS v4 (`React.lazy` code-splitting por rota)
- `xlsx`, `papaparse`, `pdf-lib`, `lucide-react`, `@vercel/analytics`
- Vitest + jsdom (`56` testes automatizados executados também via GitHub Actions CI)
- Headers de segurança e CSP restritivo configurados em `vercel.json`
- SEO estático por rota (`canonical`, `og:image`, `WebApplication`, `BreadcrumbList`, `FAQPage`, `404.html` real e `sitemap.xml` com 16 URLs)

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # executa todos os testes Vitest
npm run build    # build + geração de HTMLs SEO, 404.html, JSON-LD, sitemap.xml e robots.txt
```

## Licença

Distribuído sob a licença MIT — veja [LICENSE](./LICENSE).
