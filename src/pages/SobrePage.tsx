import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE_MAINTAINER, SITE_NAME, SITE_REPO_URL } from '../data/siteConfig';
import { HUB_TOOLS } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';

export function SobrePage() {
  usePageMeta({
    title: `Sobre a ${SITE_NAME} — Ferramentas Financeiras e Documentos 100% no Navegador`,
    description:
      'Conheça a Utilia: um hub gratuito e privado de ferramentas para finanças, tributos e documentos no Brasil, executando 100% no seu navegador sem upload para servidores.',
    canonicalPath: '/sobre',
  });

  return (
    <div className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>100% client-side • Privacidade desde a arquitetura</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Sobre a <span className="text-emerald-600">{SITE_NAME}</span>
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        A <strong>{SITE_NAME}</strong> é um projeto independente brasileiro mantido por{' '}
        <strong className="font-semibold text-slate-900">{SITE_MAINTAINER}</strong>, criado para
        oferecer utilitários financeiros, tributários e de documentos rápidos, gratuitos e sem
        cadastro. Todo o código-fonte é aberto e auditável no{' '}
        <a
          href={SITE_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-700 underline hover:text-emerald-800"
        >
          GitHub
        </a>
        , permitindo conferir na aba <em>Network</em> do navegador que nenhum arquivo sai do seu
        computador.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Zero upload de dados</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Extratos OFX/CSV, XMLs de NF-e, valores salariais, recibos e PDFs são processados
            exclusivamente na memória do seu navegador.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <Sparkles className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Feita para o Brasil</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Compatível com OFX ISO-8859-1 de bancos brasileiros, NF-e 4.00, regras de INSS/IRRF
            2026, Simples Nacional, CLT e planilhas Excel em português.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <Zap className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Gratuita e imediata</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Sem paywall, sem marca d&rsquo;água e sem criar conta. O projeto é sustentado de forma
            transparente por espaços discretos de publicidade.
          </p>
        </div>
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Ferramentas disponíveis no hub</h2>
        <p className="mt-1 text-sm text-slate-600">
          Cada ferramenta foi construída e testada com cenários reais do dia a dia de pessoas
          físicas, autônomos, MEIs, PJs e pequenas empresas:
        </p>

        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {HUB_TOOLS.map((tool) => (
            <li key={tool.id}>
              <Link
                to={tool.path}
                className="group flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700">
                    {tool.name}
                  </span>
                  <p className="mt-0.5 text-xs text-slate-500">{tool.tagline}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            Explorar todas as ferramentas
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/contato"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
          >
            Tem uma sugestão de nova ferramenta? Fale conosco →
          </Link>
        </div>
      </section>
    </div>
  );
}
