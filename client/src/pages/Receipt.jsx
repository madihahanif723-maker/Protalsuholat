import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Receipt as ReceiptIcon } from 'lucide-react';
import { api } from '../context/AuthContext';

export default function Receipt() {
  const { id } = useParams();
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/bookings/${id}/receipt`)
      .then((response) => setPayment(response.data))
      .catch((requestError) => {
        setError(requestError.response?.status === 404
          ? 'No receipt exists yet. Complete and pay this booking from the demo wallet to create one.'
          : requestError.response?.data?.message || 'The receipt could not be loaded.');
      });
  }, [id]);

  const booking = payment?.booking;

  return (
    <main className="container py-10">
      <div className="max-w-2xl mx-auto">
        <Link to="/bookings" className="text-link"><ArrowLeft size={16} /> Back to bookings</Link>
        <section className="card p-7 mt-5">
          <div className="flex items-center gap-3">
            <span className="journey-icon"><ReceiptIcon size={20} /></span>
            <div>
              <p className="text-sm text-brand-600 font-bold">SAHULAT PAYMENT</p>
              <h1 className="text-3xl font-black">Payment receipt</h1>
            </div>
          </div>

          {error ? (
            <p className="mt-6 text-sm text-red-700" role="alert">{error}</p>
          ) : !payment ? (
            <p className="mt-6 muted">Loading receipt...</p>
          ) : (
            <dl className="grid sm:grid-cols-2 gap-5 mt-7">
              <div><dt className="text-xs muted">Receipt number</dt><dd className="font-bold mt-1">{payment.receiptNumber}</dd></div>
              <div><dt className="text-xs muted">Payment status</dt><dd className="font-bold mt-1 capitalize">{payment.status}</dd></div>
              <div><dt className="text-xs muted">Service</dt><dd className="font-bold mt-1">{booking?.service?.title || 'Sahulat service'}</dd></div>
              <div><dt className="text-xs muted">Tracking number</dt><dd className="font-bold mt-1">{booking?.trackingNumber || '—'}</dd></div>
              <div><dt className="text-xs muted">Customer</dt><dd className="font-bold mt-1">{booking?.customer?.name || 'Customer'}</dd></div>
              <div><dt className="text-xs muted">Paid on</dt><dd className="font-bold mt-1">{new Date(payment.createdAt).toLocaleString()}</dd></div>
              <div><dt className="text-xs muted">Payment method</dt><dd className="font-bold mt-1">Sahulat demo wallet</dd></div>
              <div><dt className="text-xs muted">Amount</dt><dd className="font-bold text-xl mt-1">PKR {Number(payment.amount).toLocaleString()}</dd></div>
            </dl>
          )}
          <p className="muted text-xs mt-7">This is a simulated payment receipt for the Sahulat demo. It is not proof of a real-money transaction.</p>
        </section>
      </div>
    </main>
  );
}
