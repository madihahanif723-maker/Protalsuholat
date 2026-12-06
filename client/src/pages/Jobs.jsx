import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Check, Clock3, MapPin, Plus, Send, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import { api, useAuth } from '../context/AuthContext';

const initialJob = {
  title: '',
  description: '',
  category: 'Home Repair',
  location: '',
  budgetMin: '',
  budgetMax: '',
  preferredDate: '',
};

const initialQuote = { amount: '', estimatedDays: '1', message: '' };
const currency = (amount) => `PKR ${Number(amount || 0).toLocaleString()}`;
const localDateTime = (value) => new Date(value).toLocaleString(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function JobStatus({ status }) {
  return <span className={`job-status job-status-${status}`}>{status}</span>;
}

function QuoteCard({ quote, onAccept, busy }) {
  return (
    <article className="job-quote">
      <div className="job-quote-provider">
        <span className="job-provider-avatar">
          {quote.provider?.avatarUrl
            ? <img src={quote.provider.avatarUrl} alt="" />
            : quote.provider?.name?.trim()?.[0]?.toUpperCase() || 'P'}
        </span>
        <div><b>{quote.provider?.name || 'Verified provider'}</b><span><ShieldCheck size={12} /> Verified provider</span></div>
      </div>
      <div className="job-quote-offer"><b>{currency(quote.amount)}</b><span><Clock3 size={13} /> {quote.estimatedDays} {quote.estimatedDays === 1 ? 'day' : 'days'}</span></div>
      <p>{quote.message}</p>
      {quote.status === 'accepted' ? (
        <span className="job-accepted-label"><Check size={14} /> Accepted</span>
      ) : quote.status === 'rejected' ? (
        <span className="job-muted-label">Not selected</span>
      ) : (
        <button type="button" className="btn btn-primary job-accept-button" disabled={busy} onClick={() => onAccept(quote)}>
          Accept quote <ArrowUpRight size={14} />
        </button>
      )}
    </article>
  );
}

function CustomerJobCard({ job, onCancel, onAccept, busy }) {
  return (
    <article className="job-card">
      <div className="job-card-heading">
        <div><span className="job-category">{job.category}</span><h2>{job.title}</h2></div>
        <JobStatus status={job.status} />
      </div>
      <p className="job-description">{job.description}</p>
      <div className="job-meta">
        <span><MapPin size={14} />{job.location}</span>
        <span><CalendarDays size={14} />{localDateTime(job.preferredDate)}</span>
        <span>{currency(job.budgetMin)} – {currency(job.budgetMax)}</span>
      </div>
      {job.acceptedProvider && (
        <div className="job-awarded-provider">
          <div><b>Selected provider</b><span>{job.acceptedProvider.name}</span></div>
          <a href={`tel:${job.acceptedProvider.phone}`}>Call provider</a>
        </div>
      )}
      <div className="job-quotes-heading"><b>Provider quotes</b><span>{job.quotes.length} {job.quotes.length === 1 ? 'offer' : 'offers'}</span></div>
      {job.quotes.length ? (
        <div className="job-quote-list">
          {job.quotes.map((quote) => (
            <QuoteCard key={quote._id} quote={quote} busy={busy} onAccept={(item) => onAccept(job, item)} />
          ))}
        </div>
      ) : <p className="job-empty-quotes">Quotes from verified providers will appear here.</p>}
      {job.status === 'open' && <button type="button" className="job-cancel-link" disabled={busy} onClick={() => onCancel(job)}>Close this listing</button>}
    </article>
  );
}

function ProviderJobCard({ job, providerId, quote, onQuoteChange, onSubmit, busy }) {
  const existingQuote = job.quotes.find((item) => String(item.provider?._id || item.provider) === String(providerId));
  const draft = quote || initialQuote;

  return (
    <article className="job-card">
      <div className="job-card-heading">
        <div><span className="job-category">{job.category}</span><h2>{job.title}</h2></div>
        <JobStatus status={job.status} />
      </div>
      <p className="job-description">{job.description}</p>
      <div className="job-meta">
        <span><MapPin size={14} />{job.location}</span>
        <span><CalendarDays size={14} />{localDateTime(job.preferredDate)}</span>
        <span>Budget: {currency(job.budgetMin)} – {currency(job.budgetMax)}</span>
      </div>
      <div className="job-customer"><span className="job-provider-avatar">{job.customer?.name?.trim()?.[0]?.toUpperCase() || 'C'}</span><span>Posted by <b>{job.customer?.name || 'Customer'}</b></span></div>
      {existingQuote ? (
        <>
          {job.status === 'awarded' && job.customer?.phone && (
            <div className="job-awarded-provider">
              <div><b>Customer contact</b><span>{job.customer.name}</span></div>
              <a href={`tel:${job.customer.phone}`}>Call customer</a>
            </div>
          )}
          <div className="job-own-quote"><Check size={15} /> Your quote: <b>{currency(existingQuote.amount)}</b><span>· {existingQuote.estimatedDays} days · {existingQuote.status === 'accepted' ? 'Accepted' : 'Awaiting customer'}</span></div>
        </>
      ) : (
        <form className="job-quote-form" onSubmit={(event) => onSubmit(event, job)}>
          <div className="job-quote-form-fields">
            <label>Quote amount (PKR)<input className="field" type="number" min="1" max="10000000" step="1" required value={draft.amount} onChange={(event) => onQuoteChange(job._id, 'amount', event.target.value)} placeholder="e.g. 8500" /></label>
            <label>Estimated days<input className="field" type="number" min="1" max="365" step="1" required value={draft.estimatedDays} onChange={(event) => onQuoteChange(job._id, 'estimatedDays', event.target.value)} /></label>
          </div>
          <label>Message to customer<textarea className="field" minLength="10" maxLength="1000" required rows="3" value={draft.message} onChange={(event) => onQuoteChange(job._id, 'message', event.target.value)} placeholder="Explain what is included in your quote." /></label>
          <button type="submit" className="btn btn-primary job-quote-submit" disabled={busy}><Send size={14} /> Send quote</button>
        </form>
      )}
    </article>
  );
}

export default function Jobs() {
  const { user } = useAuth();
  const isCustomer = user.role === 'customer';
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(initialJob);
  const [quoteDrafts, setQuoteDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const minimumDate = useMemo(() => {
    const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    date.setMinutes(date.getMinutes() + 30);
    return date.toISOString().slice(0, 16);
  }, []);
  const openCount = jobs.filter((job) => job.status === 'open').length;
  const acceptedCount = jobs.filter((job) => job.status === 'awarded').length;

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/jobs');
      setJobs(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Job listings could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  const createJob = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post('/jobs', {
        ...form,
        budgetMin: Number(form.budgetMin),
        budgetMax: Number(form.budgetMax),
        preferredDate: new Date(form.preferredDate).toISOString(),
      });
      setForm(initialJob);
      await loadJobs();
      await Swal.fire('Job posted', 'Verified providers can now send you quotes.', 'success');
    } catch (requestError) {
      Swal.fire('Could not post job', requestError.response?.data?.message || 'Please check the details and try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const cancelJob = async (job) => {
    const confirmation = await Swal.fire({
      title: 'Close this job listing?',
      text: 'Providers will no longer be able to submit quotes.',
      showCancelButton: true,
      confirmButtonText: 'Close listing',
    });
    if (!confirmation.isConfirmed) return;
    setBusy(true);
    try {
      await api.patch(`/jobs/${job._id}/cancel`);
      await loadJobs();
    } catch (requestError) {
      Swal.fire('Could not close listing', requestError.response?.data?.message || 'Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const acceptQuote = async (job, quote) => {
    const confirmation = await Swal.fire({
      title: 'Accept this quote?',
      text: `${currency(quote.amount)} · ${quote.estimatedDays} ${quote.estimatedDays === 1 ? 'day' : 'days'}. This closes the listing to other quotes.`,
      showCancelButton: true,
      confirmButtonText: 'Accept quote',
    });
    if (!confirmation.isConfirmed) return;
    setBusy(true);
    try {
      await api.patch(`/jobs/${job._id}/quotes/${quote._id}/accept`);
      await loadJobs();
      await Swal.fire('Quote accepted', 'You can now coordinate the next steps with your provider.', 'success');
    } catch (requestError) {
      Swal.fire('Could not accept quote', requestError.response?.data?.message || 'Please refresh and try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const updateQuoteDraft = (jobId, key, value) => {
    setQuoteDrafts((drafts) => ({
      ...drafts,
      [jobId]: { ...initialQuote, ...drafts[jobId], [key]: value },
    }));
  };

  const submitQuote = async (event, job) => {
    event.preventDefault();
    const draft = quoteDrafts[job._id] || initialQuote;
    setBusy(true);
    try {
      await api.post(`/jobs/${job._id}/quotes`, {
        amount: Number(draft.amount),
        estimatedDays: Number(draft.estimatedDays),
        message: draft.message,
      });
      await loadJobs();
      await Swal.fire('Quote sent', 'The customer will be notified of your offer.', 'success');
    } catch (requestError) {
      Swal.fire('Could not send quote', requestError.response?.data?.message || 'Please check the details and try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container jobs-page">
      <header className="jobs-header">
        <div>
          <span className="jobs-eyebrow"><BriefcaseBusiness size={14} /> SAHULAT JOB MARKETPLACE</span>
          <h1>{isCustomer ? 'Tell us what you need.' : 'Find your next job.'}</h1>
          <p>{isCustomer
            ? 'Post a service request, compare provider quotes, and choose the offer that works for you.'
            : 'Browse open requests from customers and send a clear, competitive quote.'}</p>
        </div>
        <span className="jobs-count">{isCustomer ? `${jobs.length} your listings` : `${openCount} open · ${acceptedCount} accepted`}</span>
      </header>

      {error && <div className="jobs-error" role="alert">{error}<button type="button" onClick={loadJobs}>Try again</button></div>}

      {isCustomer && (
        <section className="job-create-card">
          <div className="job-create-heading"><span><Plus size={17} /></span><div><h2>Post a new job</h2><p>Share the details so providers can prepare an accurate quote.</p></div></div>
          <form className="job-create-form" onSubmit={createJob}>
            <label>Job title<input className="field" required minLength="4" maxLength="120" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Fix a leaking kitchen tap" /></label>
            <label>Service category<select className="field" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Home Repair', 'Home Cleaning', 'Appliance Repair', 'Health', 'Personal Care'].map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="job-form-wide">Description<textarea className="field" required minLength="10" maxLength="3000" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the work, materials, access instructions or other useful details." /></label>
            <label>Location<input className="field" required minLength="4" maxLength="300" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Area, city (e.g. Gulshan, Karachi)" /></label>
            <label>Preferred date and time<input className="field" required type="datetime-local" min={minimumDate} value={form.preferredDate} onChange={(event) => setForm({ ...form, preferredDate: event.target.value })} /></label>
            <label>Minimum budget (PKR)<input className="field" required type="number" min="0" max="10000000" step="1" value={form.budgetMin} onChange={(event) => setForm({ ...form, budgetMin: event.target.value })} placeholder="e.g. 3000" /></label>
            <label>Maximum budget (PKR)<input className="field" required type="number" min={form.budgetMin || 0} max="10000000" step="1" value={form.budgetMax} onChange={(event) => setForm({ ...form, budgetMax: event.target.value })} placeholder="e.g. 8000" /></label>
            <div className="job-form-wide job-form-actions"><span>Quotes are not payments or confirmed bookings. Accepting a quote will not charge your wallet.</span><button type="submit" className="btn btn-primary" disabled={busy}><Plus size={15} /> Post job</button></div>
          </form>
        </section>
      )}

      <section className="jobs-list">
        <div className="jobs-list-heading"><div><span className="jobs-eyebrow">{isCustomer ? 'YOUR REQUESTS' : 'OPEN AND ACCEPTED REQUESTS'}</span><h2>{isCustomer ? 'Your job listings' : 'Customer requests and accepted quotes'}</h2></div></div>
        {loading ? <div className="jobs-loading"><span /><span /></div> : jobs.length ? (
          <div className="jobs-grid">
            {jobs.map((job) => isCustomer
              ? <CustomerJobCard key={job._id} job={job} onCancel={cancelJob} onAccept={acceptQuote} busy={busy} />
              : <ProviderJobCard key={job._id} job={job} providerId={user.id} quote={quoteDrafts[job._id]} onQuoteChange={updateQuoteDraft} onSubmit={submitQuote} busy={busy} />)}
          </div>
        ) : (
          <div className="jobs-empty">
            <span><BriefcaseBusiness size={22} /></span>
            <b>{isCustomer ? 'No job listings yet' : 'No open jobs right now'}</b>
            <p>{isCustomer ? 'Post a job above when you need a service that is not covered by instant booking.' : 'Check back soon for new customer requests in the marketplace.'}</p>
          </div>
        )}
      </section>
    </main>
  );
}
