import { CheckCircle2, Copy, Mail, MessageSquare, Send } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SITE_CONTACT_EMAIL, SITE_NAME } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

const SUBJECT_OPTIONS = [
  'Sugestão de nova ferramenta',
  'Reportar divergência de cálculo ou tabela',
  'Reportar erro ou formato de banco/XML',
  'Dúvida sobre privacidade ou LGPD',
  'Parcerias ou contato geral',
];

export function ContatoPage() {
  usePageMeta({
    title: `Contato | ${SITE_NAME}`,
    description:
      'Entre em contato com a Utilia para sugerir novas ferramentas, reportar divergências de cálculo ou formatos de OFX/CSV/XML e tirar dúvidas sobre privacidade.',
    canonicalPath: '/contato',
  });

  const [searchParams] = useSearchParams();
  const assuntoParam = searchParams.get('assunto');
  const ferramentaParam = searchParams.get('ferramenta');

  const templateMessage =
    assuntoParam === 'revisao-calculo'
      ? `Ferramenta: ${ferramentaParam || '(informe qual)'}\nValores simulados (pode usar valores aproximados, sem dados pessoais):\nValor exibido na Utilia:\nValor esperado / fonte de referência:\n`
      : '';

  const [subject, setSubject] = useState(
    assuntoParam === 'revisao-calculo' ? SUBJECT_OPTIONS[1] : SUBJECT_OPTIONS[0],
  );
  const [message, setMessage] = useState(templateMessage);
  const [copied, setCopied] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const trimmedMessage = message.trim();
  const isUnmodifiedTemplate =
    Boolean(templateMessage) && trimmedMessage === templateMessage.trim();
  const messageError =
    trimmedMessage.length < 5
      ? 'Escreva uma mensagem com pelo menos 5 caracteres antes de abrir seu aplicativo de e-mail.'
      : isUnmodifiedTemplate
        ? 'Preencha os valores simulados e o resultado esperado no modelo acima antes de enviar.'
        : null;

  useEffect(() => {
    if (assuntoParam === 'revisao-calculo') {
      setSubject(SUBJECT_OPTIONS[1]);
      if (ferramentaParam) {
        setMessage(
          `Ferramenta: ${ferramentaParam}\nValores simulados (pode usar valores aproximados, sem dados pessoais):\nValor exibido na Utilia:\nValor esperado / fonte de referência:\n`,
        );
      }
    }
  }, [assuntoParam, ferramentaParam]);

  const handleOpenEmail = (e: FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (messageError) return;
    const mailtoSubject = encodeURIComponent(`[${SITE_NAME}] ${subject}`);
    const mailtoBody = encodeURIComponent(trimmedMessage);
    window.location.href = `mailto:${SITE_CONTACT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback ignored if clipboard API unavailable
    }
  };

  return (
    <div className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        <MessageSquare className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Feedback e sugestões</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Fale com a <span className="text-emerald-600">{SITE_NAME}</span>
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">
        Quer sugerir uma nova calculadora ou conversor, reportar um formato diferente de extrato
        bancário/XML ou tirar dúvidas sobre privacidade? Será um prazer ouvir você.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">E-mail direto</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Como a {SITE_NAME} não mantém cadastro nem banco de dados de usuários, o contato é feito
            diretamente via e-mail — sem coleta oculta de informações.
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <a
              href={`mailto:${SITE_CONTACT_EMAIL}`}
              className="truncate text-xs font-semibold text-emerald-700 hover:underline"
            >
              {SITE_CONTACT_EMAIL}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
            >
              {copied ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </button>
          </div>

          <div className="mt-5 rounded-xl bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-900 border border-emerald-100">
            <strong>Dica para reportar erros:</strong> nunca anexe extratos ou documentos pessoais
            reais — basta informar o nome do banco ou descrever o erro encontrado.
          </div>
        </div>

        <form
          onSubmit={handleOpenEmail}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-7 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Preparar mensagem</h2>

          <div>
            <label htmlFor="contato-assunto" className="block text-xs font-semibold text-slate-700">
              Assunto
            </label>
            <select
              id="contato-assunto"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {SUBJECT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="contato-mensagem" className="block text-xs font-semibold text-slate-700">
              Mensagem *
            </label>
            <textarea
              id="contato-mensagem"
              rows={5}
              value={message}
              aria-invalid={Boolean(submitAttempted && messageError)}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Descreva sua sugestão de ferramenta, dúvida ou melhoria..."
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none ${
                submitAttempted && messageError
                  ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                  : 'border-slate-200 focus:border-emerald-500'
              }`}
            />
            {submitAttempted && messageError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                {messageError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <button
              type="submit"
              disabled={Boolean(messageError)}
              aria-describedby={messageError ? 'contato-submit-hint' : undefined}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:border disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-600 disabled:shadow-none"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Abrir no meu aplicativo de e-mail
            </button>
            {messageError && (
              <p id="contato-submit-hint" className="text-xs font-medium text-slate-600">
                Botão liberado após preencher uma mensagem válida ({messageError.toLowerCase().replace(/\.$/, '')}).
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
