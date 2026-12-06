import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, CheckCheck, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import { api, useAuth } from '../context/AuthContext';

export default function Messages() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedBooking = searchParams.get('booking') || '';
  const [bookings, setBookings] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const conversations = useMemo(
    () => bookings.filter((booking) => booking.provider && booking.status !== 'Cancelled'),
    [bookings],
  );
  const selected = conversations.find((booking) => booking._id === selectedId) || conversations[0];
  const counterpart = selected && (user.role === 'customer' ? selected.provider : selected.customer);

  const loadBookings = useCallback(async () => {
    try {
      const response = await api.get('/bookings/my');
      setBookings(response.data);
      setSelectedId((current) => current && response.data.some((booking) => booking._id === current)
        ? current
        : response.data.find((booking) => booking._id === requestedBooking && booking.provider && booking.status !== 'Cancelled')?._id
          || response.data.find((booking) => booking.provider && booking.status !== 'Cancelled')?._id || '');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your conversations could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [requestedBooking]);

  const loadMessages = useCallback(async (bookingId) => {
    if (!bookingId) return;
    try {
      const response = await api.get(`/messages/${bookingId}`);
      setMessages(response.data);
      setError('');
      window.dispatchEvent(new Event('sahulat:messages:refresh'));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Messages could not be loaded.');
    }
  }, []);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  useEffect(() => {
    if (!selected?._id) {
      setMessages([]);
      return undefined;
    }
    loadMessages(selected._id);
    const timer = window.setInterval(() => loadMessages(selected._id), 12000);
    return () => window.clearInterval(timer);
  }, [selected?._id, loadMessages]);

  useEffect(() => {
    const refresh = () => loadMessages(selected?._id);
    window.addEventListener('sahulat:notifications:refresh', refresh);
    return () => window.removeEventListener('sahulat:notifications:refresh', refresh);
  }, [loadMessages, selected?._id]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!selected || !draft.trim()) return;
    setSending(true);
    setError('');
    try {
      const response = await api.post(`/messages/${selected._id}`, { body: draft.trim() });
      setMessages((current) => [...current, response.data]);
      setDraft('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">PRIVATE BOOKING CHAT</span><h1>Messages</h1><p>Coordinate details with the other participant on an assigned booking.</p></div>
        <span className="app-page-heading-icon"><MessageCircle size={21} /></span>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={() => selected?._id ? loadMessages(selected._id) : loadBookings()}>Retry</button></div>}

      <section className="message-workspace">
        <aside className="message-thread-list">
          <div className="message-thread-heading"><b>Your bookings</b><span>{conversations.length}</span></div>
          {loading ? <div className="app-empty-state">Loading conversations…</div>
            : conversations.length ? conversations.map((booking) => {
              const other = user.role === 'customer' ? booking.provider : booking.customer;
              return (
                <button type="button" className={`message-thread-item${selected?._id === booking._id ? ' active' : ''}`} key={booking._id} onClick={() => setSelectedId(booking._id)}>
                  <span className="message-avatar">{other?.avatarUrl ? <img src={other.avatarUrl} alt="" /> : other?.name?.trim()?.[0]?.toUpperCase() || 'S'}</span>
                  <span><b>{other?.name || 'Service participant'}</b><small>{booking.service?.title || 'Service booking'} · {booking.trackingNumber}</small></span>
                </button>
              );
            }) : <div className="app-empty-state"><MessageCircle size={24} /><b>No conversations yet</b><span>Messages open after a provider is assigned to a booking.</span><Link to="/bookings">View bookings <ArrowUpRight size={14} /></Link></div>}
        </aside>

        <section className="message-chat-panel" aria-label="Conversation">
          {selected ? (
            <>
              <header className="message-chat-header">
                <span className="message-avatar">{counterpart?.avatarUrl ? <img src={counterpart.avatarUrl} alt="" /> : counterpart?.name?.trim()?.[0]?.toUpperCase() || 'S'}</span>
                <div><b>{counterpart?.name || 'Service participant'}</b><small><ShieldCheck size={12} /> Booking {selected.trackingNumber} · {selected.status}</small></div>
              </header>
              <div className="message-chat-history" aria-live="polite">
                {messages.map((message) => {
                  const own = String(message.sender?._id || message.sender) === String(user.id);
                  return (
                    <article className={`message-bubble${own ? ' own' : ''}`} key={message._id}>
                      <p>{message.body}</p><small>{own ? <ArrowUpRight size={11} /> : <ArrowDownLeft size={11} />}{new Date(message.createdAt).toLocaleString()}</small>
                    </article>
                  );
                })}
                {!messages.length && <div className="app-empty-state"><MessageCircle size={24} /><b>Start the conversation</b><span>Keep booking coordination in Sahulat.</span></div>}
              </div>
              <form className="message-compose" onSubmit={sendMessage}>
                <textarea className="field" rows="2" maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message…" aria-label="Write a message" required />
                <div><span>{draft.length}/2000 · Messages are limited to booking participants.</span><button className="btn btn-primary" type="submit" disabled={sending || !draft.trim()}><Send size={15} />{sending ? 'Sending…' : 'Send'}</button></div>
              </form>
            </>
          ) : <div className="app-empty-state message-no-thread"><CheckCheck size={25} /><b>Secure booking conversations</b><span>Once a provider is assigned, you can message them here.</span><Link to="/services">Find a service <ArrowUpRight size={14} /></Link></div>}
        </section>
      </section>
    </main>
  );
}
