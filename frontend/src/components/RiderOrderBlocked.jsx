import { Link } from 'react-router-dom';
import { Truck, ArrowRight } from 'lucide-react';

export default function RiderOrderBlocked() {
  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-xl card p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sabz-50 text-sabz">
          <Truck size={28} />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold">Rider accounts cannot place orders</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Rider logins are only for delivering orders. Use the rider dashboard to see assigned deliveries and everything you have delivered.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/rider" className="btn-primary">Go to rider dashboard <ArrowRight size={16} /></Link>
          <Link to="/" className="btn-outline">Back to home</Link>
        </div>
      </div>
    </div>
  );
}
