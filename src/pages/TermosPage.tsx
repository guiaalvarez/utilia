import { FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LAST_LEGAL_UPDATE, SITE_NAME } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

export function TermosPage() {
  usePageMeta({
    title: `Termos de Uso | ${SITE_NAME}`,
    description:
      'Leia os Termos de Uso da Utilia: uso gratuito, caráter estimativo das calculadoras financeiras e trabalhistas e responsabilidades sobre documentos gerados.',
    canonicalPath: '/termos',
  });

  return (
    <article className="mx-auto max-w-4xl py-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
        <FileText className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Condições de uso</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Termos de Uso</h1>
      <p className="mt-2 text-xs text-slate-500">Última atualização: {LAST_LEGAL_UPDATE}</p>

      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs sm:p-8">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">1. Aceitação e Uso Gratuito</h2>
          <p>
            Ao acessar e utilizar as ferramentas da <strong>{SITE_NAME}</strong>, você concorda com
            estes Termos de Uso. As ferramentas são oferecidas gratuitamente para uso pessoal,
            educacional e profissional, sem necessidade de cadastro.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            2. Caráter Informativo das Calculadoras e Conversores
          </h2>
          <p>
            Os resultados produzidos pelas calculadoras tributárias e trabalhistas (como CLT vs PJ,
            Salário Líquido e Rescisão CLT) têm <strong>caráter meramente informativo e estimativo</strong>.
            Embora busquemos manter as tabelas de INSS, IRRF, Simples Nacional e regras da CLT
            atualizadas, convenções coletivas, regimes municipais de ISS, adicionais específicos ou
            alterações legislativas podem resultar em diferenças nos valores oficiais.
          </p>
          <p>
            Antes de tomar decisões financeiras, fiscais, contábeis ou trabalhistas definitivas,
            recomendamos validar os números com um contador, departamento de RH ou advogado
            especializado.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            3. Responsabilidade sobre Arquivos e Documentos Gerados
          </h2>
          <p>
            Todo processamento ocorre localmente no navegador do usuário. Você é o único responsável
            pela veracidade das informações inseridas em recibos, pela conferência das planilhas
            exportadas a partir de extratos OFX/CSV ou XMLs de NF-e e pela guarda dos arquivos
            originais.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">4. Disponibilidade e Isenção de Garantias</h2>
          <p>
            A {SITE_NAME} é fornecida &ldquo;como está&rdquo; (<em>as is</em>), buscando alta
            disponibilidade e precisão, mas sem garantia de ausência absoluta de falhas ou
            interrupções. Não nos responsabilizamos por prejuízos diretos ou indiretos decorrentes
            do uso ou da interpretação dos resultados gerados pelas ferramentas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">5. Privacidade e Contato</h2>
          <p>
            Para saber como tratamos privacidade e publicidade, consulte nossa{' '}
            <Link to="/privacidade" className="font-semibold text-emerald-700 underline hover:text-emerald-800">
              Política de Privacidade
            </Link>
            . Caso encontre algum problema ou queira enviar uma sugestão, fale conosco pela{' '}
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
