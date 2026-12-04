import { Link } from 'react-router-dom';
import { ArrowRight, ScanLine, Smartphone } from 'lucide-react';
import AppDownloadCard from '../../components/AppDownloadCard';
import { getAppDownloadUrl } from '../../utils/appDownload';

export default function DownloadPage() {
  return (
    <div className="container-app py-10">
      <div className="mb-7 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Ghar Tak on mobile</p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Download / Install the app</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">
          Scan the QR with your phone camera, or press the download button. On Android you can also use the browser menu → “Add to Home screen”.
        </p>
      </div>

      <AppDownloadCard />

      <div className="mx-auto mt-7 grid max-w-4xl gap-4 sm:grid-cols-3">
        <div className="card p-5 text-center">
          <Smartphone className="mx-auto text-sabz" size={26} />
          <h3 className="mt-3 font-display font-bold">1. Scan QR</h3>
          <p className="mt-1 text-xs text-muted">Open your phone camera and point it at the code.</p>
        </div>
        <div className="card p-5 text-center">
          <ScanLine className="mx-auto text-sabz" size={26} />
          <h3 className="mt-3 font-display font-bold">2. Open / install</h3>
          <p className="mt-1 text-xs text-muted">Use “Install app” or “Add to Home screen”.</p>
        </div>
        <div className="card p-5 text-center">
          <ArrowRight className="mx-auto text-sabz" size={26} />
          <h3 className="mt-3 font-display font-bold">3. Order fast</h3>
          <p className="mt-1 text-xs text-muted">Shop wholesale rates with doorstep delivery.</p>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted">
        Link used by the QR: <span className="font-semibold">{getAppDownloadUrl()}</span>
      </p>
      <div className="mt-4 text-center">
        <Link to="/shop" className="btn-ghost text-sm">Continue shopping</Link>
      </div>
    </div>
  );
}
