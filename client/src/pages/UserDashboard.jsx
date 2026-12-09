import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Search, UserRound } from 'lucide-react';
import { api } from '../context/AuthContext';

export default function UserDashboard({ user }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/bookings/my');
      setBookings(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your requests could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <main className="container dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow"><span className="eyebrow-line" />YOUR SAHULAT ACCOUNT</div>
          <h1>Welcome, {user.name?.split(' ')[0] || 'there'}.</h1>
          <p>Manage your profile, submit service requests and follow their progress.</p>
        </div>
        <div className="welcome-actions">
          <Link to="/services" className="btn btn-primary dashboard-action">Find a service <Search size={16} /></Link>
          <Link to="/profile" className="btn btn-light"><UserRound size={16} /> My profile</Link>
        </div>
      </section>

      <section className="panel-card recent-card">
        <div className="panel-heading recent-heading">
          <div><span className="panel-kicker">MY REQUESTS</span><h2>Service request history</h2></div>
          <Link to="/bookings" className="text-link">View all <ArrowUpRight size={15} /></Link>
        </div>
        {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
        {loading ? <div className="recent-loading"><span /><span /><span /></div>
          : bookings.length ? (
            <div className="recent-table-wrap">
              <table className="recent-table">
                <thead><tr><th>SERVICE</th><th>TRACKING NUMBER</th><th>DATE</th><th>STATUS</th></tr></thead>
                <tbody>{bookings.slice(0, 10).map((booking) => (
                  <tr key={booking._id}>
                    <td><span className="service-avatar">{(booking.service?.title || 'S')[0]}</span><b>{booking.service?.title || 'Service request'}</b></td>
                    <td className="tracking-cell">{booking.trackingNumber}</td>
                    <td>{booking.scheduledAt ? new Date(booking.scheduledAt).toLocaleDateString() : '—'}</td>
                    <td><span className={`booking-status status-${booking.status?.toLowerCase().replaceAll(' ', '-')}`}>{booking.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : (
            <div className="recent-empty"><span className="empty-icon"><CalendarDays size={20} /></span><div><b>No service requests yet</b><p>Your requests and their latest status will appear here.</p></div><Link to="/services" className="btn btn-primary">Browse services <ArrowUpRight size={15} /></Link></div>
          )}
      </section>
    </main>
  );
}
