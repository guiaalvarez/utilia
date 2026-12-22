import {
  ArrowRight,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdSlot } from '../components/common/AdSlot';
import { getToolIcon } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { HUB_TOOLS, TOOL_CATEGORIES, ToolCategory } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';

const HOME_FAQ: FaqEntry[] = [
  {
    question: 'A Utilia realmente não envia meus arquivos para nenhum servidor?',
    answer:
      'Sim. Todas as ferramentas da Utilia — extratos OFX/CSV, notas fiscais XML (NF-e), cálculos trabalhistas, recibos e manipulação de PDFs — executam 100% em JavaScript na memória do seu navegador. Nenhum dado sai do seu computador.',
  },
  {
    question: 'As ferramentas são gratuitas e sem limite de uso?',
    answer:
      'Totalmente gratuitas e sem necessidade de criar conta ou cadastrar cartão. O projeto é mantido por espaços discretos de publicidade que não atrapalham o uso.',
  },
  {
    question: 'Os arquivos Excel (.xlsx) e CSV funcionam no Excel em português?',
    answer:
      'Sim. As planilhas .xlsx já saem formatadas em Reais (R$) com largura automática e filtro, e os arquivos CSV usam UTF-8 com BOM, ponto e vírgula (;) e vírgula decimal para abrir perfeitamente no Excel do Brasil.',
  },
  {
    question: 'Quais novas ferramentas serão adicionadas ao hub?',
    answer:
      'A Utilia foi pensada como um hub contínuo de utilitários práticos para finanças, tributos e documentos no Brasil — incluindo futuramente simuladores de juros compostos, CDB vs LCI/LCA, conversores de imagem e novas calculadoras do dia a dia.',
  },
];

export function HomePage() {
  usePageMeta({
    title: 'Utilia — Ferramentas Financeiras, Tributárias e de Documentos 100% no Navegador',
    description:
      'Hub gratuito e privado de ferramentas para finanças, impostos e documentos no Brasil: converta OFX/CSV e XML de NF-e para Excel, compare CLT vs PJ, calcule rescisão CLT e gere recibos ou junte PDFs sem upload.',
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ToolCategory>('Todas');

  const filteredTools = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return HUB_TOOLS.filter((tool) => {
      if (selectedCategory !== 'Todas' && tool.category !== selectedCategory) return false;
      if (!q) return true;
      const hay = `${tool.name} ${tool.tagline} ${tool.description} ${tool.category} ${tool.keywords.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [search, selectedCategory]);

  return (
    <div className="pb-6">
      {/* Hero */}
      <section className="pt-10 pb-8 text-center sm:pt-14 sm:pb-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs">
          <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>100% no seu navegador • Zero upload para servidor</span>
        </div>

        <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Ferramentas de{' '}
          <span className="text-emerald-600">finanças, tributos e documentos</span> em um só lugar
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Converta extratos OFX/CSV e XML de NF-e para Excel, compare CLT vs PJ, calcule rescisão
          trabalhista e gere recibos ou manipule PDFs com privacidade absoluta — grátis e sem cadastro.
        </p>

        {/* Busca + Filtros */}
        <div className="mx-auto mt-8 max-w-2xl space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ferramenta (ex.: OFX, NF-e, CLT, PJ, INSS, PDF...)"
              aria-label="Buscar ferramenta na Utilia"
              className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-11 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {TOOL_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grade de ferramentas */}
      <section aria-label="Catálogo de ferramentas" className="mx-auto max-w-5xl py-4">
        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              Nenhuma ferramenta encontrada para &ldquo;{search}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('Todas');
              }}
              className="mt-3 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
            >
              Mostrar todas as ferramentas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredTools.map((tool) => {
              const Icon = getToolIcon(tool.id);
              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-xs transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {tool.category}
                        </span>
                        {tool.badge && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {tool.badge}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-4 text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-700">
                      {tool.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {tool.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {tool.keywords.slice(0, 5).map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 border border-slate-100"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs font-medium text-slate-400">
                      Grátis • 100% no navegador
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                      Usar agora
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Espaço AdSense discreto */}
      <div className="py-6">
        <AdSlot slotId="utilia-home-banner" label="Publicidade" format="horizontal" />
      </div>

      {/* Pilares */}
      <section className="mx-auto max-w-5xl py-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Privacidade real</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Seus extratos, notas fiscais XML e contratos PDF são processados apenas na memória do
              navegador — nunca trafegam para servidores externos.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Feito para o Brasil</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Compatível com bancos brasileiros (OFX ISO-8859-1), padrão NF-e 4.00, tabelas de INSS,
              IRRF, Simples Nacional e Excel em português.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Rápido e sem cadastro</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Abra a ferramenta, arraste seus arquivos ou simule valores e baixe o resultado
              instantaneamente sem criar conta ou pagar assinatura.
            </p>
          </div>
        </div>
      </section>

      <ToolFaq
        title="Dúvidas sobre a Utilia"
        subtitle="Como garantimos privacidade, compatibilidade e gratuidade."
        items={HOME_FAQ}
      />
    </div>
  );
}
