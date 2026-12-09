import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { api, useAuth } from '../context/AuthContext';
import CustomerDashboard from './CustomerDashboard';
import UserDashboard from './UserDashboard';
import SeniorDashboard from './SeniorDashboard';
import StaffDashboard from './StaffDashboard';
import {
  ArrowUpRight, BriefcaseBusiness, CalendarCheck, CalendarClock,
  Check, CircleDollarSign, ClipboardList, Clock3, RefreshCw, ShieldCheck,
  Sparkles, Users,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const statuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const statusColors = ['#d6a64b', '#4f9d83', '#5b83bc', '#3e855b', '#32876d', '#a2aaa7'];

const roleCopy = {
  admin: {
    eyebrow: 'PLATFORM OVERVIEW',
    title: 'Platform at a glance',
    description: 'A clear view of your marketplace and the people behind it.',
    action: 'Review providers',
    href: '/providers',
  },
  provider: {
    eyebrow: 'PROVIDER WORKSPACE',
    title: 'Your workday, made simple',
    description: 'Keep an eye on your jobs and every step of the service journey.',
    action: 'View my jobs',
    href: '/bookings',
  },
  customer: {
    eyebrow: 'YOUR SAHULAT',
    title: 'A better day starts here',
    description: 'Your home services and bookings, thoughtfully brought together.',
    action: 'Find a service',
    href: '/services',
  },
};

function getStatusCounts(role, data, bookings) {
  if (role === 'admin') {
    return statuses.map((name, index) => ({
      name,
      count: data?.statusCounts?.find((item) => item._id === name)?.count || 0,
      color: statusColors[index],
    }));
  }
  return statuses.map((name, index) => ({
    name,
    count: bookings.filter((booking) => booking.status === name).length,
    color: statusColors[index],
  }));
}

function LoadingCards() {
  return (
    <div className="stats-grid" aria-label="Loading dashboard data">
      {[1, 2, 3, 4].map((item) => <div className="stat-card skeleton-card" key={item}><span /><b /><i /></div>)}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  if (user.role === 'customer') return <CustomerDashboard user={user} />;
  if (user.role === 'user') return <UserDashboard user={user} />;
  if (user.role === 'senior') return <SeniorDashboard user={user} />;
  if (user.role === 'staff') return <StaffDashboard user={user} />;
  return <RoleDashboard user={user} />;
}

function RoleDashboard({ user }) {
  const [data, setData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dashboardRef = useRef(null);
  const copy = roleCopy[user.role] || roleCopy.customer;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (user.role === 'admin') {
        const [analytics, recentBookings] = await Promise.all([
          api.get('/admin/analytics'),
          api.get('/admin/bookings'),
        ]);
        setData(analytics.data);
        setBookings(recentBookings.data.slice(0, 5));
      } else {
        const response = await api.get('/bookings/my');
        setBookings(response.data);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Dashboard data could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      const revealItems = gsap.utils.toArray('.dashboard-reveal', dashboardRef.current);
      if (revealItems.length) {
        gsap.fromTo(revealItems,
          { autoAlpha: 0, y: 18 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power2.out',
            scrollTrigger: { trigger: dashboardRef.current, start: 'top 88%', once: true },
            clearProps: 'all',
          },
        );
      }
      const bars = gsap.utils.toArray('.status-bar-fill', dashboardRef.current);
      if (bars.length) {
        gsap.fromTo(bars, { scaleX: 0 }, {
          scaleX: 1, duration: 0.8, stagger: 0.08, ease: 'power2.out',
          transformOrigin: 'left center',
          scrollTrigger: { trigger: dashboardRef.current.querySelector('.activity-card'), start: 'top 85%', once: true },
        });
      }
    }, dashboardRef);
    return () => context.revert();
  }, [loading, error]);

  const metrics = useMemo(() => {
    if (user.role === 'admin') {
      return [
        { label: 'Total users', value: data?.users ?? 0, Icon: Users, tone: 'mint', note: 'Across the platform' },
        { label: 'Service providers', value: data?.providers ?? 0, Icon: ShieldCheck, tone: 'forest', note: 'Registered profiles' },
        { label: 'Total bookings', value: data?.bookings ?? 0, Icon: CalendarCheck, tone: 'amber', note: 'All service requests' },
        { label: 'Simulated revenue', value: `PKR ${(data?.simulatedRevenue ?? 0).toLocaleString()}`, Icon: CircleDollarSign, tone: 'blue', note: 'Successful demo payments' },
      ];
    }
    const activeCount = bookings.filter((booking) => !['Completed', 'Cancelled'].includes(booking.status)).length;
    const completedCount = bookings.filter((booking) => booking.status === 'Completed').length;
    const requestedCount = bookings.filter((booking) => booking.status === 'Requested').length;
    return user.role === 'provider'
      ? [
          { label: 'Assigned jobs', value: bookings.length, Icon: BriefcaseBusiness, tone: 'mint', note: 'Jobs in your workspace' },
          { label: 'In progress', value: activeCount, Icon: ClipboardList, tone: 'forest', note: 'Active service journeys' },
          { label: 'Completed', value: completedCount, Icon: Check, tone: 'amber', note: 'Jobs successfully finished' },
        ]
      : [
          { label: 'My bookings', value: bookings.length, Icon: CalendarCheck, tone: 'mint', note: 'All your service requests' },
          { label: 'Upcoming', value: activeCount, Icon: CalendarClock, tone: 'forest', note: 'Still in the service journey' },
          { label: 'Completed', value: completedCount, Icon: Check, tone: 'amber', note: 'Services completed' },
          { label: 'Awaiting confirmation', value: requestedCount, Icon: Clock3, tone: 'blue', note: 'Requested by you' },
        ];
  }, [bookings, data, user.role]);

  const activity = getStatusCounts(user.role, data, bookings);
  const totalActivity = activity.reduce((sum, item) => sum + item.count, 0);

  return (
    <main className="container dashboard-page" ref={dashboardRef}>
      <section className="dashboard-welcome dashboard-reveal">
        <div>
          <div className="dashboard-eyebrow"><span className="eyebrow-line" />{copy.eyebrow}</div>
          <h1>{copy.title}<span className="welcome-sparkle"><Sparkles size={22} /></span></h1>
          <p>{copy.description}</p>
        </div>
        <div className="welcome-actions">
          <span className="welcome-date"><CalendarClock size={16} /> Good to see you, {user.name?.split(' ')[0]}</span>
          <Link to={copy.href} className="btn btn-primary dashboard-action">{copy.action}<ArrowUpRight size={16} /></Link>
        </div>
      </section>

      {error && (
        <section className="dashboard-error" role="alert">
          <div><b>We couldn't load your latest overview.</b><p>{error}</p></div>
          <button type="button" className="btn btn-light" onClick={loadDashboard}><RefreshCw size={15} /> Try again</button>
        </section>
      )}

      {loading ? <LoadingCards /> : (
        <section className="stats-grid" aria-label="Dashboard statistics">
          {metrics.map(({ label, value, Icon, tone, note }) => (
            <article className={`stat-card stat-${tone} dashboard-reveal`} key={label}>
              <div className="stat-card-top"><span>{label}</span><span className="stat-icon"><Icon size={18} strokeWidth={1.8} /></span></div>
              <b className="stat-value">{error ? '—' : value}</b>
              <div className="stat-card-bottom"><span>{note}</span></div>
            </article>
          ))}
        </section>
      )}

      <section className="dashboard-panels">
        <article className="panel-card activity-card dashboard-reveal">
          <div className="panel-heading">
            <div><span className="panel-kicker">SERVICE PULSE</span><h2>{user.role === 'admin' ? 'Booking activity' : 'Your booking activity'}</h2></div>
            <span className="panel-period"><span className="status-dot" /> Live overview</span>
          </div>
          {loading ? (
            <div className="activity-loading"><span /><span /><span /><span /><span /></div>
          ) : error ? (
            <div className="activity-empty"><span className="empty-icon"><CalendarCheck size={20} /></span><b>Activity is unavailable</b><p>Reconnect to Sahulat to view your latest booking activity.</p></div>
          ) : totalActivity ? (
            <>
              <div className="activity-total"><b>{totalActivity}</b><span>total {user.role === 'admin' ? 'bookings' : 'service requests'}</span></div>
              <div className="status-bars">
                {activity.map((item) => (
                  <div className="status-bar-row" key={item.name}>
                    <span className="status-bar-label">{item.name}</span>
                    <div className="status-bar-track"><span className="status-bar-fill" style={{ width: `${Math.max((item.count / totalActivity) * 100, item.count ? 3 : 0)}%`, backgroundColor: item.color }} /></div>
                    <b>{item.count}</b>
                  </div>
                ))}
              </div>
              <div className="activity-legend">{activity.filter((item) => item.count).slice(0, 3).map((item) => <span key={item.name}><i style={{ backgroundColor: item.color }} />{item.name}</span>)}</div>
            </>
          ) : (
            <div className="activity-empty"><span className="empty-icon"><CalendarCheck size={20} /></span><b>No activity to chart yet</b><p>Your booking progress will appear here as requests come in.</p></div>
          )}
        </article>

        <article className="panel-card journey-card dashboard-reveal">
          <div className="panel-heading">
            <div><span className="panel-kicker">YOUR SPACE</span><h2>{user.role === 'admin' ? 'Marketplace health' : 'A little more ease'}</h2></div>
            <span className="journey-icon"><Sparkles size={17} /></span>
          </div>
          <p className="journey-copy">{user.role === 'admin'
            ? 'Keep your provider network up to date and your marketplace running smoothly.'
            : user.role === 'provider'
              ? 'Stay on top of incoming requests and keep your service status up to date.'
              : 'Find trusted local help and keep every booking detail in one place.'}</p>
          <div className="journey-highlight">
            <div className="journey-highlight-icon"><ShieldCheck size={18} /></div>
            <div><b>{user.role === 'admin' ? 'Provider network' : user.role === 'provider' ? 'Your next step' : 'Book with confidence'}</b><span>{user.role === 'admin' ? 'Review new profiles when they arrive.' : user.role === 'provider' ? 'Update job statuses as your work progresses.' : 'Verified services for home and everyday care.'}</span></div>
          </div>
          <Link to={user.role === 'admin' ? '/providers' : user.role === 'provider' ? '/bookings' : '/services'} className="journey-link">
            {user.role === 'admin' ? 'Open provider review' : user.role === 'provider' ? 'Go to my jobs' : 'Explore services'}<ArrowUpRight size={15} />
          </Link>
        </article>
      </section>

      {user.role === 'admin' && !loading && !error && (
        <section className="panel-card dashboard-reveal mt-4">
          <div className="panel-heading">
            <div><span className="panel-kicker">MARKETPLACE BREAKDOWN</span><h2>Bookings by category and area</h2></div>
            <Link to="/bookings" className="text-link">Search bookings <ArrowUpRight size={15} /></Link>
          </div>
          <div className="grid md:grid-cols-2 gap-7 mt-5">
            {[
              { title: 'Service categories', rows: data?.categoryCounts || [] },
              { title: 'Service areas', rows: data?.areaCounts || [] },
            ].map(({ title, rows }) => (
              <div key={title}>
                <h3 className="text-sm font-bold">{title}</h3>
                {rows.length ? (
                  <div className="grid gap-3 mt-3">
                    {rows.map((row) => (
                      <div className="flex items-center justify-between gap-3 text-sm" key={row._id}>
                        <span className="muted">{row._id}</span>
                        <b>{row.count}</b>
                      </div>
                    ))}
                  </div>
                ) : <p className="muted text-sm mt-3">No booking data yet.</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel-card recent-card dashboard-reveal">
        <div className="panel-heading recent-heading">
          <div><span className="panel-kicker">{user.role === 'admin' ? 'MARKETPLACE' : 'YOUR ACTIVITY'}</span><h2>{user.role === 'admin' ? 'Recent bookings' : user.role === 'provider' ? 'Recent jobs' : 'Recent bookings'}</h2></div>
          <Link to="/bookings" className="text-link">View all <ArrowUpRight size={15} /></Link>
        </div>
        {loading ? (
          <div className="recent-loading"><span /><span /><span /></div>
        ) : bookings.length ? (
          <div className="recent-table-wrap">
            <table className="recent-table">
              <thead><tr><th>SERVICE</th><th>TRACKING NUMBER</th><th>DATE</th><th>STATUS</th><th className="text-right">AMOUNT</th></tr></thead>
              <tbody>
                {bookings.slice(0, 5).map((booking) => (
                  <tr key={booking._id}>
                    <td><span className="service-avatar">{(booking.service?.title || 'S')[0]}</span><b>{booking.service?.title || 'Service booking'}</b></td>
                    <td className="tracking-cell">{booking.trackingNumber || '—'}</td>
                    <td>{booking.scheduledAt ? new Date(booking.scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                    <td><span className={`booking-status status-${booking.status?.toLowerCase().replaceAll(' ', '-')}`}>{booking.status}</span></td>
                    <td className="text-right amount-cell">PKR {Number(booking.amount || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="recent-empty"><span className="empty-icon"><BriefcaseBusiness size={20} /></span><div><b>{error ? 'Bookings are unavailable' : 'No bookings yet'}</b><p>{error ? 'Reconnect to Sahulat to load your latest bookings.' : user.role === 'provider' ? 'Assigned jobs will show up here.' : 'Your service requests will appear here.'}</p></div>{!error && user.role === 'customer' && <Link to="/services" className="btn btn-primary">Explore services <ArrowUpRight size={15} /></Link>}</div>
        )}
      </section>

      {user.role === 'admin' && !loading && <p className="dashboard-footnote">Revenue is simulated and reflects successful demo wallet payments.</p>}
    </main>
  );
}
