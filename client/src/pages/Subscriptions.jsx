import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, CreditCard, Info, ShieldCheck, Sparkles } from 'lucide-react';
import { api, useAuth } from '../context/AuthContext';

const statusNames = { pending: 'Awaiting review', active: 'Approved', declined: 'Not approved', cancelled: 'Cancelled' };

export default function Subscriptions() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [subscription, setSubscription] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isAdmin) {
        const response = await api.get('/admin/subscriptions');
        setRequests(response.data);
      } else {
        const response = await api.get('/subscriptions/mine');
        setSubscription(response.data);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Subscription information could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const request = async () => {
    setSavingId('self');
    setError('');
    setNotice('');
    try {
      await api.post('/subscriptions/request', {});
      setNotice('Your subscription request is awaiting admin review. No payment has been taken.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Subscription request could not be submitted.');
    } finally {
      setSavingId('');
    }
  };

  const cancel = async () => {
    setSavingId('self');
    setError('');
    setNotice('');
    try {
      await api.patch('/subscriptions/cancel');
      setNotice('Your subscription request was cancelled.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Subscription could not be cancelled.');
    } finally {
      setSavingId('');
    }
  };

  const decide = async (item, status) => {
    setSavingId(String(item._id));
    setError('');
    setNotice('');
    try {
      await api.patch(`/admin/subscriptions/${item._id}`, { status });
      setNotice(`Request for ${item.customer?.name || 'customer'} was marked ${status}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Subscription request could not be updated.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">{isAdmin ? 'MEMBERSHIP ADMIN' : 'MEMBERSHIP'}</span><h1>{isAdmin ? 'Subscription requests' : 'Subscriptions'}</h1><p>{isAdmin ? 'Review membership requests and record a decision.' : 'Manage your Sahulat Plus request.'}</p></div>
        <span className="app-page-heading-icon"><CreditCard size={21} /></span>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
      {notice && <div className="app-alert app-alert-success" role="status">{notice}<button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}
      <div className="subscription-disclaimer"><Info size={16} /><span>This app does not process subscription payments. Requests and approvals are recorded here; no charge is made and no paid benefit is activated by this demo.</span></div>

      {isAdmin ? (
        <section className="subscription-request-list">
          {loading ? <div className="app-panel app-empty-state">Loading requests…</div>
            : requests.length ? requests.map((item) => (
              <article className="app-panel subscription-request-card" key={item._id}>
                <div className="subscription-plan-icon"><Sparkles size={20} /></div>
                <div className="subscription-request-copy"><b>{item.customer?.name || 'Customer'}</b><span>{item.customer?.email}</span><small>{item.plan.replace('-', ' ')} · {item.billingPeriod} · Requested {new Date(item.requestedAt).toLocaleDateString()}</small></div>
                <span className={`complaint-status complaint-${item.status}`}>{statusNames[item.status]}</span>
                <div className="subscription-admin-actions">
                  {item.status === 'pending' && <><button className="btn btn-primary" type="button" disabled={savingId === String(item._id)} onClick={() => decide(item, 'active')}>Approve request</button><button className="btn btn-light" type="button" disabled={savingId === String(item._id)} onClick={() => decide(item, 'declined')}>Decline</button></>}
                  {item.status === 'active' && <button className="btn btn-danger-light" type="button" disabled={savingId === String(item._id)} onClick={() => decide(item, 'cancelled')}>Cancel approval</button>}
                </div>
              </article>
            )) : <div className="app-panel app-empty-state"><CreditCard size={24} /><b>No subscription requests</b><span>Customer requests will appear here for review.</span></div>}
        </section>
      ) : (
        <section className="subscription-customer-layout">
          <article className="subscription-plan-card">
            <span className="subscription-plan-icon"><Sparkles size={22} /></span>
            <span className="app-page-kicker">MEMBERSHIP REQUEST</span>
            <h2>Sahulat Plus</h2>
            <p>Request a membership review. Any fees or terms must be confirmed outside this app before approval.</p>
            <ul><li><BadgeCheck size={15} /> Membership request tracked in your account</li><li><ShieldCheck size={15} /> Admin review and recorded decision</li></ul>
            {loading ? <span className="subscription-state">Checking your request…</span> : subscription ? (
              <div className="subscription-current">
                <span className={`complaint-status complaint-${subscription.status}`}>{statusNames[subscription.status]}</span>
                <small>Last updated {new Date(subscription.updatedAt).toLocaleString()}</small>
                {['pending', 'active'].includes(subscription.status) && <button type="button" className="btn btn-light" disabled={savingId === 'self'} onClick={cancel}>Cancel request</button>}
                {subscription.status === 'declined' && <button type="button" className="btn btn-primary" disabled={savingId === 'self'} onClick={request}>Request review again</button>}
              </div>
            ) : <button type="button" className="btn btn-primary" disabled={savingId === 'self'} onClick={request}>{savingId === 'self' ? 'Submitting…' : 'Request membership review'}</button>}
          </article>
          <aside className="app-panel subscription-summary"><h3>How it works</h3><ol><li>Submit a membership request.</li><li>An admin records the review outcome.</li><li>Confirm any terms or payment outside the app.</li></ol><p>No payment details are collected or stored.</p></aside>
        </section>
      )}
    </main>
  );
}
