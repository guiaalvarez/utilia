import { Analytics } from '@vercel/analytics/react';
import {
  Component,
  ComponentType,
  ReactNode,
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { GaPageViewTracker } from './components/common/GaPageViewTracker';
import { Layout } from './components/common/Layout';
import { AUDIENCE_HUB_LIST } from './data/audiences';
import { SEO_GUIDES_INDEX } from './data/seoGuidesIndex';
import { HUB_TOOLS } from './data/tools';
import { HomePage } from './pages/HomePage';

const CHUNK_RELOAD_KEY = 'utilia_chunk_reload_at';

function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      // Se um novo deploy invalidou chunks antigos em cache, recarrega uma única vez
      if (typeof window !== 'undefined') {
        try {
          const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? '0');
          if (Date.now() - last > 15_000) {
            window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Ignore sessionStorage restrictions
        }
      }
      throw err;
    }
  });
}

const AudienceHubPage = lazyWithRetry(() =>
  import('./pages/AudienceHubPage').then((m) => ({ default: m.AudienceHubPage })),
);
const GuidesIndexPage = lazyWithRetry(() =>
  import('./pages/GuidesIndexPage').then((m) => ({ default: m.GuidesIndexPage })),
);
const GuideArticlePage = lazyWithRetry(() =>
  import('./pages/GuideArticlePage').then((m) => ({ default: m.GuideArticlePage })),
);
const MetodologiaPage = lazyWithRetry(() =>
  import('./pages/MetodologiaPage').then((m) => ({ default: m.MetodologiaPage })),
);
const SobrePage = lazyWithRetry(() =>
  import('./pages/SobrePage').then((m) => ({ default: m.SobrePage })),
);
const PrivacidadePage = lazyWithRetry(() =>
  import('./pages/PrivacidadePage').then((m) => ({ default: m.PrivacidadePage })),
);
const TermosPage = lazyWithRetry(() =>
  import('./pages/TermosPage').then((m) => ({ default: m.TermosPage })),
);
const ContatoPage = lazyWithRetry(() =>
  import('./pages/ContatoPage').then((m) => ({ default: m.ContatoPage })),
);
const NotFoundPage = lazyWithRetry(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

const LimpaExtratoPage = lazyWithRetry(() =>
  import('./pages/LimpaExtratoPage').then((m) => ({ default: m.LimpaExtratoPage })),
);
const XmlNfePage = lazyWithRetry(() =>
  import('./pages/XmlNfePage').then((m) => ({ default: m.XmlNfePage })),
);
const ReformaTributariaPage = lazyWithRetry(() =>
  import('./pages/ReformaTributariaPage').then((m) => ({ default: m.ReformaTributariaPage })),
);
const CltVsPjPage = lazyWithRetry(() =>
  import('./pages/CltVsPjPage').then((m) => ({ default: m.CltVsPjPage })),
);
const RescisaoCltPage = lazyWithRetry(() =>
  import('./pages/RescisaoCltPage').then((m) => ({ default: m.RescisaoCltPage })),
);
const FeriasCltPage = lazyWithRetry(() =>
  import('./pages/FeriasCltPage').then((m) => ({ default: m.FeriasCltPage })),
);
const DecimoTerceiroPage = lazyWithRetry(() =>
  import('./pages/DecimoTerceiroPage').then((m) => ({ default: m.DecimoTerceiroPage })),
);
const JurosCompostosPage = lazyWithRetry(() =>
  import('./pages/JurosCompostosPage').then((m) => ({ default: m.JurosCompostosPage })),
);
const PdfPrivadoPage = lazyWithRetry(() =>
  import('./pages/PdfPrivadoPage').then((m) => ({ default: m.PdfPrivadoPage })),
);
const GeradorReciboPage = lazyWithRetry(() =>
  import('./pages/GeradorReciboPage').then((m) => ({ default: m.GeradorReciboPage })),
);

interface RouteErrorBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <h1 className="text-lg font-bold text-slate-900">
            Não foi possível carregar esta página
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Uma atualização recente do site pode ter alterado os arquivos em cache do navegador.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Recarregar página
            </button>
            <Link
              to="/"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Voltar ao início
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const scrollPositions = new Map<string, number>();

function ScrollToTop() {
  const { key, pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  // Salva continuamente a posição de scroll desta entrada de histórico
  useEffect(() => {
    const saveScroll = () => {
      scrollPositions.set(key, window.scrollY);
    };
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      scrollPositions.set(key, window.scrollY);
      window.removeEventListener('scroll', saveScroll);
    };
  }, [key]);

  useEffect(() => {
    if (navigationType === 'POP') {
      const savedY = scrollPositions.get(key);
      if (typeof savedY === 'number') {
        window.requestAnimationFrame(() => {
          window.scrollTo(0, savedY);
        });
        return;
      }
    }

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }

    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [key, pathname, hash, navigationType]);

  return null;
}

const STATIC_ROUTE_TITLES: Record<string, string> = {
  '/': 'Utilia — Reforma Tributária 2027, XML NF-e, Extrato OFX/CSV e Calculadoras CLT/PJ',
  '/guias': 'Guias Práticos — Rescisão CLT, OFX para Excel, XML NF-e e Reforma 2027 | Utilia',
  '/metodologia': 'Como Calculamos — Metodologia e Registro de Atualizações | Utilia',
  '/sobre': 'Sobre a Utilia — Ferramentas Financeiras e Documentos 100% no Navegador',
  '/privacidade': 'Política de Privacidade | Utilia',
  '/termos': 'Termos de Uso | Utilia',
  '/contato': 'Contato | Utilia',
};

function resolveImmediateRouteTitle(pathname: string): string | null {
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  if (STATIC_ROUTE_TITLES[cleanPath]) return STATIC_ROUTE_TITLES[cleanPath];
  const tool = HUB_TOOLS.find((t) => t.path === cleanPath);
  if (tool) return tool.seoTitle;
  const hub = AUDIENCE_HUB_LIST.find((h) => h.path === cleanPath);
  if (hub) return hub.seoTitle;
  if (cleanPath.startsWith('/guias/')) {
    const slug = cleanPath.slice('/guias/'.length);
    const guide = SEO_GUIDES_INDEX.find((g) => g.slug === slug);
    if (guide) return `${guide.title} | Utilia`;
  }
  return null;
}

function isEditorialPath(pathname: string): boolean {
  return (
    pathname === '/guias' ||
    pathname.startsWith('/guias/') ||
    pathname === '/metodologia' ||
    pathname === '/sobre' ||
    pathname === '/privacidade' ||
    pathname === '/termos' ||
    pathname === '/contato'
  );
}

function PageFallback({
  pathname,
  onVisibilityChange,
}: {
  pathname: string;
  onVisibilityChange: (visible: boolean) => void;
}) {
  useLayoutEffect(() => {
    onVisibilityChange(true);
    window.scrollTo(0, 0);
    return () => onVisibilityChange(false);
  }, [onVisibilityChange]);

  if (isEditorialPath(pathname)) {
    return (
      <div
        className="mx-auto min-h-[82vh] max-w-4xl animate-pulse space-y-6 py-8"
        role="status"
        aria-live="polite"
        aria-label="Carregando conteúdo editorial"
      >
        <div className="space-y-3">
          <div className="h-4 w-32 rounded-full bg-slate-200" />
          <div className="h-9 w-5/6 max-w-2xl rounded-xl bg-slate-200" />
          <div className="h-4 w-2/3 max-w-xl rounded-lg bg-slate-200/80" />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="h-5 w-48 rounded-lg bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-11/12 rounded bg-slate-100" />
          <div className="h-4 w-5/6 rounded bg-slate-100" />
          <div className="h-32 w-full rounded-xl bg-slate-100" />
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-4/5 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto min-h-[82vh] max-w-5xl animate-pulse space-y-6 py-8"
      role="status"
      aria-live="polite"
      aria-label="Carregando conteúdo da página"
    >
      {/* Skeleton do cabeçalho da página */}
      <div className="space-y-3">
        <div className="h-4 w-36 rounded-full bg-slate-200" />
        <div className="h-9 w-3/4 max-w-lg rounded-xl bg-slate-200" />
        <div className="h-4 w-full max-w-2xl rounded-lg bg-slate-200/80" />
      </div>

      {/* Skeleton em 2 colunas (formulário + resultado) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="h-5 w-44 rounded-lg bg-slate-200" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-xl bg-slate-100" />
            <div className="h-11 rounded-xl bg-slate-100" />
          </div>
          <div className="h-11 w-full rounded-xl bg-slate-100" />
        </div>
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl bg-slate-900/90 p-6">
            <div className="h-4 w-32 rounded bg-slate-700" />
            <div className="mt-3 h-10 w-52 rounded-lg bg-slate-700" />
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="h-16 rounded-xl bg-slate-800" />
              <div className="h-16 rounded-xl bg-slate-800" />
              <div className="h-16 rounded-xl bg-slate-800" />
            </div>
          </div>
          <div className="h-48 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="mt-4 space-y-3">
              <div className="h-6 w-full rounded bg-slate-100" />
              <div className="h-6 w-full rounded bg-slate-100" />
              <div className="h-6 w-5/6 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  // Atualiza o título da aba imediatamente na troca de rota, antes mesmo do chunk lazy terminar de carregar
  useLayoutEffect(() => {
    const immediateTitle = resolveImmediateRouteTitle(location.pathname);
    if (immediateTitle && document.title !== immediateTitle) {
      document.title = immediateTitle;
    }
  }, [location.pathname]);

  return (
    <Layout hideFooter={isRouteLoading}>
      <ScrollToTop />
      <GaPageViewTracker />
      <RouteErrorBoundary resetKey={location.pathname}>
        <Suspense
          key={location.pathname}
          fallback={
            <PageFallback
              pathname={location.pathname}
              onVisibilityChange={setIsRouteLoading}
            />
          }
        >
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/para-empresas" element={<AudienceHubPage audienceId="empresas" />} />
            <Route path="/para-trabalhadores" element={<AudienceHubPage audienceId="trabalhadores" />} />
            <Route path="/dia-a-dia" element={<AudienceHubPage audienceId="dia-a-dia" />} />
            <Route path="/ferramentas" element={<Navigate to="/" replace />} />
            <Route path="/ferramentas/limpa-extrato" element={<LimpaExtratoPage />} />
            <Route path="/ferramentas/reforma-tributaria" element={<ReformaTributariaPage />} />
            <Route path="/ferramentas/xml-nfe-excel" element={<XmlNfePage />} />
            <Route path="/ferramentas/clt-vs-pj" element={<CltVsPjPage />} />
            <Route path="/ferramentas/rescisao-clt" element={<RescisaoCltPage />} />
            <Route path="/ferramentas/ferias-clt" element={<FeriasCltPage />} />
            <Route path="/ferramentas/decimo-terceiro" element={<DecimoTerceiroPage />} />
            <Route path="/ferramentas/juros-compostos" element={<JurosCompostosPage />} />
            <Route path="/ferramentas/pdf-privado" element={<PdfPrivadoPage />} />
            <Route path="/ferramentas/gerador-recibo-pdf" element={<GeradorReciboPage />} />
            <Route path="/guias" element={<GuidesIndexPage />} />
            <Route path="/guias/:slug" element={<GuideArticlePage />} />
            <Route path="/sobre" element={<SobrePage />} />
            <Route path="/metodologia" element={<MetodologiaPage />} />
            <Route path="/privacidade" element={<PrivacidadePage />} />
            <Route path="/termos" element={<TermosPage />} />
            <Route path="/contato" element={<ContatoPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <Analytics />
    </Layout>
  );
}
