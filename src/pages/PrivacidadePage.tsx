import { CheckCircle2, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LAST_LEGAL_UPDATE, SITE_CONTACT_EMAIL, SITE_MAINTAINER, SITE_NAME } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

export function PrivacidadePage() {
  const [clearedLocal, setClearedLocal] = useState(false);

  const handleClearLocalData = () => {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // Ignore storage access restrictions
    }
    setClearedLocal(true);
    window.setTimeout(() => setClearedLocal(false), 3500);
  };
  usePageMeta({
    title: `Política de Privacidade | ${SITE_NAME}`,
    description:
      'Entenda como a Utilia protege sua privacidade: processamento 100% local no navegador sem upload de arquivos, métricas anônimas e transparência sobre anúncios.',
    canonicalPath: '/privacidade',
  });

  return (
    <article className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Transparência e conformidade com a LGPD</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Política de Privacidade
      </h1>
      <p className="mt-2 text-xs text-slate-500">Última atualização: {LAST_LEGAL_UPDATE}</p>

      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs sm:p-8">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">1. Processamento 100% local (Zero Upload)</h2>
          <p>
            A privacidade é o princípio central da <strong>{SITE_NAME}</strong>. Todas as
            ferramentas disponíveis no site — incluindo conversão de extratos bancários (OFX e CSV),
            leitura de notas fiscais eletrônicas (XML NF-e/NFC-e), calculadoras financeiras e
            trabalhistas (CLT vs PJ, Salário Líquido e Rescisão CLT), gerador de recibos em PDF e
            união/divisão de PDFs — executam integralmente em JavaScript na memória do seu próprio
            navegador.
          </p>
          <p>
            <strong>Nenhum arquivo enviado às ferramentas nem qualquer dado financeiro, CPF, CNPJ ou
            valor salarial digitado nos formulários é transmitido para nossos servidores</strong> ou
            armazenado em banco de dados remoto. Os arquivos e valores em memória são descartados ao
            fechar ou recarregar a aba — permanecendo no dispositivo apenas as preferências
            opcionais listadas na seção 5 abaixo, que você pode apagar a qualquer momento.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">2. Dados de navegação e métricas de uso (Analytics)</h2>
          <p>
            Para compreender quais páginas e ferramentas entregam mais valor e corrigir gargalos
            técnicos, utilizamos o <strong>Google Analytics 4 (GA4)</strong> e o{' '}
            <strong>Vercel Web Analytics</strong>:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
            <li>
              <strong>Google Analytics 4 (GA4):</strong> mede visualizações de página, origem de
              tráfego, tipo de dispositivo/navegador e região aproximada, podendo utilizar cookies
              estatísticos próprios do serviço (como <code>_ga</code>). Você pode bloquear ou
              desativar essa medição nas configurações do navegador ou por meio do complemento
              oficial de desativação do Google Analytics.
            </li>
            <li>
              <strong>Vercel Web Analytics:</strong> coleta métricas agregadas de acesso (sem
              cookies persistentes de rastreamento individual) e exatamente <strong>5 eventos
              categóricos anônimos</strong> de uso das ferramentas, restritos por lista fixa de
              valores permitidos (<em>allowlist</em>):
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>
              <code>tool_open</code> — identifica qual ferramenta foi aberta (ID da ferramenta);
            </li>
            <li>
              <code>calculation_complete</code> — registra conclusão de simulação após interação e o
              modo selecionado (ex.: <code>transicao</code>, <code>clt-pj</code>,{' '}
              <code>sem-justa-causa</code>);
            </li>
            <li>
              <code>file_import_success</code> — registra apenas o tipo genérico do arquivo (ex.:{' '}
              <code>ofx</code>, <code>xml</code>, <code>zip</code>, <code>pdf</code>) e a faixa de
              quantidade (<code>1</code>, <code>2-5</code>, <code>6-20</code>, <code>21+</code>);
            </li>
            <li>
              <code>export_download</code> — registra apenas o formato exportado (<code>xlsx</code>,{' '}
              <code>csv</code>, <code>pdf</code> ou <code>copy_summary</code>);
            </li>
            <li>
              <code>tool_error</code> — registra apenas a categoria técnica do erro (ex.:{' '}
              <code>validation</code>, <code>limit</code>, <code>timeout</code>,{' '}
              <code>corrupt_file</code>).
            </li>
              </ul>
            </li>
          </ul>
          <p>
            Essas métricas e eventos <strong>nunca incluem</strong> salários, valores financeiros,
            CPF/CNPJ, nomes ou conteúdo de arquivos, descrições de extrato, chaves de NF-e ou textos
            livres digitados pelo usuário. Os dados agregados são processados pelas infraestruturas
            da <strong>Google LLC</strong> (Google Analytics 4) e da <strong>Vercel Inc.</strong>,
            conforme as políticas de retenção estatística de cada serviço.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">3. Publicidade e Cookies de Terceiros (Google AdSense)</h2>
          <p>
            A {SITE_NAME} é mantida de forma gratuita por meio de espaços discretos reservados para
            publicidade (como o Google AdSense). Quando a veiculação de anúncios está ativa,
            provedores terceiros — incluindo o Google — podem utilizar cookies ou identificadores
            para exibir anúncios com base em visitas anteriores a este ou a outros sites.
          </p>
          <p>
            Você pode desativar a personalização de anúncios a qualquer momento nas{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-700 underline hover:text-emerald-800"
            >
              Configurações de Anúncios do Google
            </a>{' '}
            ou consultar como o Google utiliza informações de sites parceiros em{' '}
            <a
              href="https://policies.google.com/technologies/ads"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-700 underline hover:text-emerald-800"
            >
              policies.google.com/technologies/ads
            </a>
            . Esses anúncios nunca têm acesso aos arquivos ou números que você processa dentro das
            ferramentas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">4. Controlador, compartilhamento de dados e LGPD</h2>
          <p>
            O site {SITE_NAME} é mantido por <strong>{SITE_MAINTAINER}</strong>, responsável pelas
            informações institucionais e pelo atendimento de solicitações relacionadas à Lei Geral de
            Proteção de Dados (Lei nº 13.709/2018 — LGPD) através do canal{' '}
            <a
              href={`mailto:${SITE_CONTACT_EMAIL}`}
              className="font-semibold text-emerald-700 underline hover:text-emerald-800"
            >
              {SITE_CONTACT_EMAIL}
            </a>
            .
          </p>
          <p>
            Os arquivos e cálculos das ferramentas rodam localmente no seu navegador (nunca são
            enviados a banco de dados). O site utiliza hospedagem web estática e estatísticas de
            acesso (Vercel Web Analytics e Google Analytics 4), sem cadastro de usuários. Não
            vendemos, alugamos ou compartilhamos dados pessoais com terceiros. Caso você entre em
            contato conosco voluntariamente por e-mail, utilizaremos seu endereço exclusivamente
            para responder à sua solicitação.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">5. Dados locais no navegador (Controle do usuário)</h2>
          <p>
            A {SITE_NAME} nunca grava seus extratos, notas fiscais ou PDFs em servidor. Para
            facilitar o uso recorrente sem exigir cadastro, algumas preferências opcionais ficam
            salvas <strong>apenas no armazenamento local do seu navegador</strong>:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Ferramentas recentes e marcadas como favoritas na página inicial;</li>
            <li>Regras de categorização criadas por você no LimpaExtrato;</li>
            <li>Dados do emitente e numeração sequencial no Recibo (apenas se você marcar &ldquo;Lembrar&rdquo;);</li>
            <li>Checklist de preparação e cenários salvos no Simulador da Reforma Tributária.</li>
          </ul>
          <p>
            Você pode apagar todos esses dados locais deste domínio a qualquer momento com um clique:
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleClearLocalData}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <Trash2 className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              Limpar dados locais do navegador
            </button>
            {clearedLocal && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Armazenamento local limpo com sucesso!
              </span>
            )}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">6. Alterações e Contato</h2>
          <p>
            Esta Política de Privacidade pode ser atualizada periodicamente para refletir melhorias
            no site ou adequações legais. Dúvidas sobre privacidade podem ser enviadas para{' '}
            <a
              href={`mailto:${SITE_CONTACT_EMAIL}`}
              className="font-semibold text-emerald-700 underline hover:text-emerald-800"
            >
              {SITE_CONTACT_EMAIL}
            </a>{' '}
            ou pela nossa{' '}
            <Link to="/contato" className="font-semibold text-emerald-700 underline hover:text-emerald-800">
              página de contato
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
