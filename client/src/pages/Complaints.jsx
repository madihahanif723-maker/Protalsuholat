import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, ClipboardList, LifeBuoy, ShieldCheck } from 'lucide-react';
import { api, useAuth } from '../context/AuthContext';

const categories = ['Service quality', 'Provider conduct', 'Scheduling', 'Payment', 'Other'];
const statuses = ['open', 'in_review', 'resolved', 'closed'];

export default function Complaints() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [complaints, setComplaints] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState({ booking: '', category: categories[0], subject: '', description: '' });
  const [adminDrafts, setAdminDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [complaintResponse, bookingResponse] = await Promise.all([
        api.get('/complaints'),
        isAdmin ? Promise.resolve({ data: [] }) : api.get('/bookings/my'),
      ]);
      setComplaints(complaintResponse.data);
      setBookings(bookingResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Complaints could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const submitComplaint = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.post('/complaints', form);
      setForm({ booking: '', category: categories[0], subject: '', description: '' });
      setNotice('Your complaint was submitted for review.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Complaint could not be submitted.');
    } finally {
      setSaving(false);
    }
  };

  const updateComplaint = async (complaint) => {
    const draft = adminDrafts[complaint._id] || { status: complaint.status, adminNote: complaint.adminNote || '' };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.patch(`/complaints/${complaint._id}`, draft);
      setNotice(`Complaint ${complaint._id.slice(-6)} was updated.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Complaint could not be updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">{isAdmin ? 'CUSTOMER CARE' : 'WE’RE HERE TO HELP'}</span><h1>{isAdmin ? 'Complaints inbox' : 'Complaints'}</h1><p>{isAdmin ? 'Review customer cases and record a clear resolution.' : 'Tell us about an issue with one of your bookings.'}</p></div>
        <span className="app-page-heading-icon"><LifeBuoy size={21} /></span>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
      {notice && <div className="app-alert app-alert-success" role="status">{notice}<button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}

      {!isAdmin && (
        <form className="app-panel complaint-form" onSubmit={submitComplaint}>
          <div className="app-section-heading"><div><span className="app-page-kicker">OPEN A SUPPORT CASE</span><h2>Submit a complaint</h2></div><ShieldCheck size={18} /></div>
          {bookings.length ? (
            <>
              <label>Related booking<select className="field" value={form.booking} required onChange={(event) => setForm({ ...form, booking: event.target.value })}><option value="">Select a booking</option>{bookings.map((booking) => <option value={booking._id} key={booking._id}>{booking.service?.title || 'Service'} · {booking.trackingNumber} ({booking.status})</option>)}</select></label>
              <div className="complaint-form-row"><label>Category<select className="field" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Subject<input className="field" value={form.subject} minLength={4} maxLength={120} required onChange={(event) => setForm({ ...form, subject: event.target.value })} /></label></div>
              <label>What happened?<textarea className="field" rows="4" value={form.description} minLength={10} maxLength={3000} required onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Share the details that will help us review your case." /></label>
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit complaint'} <ArrowRight size={15} /></button>
            </>
          ) : <div className="app-empty-state"><AlertCircle size={23} /><b>No booking to reference</b><span>Complaints are linked to a booking. Make a service request first.</span><Link to="/services">Browse services <ArrowRight size={14} /></Link></div>}
        </form>
      )}

      <section className="app-page-section">
        <div className="app-section-heading"><div><span className="app-page-kicker">{isAdmin ? 'CASE MANAGEMENT' : 'CASE HISTORY'}</span><h2>{isAdmin ? 'All complaints' : 'Your submissions'} <span>{complaints.length}</span></h2></div></div>
        {loading ? <div className="app-panel app-empty-state">Loading complaints…</div>
          : complaints.length ? <div className="complaint-list">{complaints.map((complaint) => {
            const draft = adminDrafts[complaint._id] || { status: complaint.status, adminNote: complaint.adminNote || '' };
            return (
              <article className="app-panel complaint-card" key={complaint._id}>
                <header><span className="complaint-icon"><ClipboardList size={17} /></span><div><span className={`complaint-status complaint-${complaint.status}`}>{complaint.status.replace('_', ' ')}</span><h3>{complaint.subject}</h3><small>{complaint.category} · {complaint.booking?.service?.title || 'Booking'} · {complaint.booking?.trackingNumber}</small></div></header>
                <p>{complaint.description}</p>
                {isAdmin && <div className="complaint-customer-info">Submitted by {complaint.customer?.name} · {complaint.customer?.email}</div>}
                {isAdmin ? (
                  <div className="complaint-admin-actions">
                    <label>Status<select className="field" value={draft.status} onChange={(event) => setAdminDrafts({ ...adminDrafts, [complaint._id]: { ...draft, status: event.target.value } })}>{statuses.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select></label>
                    <label>Admin note<textarea className="field" rows="2" maxLength={1000} value={draft.adminNote} onChange={(event) => setAdminDrafts({ ...adminDrafts, [complaint._id]: { ...draft, adminNote: event.target.value } })} placeholder="Resolution or follow-up notes" /></label>
                    <button className="btn btn-primary" type="button" disabled={saving} onClick={() => updateComplaint(complaint)}>Save case</button>
                  </div>
                ) : complaint.adminNote ? <div className="complaint-response"><b>Support update</b><span>{complaint.adminNote}</span></div> : null}
                <footer>Opened {new Date(complaint.createdAt).toLocaleString()}{complaint.reviewedAt && ` · Updated ${new Date(complaint.reviewedAt).toLocaleString()}`}</footer>
              </article>
            );
          })}</div> : <div className="app-panel app-empty-state"><LifeBuoy size={24} /><b>No complaints yet</b><span>{isAdmin ? 'New customer cases will appear here.' : 'Your submitted cases and their status will appear here.'}</span></div>}
      </section>
    </main>
  );
}
