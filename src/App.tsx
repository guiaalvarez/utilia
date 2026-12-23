import { Analytics } from '@vercel/analytics/react';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/common/Layout';
import { CltVsPjPage } from './pages/CltVsPjPage';
import { ContatoPage } from './pages/ContatoPage';
import { DecimoTerceiroPage } from './pages/DecimoTerceiroPage';
import { FeriasCltPage } from './pages/FeriasCltPage';
import { GeradorReciboPage } from './pages/GeradorReciboPage';
import { HomePage } from './pages/HomePage';
import { JurosCompostosPage } from './pages/JurosCompostosPage';
import { LimpaExtratoPage } from './pages/LimpaExtratoPage';
import { MetodologiaPage } from './pages/MetodologiaPage';
import { PdfPrivadoPage } from './pages/PdfPrivadoPage';
import { PrivacidadePage } from './pages/PrivacidadePage';
import { ReformaTributariaPage } from './pages/ReformaTributariaPage';
import { RescisaoCltPage } from './pages/RescisaoCltPage';
import { SobrePage } from './pages/SobrePage';
import { TermosPage } from './pages/TermosPage';
import { XmlNfePage } from './pages/XmlNfePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Layout>
      <ScrollToTop />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Analytics />
    </Layout>
  );
}
