import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Download, MapPin, MessageCircle, Printer, Receipt, RefreshCw, Search, Star } from 'lucide-react';
import Swal from 'sweetalert2';
import { api, useAuth } from '../context/AuthContext';

const statuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const transitions = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
};
const emptyFilters = { search: '', status: '', category: '', area: '' };

export default function Bookings() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [items, setItems] = useState([]);
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewDrafts, setReviewDrafts] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = isAdmin
        ? Object.fromEntries(Object.entries(appliedFilters).filter(([, value]) => value))
        : undefined;
      const response = await api.get(isAdmin ? '/admin/bookings' : '/bookings/my', params ? { params } : undefined);
      setItems(response.data);
      setError('');
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Bookings could not be loaded.';
      setError(message);
      Swal.fire('Could not load bookings', message, 'error');
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isAdmin) return;
    api.get('/services')
      .then((response) => setServices(response.data))
      .catch((requestError) => {
        const message = requestError.response?.data?.message || 'Service filter options could not be loaded.';
        setError(message);
        Swal.fire('Could not load filters', message, 'error');
      });
  }, [isAdmin]);

  const update = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      await load();
    } catch (requestError) {
      Swal.fire('Cannot update', requestError.response?.data?.message || 'Status update failed', 'error');
    }
  };

  const pay = async (booking) => {
    const confirmation = await Swal.fire({
      title: 'Pay from demo wallet?',
      text: `PKR ${booking.amount.toLocaleString()} will be deducted.`,
      showCancelButton: true,
      confirmButtonText: 'Pay now',
    });
    if (!confirmation.isConfirmed) return;

    try {
      const result = await api.post('/payments/wallet', {
        bookingId: booking._id,
        idempotencyKey: `${booking._id}-${Date.now()}`,
      });
      await Swal.fire('Payment successful', `Receipt: ${result.data.payment.receiptNumber}`, 'success');
      await load();
    } catch (requestError) {
      Swal.fire('Payment failed', requestError.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const submitReview = async (event, booking) => {
    event.preventDefault();
    const draft = reviewDrafts[booking._id] || { rating: 5, comment: '' };
    try {
      await api.post('/reviews', { booking: booking._id, rating: Number(draft.rating), comment: draft.comment });
      await Swal.fire('Review submitted', 'Thank you for rating your service provider.', 'success');
      await load();
    } catch (requestError) {
      Swal.fire('Review failed', requestError.response?.data?.message || 'Please try again.', 'error');
    }
  };

  const downloadCsv = () => {
    const fields = ['Tracking number', 'Service', 'Category', 'Customer', 'Provider', 'Area', 'Address', 'Scheduled', 'Status', 'Amount (PKR)'];
    const escapeCell = (value) => {
      const text = String(value ?? '');
      const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = items.map((booking) => [
      booking.trackingNumber,
      booking.service?.title,
      booking.service?.category,
      booking.customer?.name,
      booking.provider?.name,
      booking.service?.serviceArea,
      booking.address,
      booking.scheduledAt ? new Date(booking.scheduledAt).toLocaleString() : '',
      booking.status,
      booking.amount,
    ]);
    const csv = [fields, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `sahulat-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setAppliedFilters({ ...filters, search: filters.search.trim() });
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
  };

  const categories = [...new Set(services.map((service) => service.category).filter(Boolean))].sort();
  const areas = [...new Set(services.map((service) => service.serviceArea).filter(Boolean))].sort();

  return (
    <main className="container py-10">
      <p className="text-sm text-brand-600 font-bold">BOOKING MANAGEMENT</p>
      <h1 className="text-3xl font-black mt-1">
        {isAdmin ? 'All bookings' : user.role === 'provider' ? 'Assigned jobs' : 'My bookings'}
      </h1>
      <p className="muted mt-2">Track booking status and follow the service journey.</p>

      {isAdmin && (
        <form onSubmit={applyFilters} className="card p-5 mt-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="text-sm font-semibold lg:col-span-2">
            Search bookings
            <input
              className="field mt-1"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Tracking, address, customer, provider..."
              maxLength={100}
            />
          </label>
          <label className="text-sm font-semibold">
            Status
            <select className="field mt-1" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
              <option value="">All statuses</option>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Category
            <select className="field mt-1" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Area
            <select className="field mt-1" value={filters.area} onChange={(event) => setFilters({ ...filters, area: event.target.value })}>
              <option value="">All areas</option>
              {areas.map((area) => <option key={area} value={area}>{area}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5 admin-report-actions">
            <button type="submit" className="btn btn-primary"><Search size={16} /> Apply filters</button>
            <button type="button" className="btn btn-light" onClick={clearFilters}><RefreshCw size={15} /> Clear</button>
            <button type="button" className="btn btn-light" onClick={downloadCsv} disabled={!items.length}><Download size={15} /> Export CSV</button>
            <button type="button" className="btn btn-light" onClick={() => window.print()} disabled={!items.length}><Printer size={15} /> Print / Save PDF</button>
            <span className="muted self-center text-sm">{items.length} booking{items.length === 1 ? '' : 's'}</span>
          </div>
        </form>
      )}

      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}

      <div className="grid gap-4 mt-7">
        {items.map((booking) => (
          <article className="card p-5" key={booking._id}>
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <span className="pill">{booking.status}</span>
                <h2 className="font-bold text-lg mt-3">{booking.service?.title || 'Service booking'}</h2>
                <p className="text-xs muted mt-1">Tracking: {booking.trackingNumber}</p>
                {booking.service?.category && <p className="text-xs muted mt-1">{booking.service.category} · {booking.service.serviceArea}</p>}
              </div>
              <div className="text-right">
                <b>PKR {booking.amount?.toLocaleString()}</b>
                <p className="text-xs muted mt-1">{new Date(booking.scheduledAt).toLocaleString()}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-sm mt-5 text-slate-500">
              <span className="flex gap-2"><MapPin size={16} /> {booking.address}</span>
              <span className="flex gap-2"><CalendarDays size={16} /> {booking.customer?.name || 'Customer'}</span>
              <span className="flex items-center gap-2">
                <span>Provider: {booking.provider?.name || 'Not assigned'}</span>
                {booking.providerIsVerified && <span className="pill">Verified</span>}
                {booking.providerRating?.count > 0 && <span className="pill flex items-center gap-1"><Star size={12} fill="currentColor" /> {booking.providerRating.average} ({booking.providerRating.count})</span>}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-5">
              {user.role === 'provider' && (transitions[booking.status] || []).filter((status) => status !== 'Cancelled').map((status) => (
                <button key={status} onClick={() => update(booking._id, status)} className="btn btn-primary">Move to {status}</button>
              ))}
              {isAdmin && (transitions[booking.status] || []).map((status) => (
                <button key={status} onClick={() => update(booking._id, status)} className="btn btn-light">Set {status}</button>
              ))}
              {user.role === 'customer' && ['Requested', 'Accepted'].includes(booking.status) && (
                <button onClick={() => update(booking._id, 'Cancelled')} className="btn btn-light">Cancel booking</button>
              )}
              {user.role === 'customer' && booking.status === 'Completed' && (
                <button onClick={() => pay(booking)} className="btn btn-primary">Pay from wallet</button>
              )}
              {['customer', 'provider'].includes(user.role) && booking.provider && booking.status !== 'Cancelled' && (
                <Link to={`/messages?booking=${booking._id}`} className="btn btn-light"><MessageCircle size={15} /> Message {user.role === 'customer' ? 'provider' : 'customer'}</Link>
              )}
              {(user.role === 'customer' || isAdmin) && booking.isPaid && (
                <Link to={`/bookings/${booking._id}/receipt`} className="btn btn-light"><Receipt size={16} /> Receipt</Link>
              )}
            </div>

            {user.role === 'customer' && booking.status === 'Completed' && booking.provider && (
              <section className="mt-5 border-t pt-4">
                <h3 className="font-bold text-sm">Provider feedback</h3>
                {booking.review ? (
                  <p className="muted text-sm mt-2">Your rating: {booking.review.rating}/5{booking.review.comment ? ` · ${booking.review.comment}` : ''}</p>
                ) : (
                  <form className="grid sm:grid-cols-[150px_1fr_auto] gap-3 mt-3" onSubmit={(event) => submitReview(event, booking)}>
                    <label className="text-sm font-semibold">
                      Rating
                      <select
                        className="field mt-1"
                        value={reviewDrafts[booking._id]?.rating || 5}
                        onChange={(event) => setReviewDrafts({ ...reviewDrafts, [booking._id]: { ...reviewDrafts[booking._id], rating: event.target.value } })}
                      >
                        {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold">
                      Comment (optional)
                      <input
                        className="field mt-1"
                        maxLength={1000}
                        value={reviewDrafts[booking._id]?.comment || ''}
                        onChange={(event) => setReviewDrafts({ ...reviewDrafts, [booking._id]: { ...reviewDrafts[booking._id], comment: event.target.value } })}
                      />
                    </label>
                    <button className="btn btn-light sm:self-end"><Star size={15} /> Submit review</button>
                  </form>
                )}
              </section>
            )}

            <div className="mt-5 border-t pt-4">
              <p className="text-xs font-bold text-slate-500 mb-3">STATUS HISTORY</p>
              <div className="flex flex-wrap gap-2">
                {booking.statusHistory?.map((history, index) => (
                  <span className="text-xs bg-slate-50 rounded-lg px-3 py-2" key={`${history.status}-${index}`}>
                    {history.status} · {new Date(history.timestamp).toLocaleString()}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
        {!loading && !items.length && (
          <div className="card p-10 text-center muted">{error ? 'Bookings are unavailable.' : 'No bookings match these filters.'}</div>
        )}
        {loading && <div className="card p-10 text-center muted">Loading bookings...</div>}
      </div>
    </main>
  );
}
