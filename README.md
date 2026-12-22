# Utilia

Hub gratuito e **100% client-side** de ferramentas financeiras, tributárias e de documentos para o Brasil. Todos os arquivos e cálculos rodam localmente na memória do navegador, sem envio de dados para servidores.

🌐 **Site em produção:** https://utilia-br.vercel.app

## Ferramentas incluídas

- **LimpaExtrato** (`/ferramentas/limpa-extrato`) — Converte e categoriza extratos bancários OFX (SGML/ISO-8859-1 e XML) e CSV para Excel (`.xlsx`) e CSV BR.
- **XML de NF-e para Excel** (`/ferramentas/xml-nfe-excel`) — Extrai notas fiscais NF-e/NFC-e em lote com resumo tributário e itens detalhados (NCM/CFOP).
- **CLT vs PJ & Salário Líquido 2026** (`/ferramentas/clt-vs-pj`) — Comparador anualizado (INSS, IRRF 2026, Simples Nacional Anexo III/V/Fator R, MEI, Lucro Presumido) com ponto de equilíbrio.
- **Calculadora de Rescisão CLT** (`/ferramentas/rescisao-clt`) — Simulação completa de verbas rescisórias, aviso prévio proporcional (Lei 12.506/2011) e FGTS (40%/20%).
- **PDF Privado** (`/ferramentas/pdf-privado`) — Juntar e dividir arquivos PDF localmente via `pdf-lib`.
- **Gerador de Recibo em PDF** (`/ferramentas/gerador-recibo-pdf`) — Recibos de pagamento em 1 ou 2 vias A4 com valor por extenso automático.

## Stack

- React 19 + TypeScript + Vite + Tailwind CSS v4
- `xlsx`, `papaparse`, `pdf-lib`, `lucide-react`, `@vercel/analytics`
- Vitest + jsdom (`39` testes automatizados)

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # executa todos os testes Vitest
npm run build    # build + geração de HTMLs SEO, JSON-LD, sitemap.xml e robots.txt
```
