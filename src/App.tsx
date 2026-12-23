import { Analytics } from '@vercel/analytics/react';
import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/common/Layout';
import { HomePage } from './pages/HomePage';

const LimpaExtratoPage = lazy(() =>
  import('./pages/LimpaExtratoPage').then((m) => ({ default: m.LimpaExtratoPage })),
);
const XmlNfePage = lazy(() =>
  import('./pages/XmlNfePage').then((m) => ({ default: m.XmlNfePage })),
);
const ReformaTributariaPage = lazy(() =>
  import('./pages/ReformaTributariaPage').then((m) => ({ default: m.ReformaTributariaPage })),
);
const CltVsPjPage = lazy(() =>
  import('./pages/CltVsPjPage').then((m) => ({ default: m.CltVsPjPage })),
);
const RescisaoCltPage = lazy(() =>
  import('./pages/RescisaoCltPage').then((m) => ({ default: m.RescisaoCltPage })),
);
const FeriasCltPage = lazy(() =>
  import('./pages/FeriasCltPage').then((m) => ({ default: m.FeriasCltPage })),
);
const DecimoTerceiroPage = lazy(() =>
  import('./pages/DecimoTerceiroPage').then((m) => ({ default: m.DecimoTerceiroPage })),
);
const JurosCompostosPage = lazy(() =>
  import('./pages/JurosCompostosPage').then((m) => ({ default: m.JurosCompostosPage })),
);
const PdfPrivadoPage = lazy(() =>
  import('./pages/PdfPrivadoPage').then((m) => ({ default: m.PdfPrivadoPage })),
);
const GeradorReciboPage = lazy(() =>
  import('./pages/GeradorReciboPage').then((m) => ({ default: m.GeradorReciboPage })),
);
const SobrePage = lazy(() =>
  import('./pages/SobrePage').then((m) => ({ default: m.SobrePage })),
);
const MetodologiaPage = lazy(() =>
  import('./pages/MetodologiaPage').then((m) => ({ default: m.MetodologiaPage })),
);
const PrivacidadePage = lazy(() =>
  import('./pages/PrivacidadePage').then((m) => ({ default: m.PrivacidadePage })),
);
const TermosPage = lazy(() =>
  import('./pages/TermosPage').then((m) => ({ default: m.TermosPage })),
);
const ContatoPage = lazy(() =>
  import('./pages/ContatoPage').then((m) => ({ default: m.ContatoPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-4xl py-16 text-center text-sm text-slate-600" role="status">
      Carregando ferramenta...
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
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
          <Route path="/sobre" element={<SobrePage />} />
          <Route path="/metodologia" element={<MetodologiaPage />} />
          <Route path="/privacidade" element={<PrivacidadePage />} />
          <Route path="/termos" element={<TermosPage />} />
          <Route path="/contato" element={<ContatoPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <Analytics />
    </Layout>
  );
}
