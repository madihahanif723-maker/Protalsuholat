import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, MapPin } from 'lucide-react';
import { api } from '../context/AuthContext';

export default function TrackBooking() {
  const { trackingNumber } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/track/${encodeURIComponent(trackingNumber)}`)
      .then((response) => { if (active) setBooking(response.data); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Tracking information could not be loaded.');
      });
    return () => { active = false; };
  }, [trackingNumber]);

  return (
    <main className="container py-12">
      <div className="max-w-2xl mx-auto">
        <Link to="/" className="text-link"><ArrowLeft size={16} /> Sahulat home</Link>
        <section className="card p-7 mt-5">
          <div className="flex items-center gap-3">
            <span className="journey-icon"><MapPin size={20} /></span>
            <div>
              <p className="text-sm text-brand-600 font-bold">PUBLIC BOOKING TRACKER</p>
              <h1 className="text-2xl font-black">Track your service</h1>
            </div>
          </div>

          {error ? (
            <p className="mt-6 text-sm text-red-700" role="alert">{error}</p>
          ) : !booking ? (
            <p className="mt-6 muted">Loading tracking information...</p>
          ) : (
            <>
              <dl className="grid sm:grid-cols-2 gap-5 mt-7">
                <div><dt className="text-xs muted">Tracking number</dt><dd className="font-bold mt-1">{booking.trackingNumber}</dd></div>
                <div><dt className="text-xs muted">Current status</dt><dd className="font-bold mt-1">{booking.status}</dd></div>
                <div><dt className="text-xs muted">Service</dt><dd className="font-bold mt-1">{booking.service?.title || 'Sahulat service'}</dd></div>
                <div><dt className="text-xs muted">Appointment</dt><dd className="font-bold mt-1">{new Date(booking.scheduledAt).toLocaleString()}</dd></div>
              </dl>

              <div className="mt-7 border-t pt-5">
                <h2 className="font-bold">Status timeline</h2>
                <ol className="grid gap-3 mt-4">
                  {booking.statusHistory.map((item, index) => (
                    <li className="flex items-start gap-3" key={`${item.status}-${index}`}>
                      {index === booking.statusHistory.length - 1
                        ? <Clock3 size={17} className="text-brand-600 mt-0.5" />
                        : <CheckCircle2 size={17} className="text-brand-600 mt-0.5" />}
                      <span>
                        <b className="text-sm">{item.status}</b>
                        <span className="block muted text-xs mt-1">{new Date(item.timestamp).toLocaleString()}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
          <p className="muted text-xs mt-7">This public page shows service status only. It never displays your address, contact details, or account information.</p>
        </section>
      </div>
    </main>
  );
}
