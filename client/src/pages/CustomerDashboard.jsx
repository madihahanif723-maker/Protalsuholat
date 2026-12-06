import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bath, CalendarDays, CheckCircle2,
  ChevronDown, Clock3, HeartPulse, Home, MapPin, Search, ShieldCheck,
  Sparkles, Star, Wallet, Wrench, Zap,
} from 'lucide-react';
import { api } from '../context/AuthContext';

const cities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Hyderabad', 'Multan', 'Peshawar'];
const money = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

function formatPKR(value) {
  return `Rs. ${money.format(Number(value) || 0)}`;
}

function formatDate(value) {
  if (!value) return 'Date to be confirmed';
  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Karachi',
  }).format(new Date(value));
}

function CategoryIcon({ category, size = 20 }) {
  const value = category.toLowerCase();
  if (value.includes('clean')) return <Sparkles size={size} />;
  if (value.includes('health') || value.includes('nurs') || value.includes('physio')) return <HeartPulse size={size} />;
  if (value.includes('appliance') || value.includes('electric')) return <Zap size={size} />;
  if (value.includes('plumb') || value.includes('repair')) return <Wrench size={size} />;
  if (value.includes('personal') || value.includes('beauty')) return <Star size={size} />;
  return <Home size={size} />;
}

function CustomerMetric({ label, value, note, Icon, tone }) {
  return (
    <article className={`customer-metric customer-metric-${tone}`}>
      <div className="customer-metric-top"><span>{label}</span><i><Icon size={17} /></i></div>
      <b>{value}</b>
      <small>{note}</small>
    </article>
  );
}

function EmptyPanel({ icon: Icon, title, description, action }) {
  return (
    <div className="customer-empty">
      <span><Icon size={19} /></span>
      <b>{title}</b>
      <p>{description}</p>
      {action}
    </div>
  );
}

export default function CustomerDashboard({ user }) {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [area, setArea] = useState('Karachi');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sectionErrors, setSectionErrors] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      api.get('/bookings/my'),
      api.get('/wallet'),
      api.get('/services', { params: { area } }),
      api.get('/providers', { params: { area } }),
    ]);
    setBookings(results[0].status === 'fulfilled' ? results[0].value.data : null);
    setWallet(results[1].status === 'fulfilled' ? results[1].value.data : null);
    setServices(results[2].status === 'fulfilled' ? results[2].value.data : []);
    setProviders(results[3].status === 'fulfilled' ? results[3].value.data : []);
    setSectionErrors(results.flatMap((result, index) => {
      if (result.status === 'fulfilled') return [];
      const sectionNames = ['bookings', 'wallet', 'services', 'providers'];
      console.error(`Customer dashboard ${sectionNames[index]} request failed.`, result.reason);
      return [sectionNames[index]];
    }));
    setLoading(false);
  }, [area]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    window.addEventListener('sahulat:notifications:refresh', loadDashboard);
    return () => window.removeEventListener('sahulat:notifications:refresh', loadDashboard);
  }, [loadDashboard]);

  const safeBookings = bookings || [];
  const categories = useMemo(
    () => [...new Set(services.map((service) => service.category).filter(Boolean))].slice(0, 10),
    [services],
  );
  const activeBookings = safeBookings.filter((booking) => !['Completed', 'Cancelled'].includes(booking.status));
  const upcomingBookings = activeBookings.filter((booking) => new Date(booking.scheduledAt) >= new Date());
  const totalSpent = safeBookings
    .filter((booking) => booking.isPaid)
    .reduce((total, booking) => total + Number(booking.amount || 0), 0);
  const providerRatings = new Map();
  safeBookings.forEach((booking) => {
    const providerId = booking.provider?._id || booking.provider;
    if (providerId && booking.providerRating?.count) {
      providerRatings.set(String(providerId), booking.providerRating);
    }
  });
  const ratingCount = [...providerRatings.values()].reduce((total, rating) => total + rating.count, 0);
  const averageRating = ratingCount
    ? [...providerRatings.values()].reduce((total, rating) => total + rating.average * rating.count, 0) / ratingCount
    : null;
  const recentBookings = safeBookings.slice(0, 4);
  const activities = safeBookings
    .flatMap((booking) => (booking.statusHistory || []).map((activity) => ({
      ...activity,
      serviceTitle: booking.service?.title || 'Service booking',
      trackingNumber: booking.trackingNumber,
    })))
    .sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp))
    .slice(0, 5);

  const browseServices = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (area) params.set('area', area);
    navigate(`/services?${params.toString()}`);
  };

  const categoryLink = (category) => `/services?${new URLSearchParams({ category, area }).toString()}`;

  return (
    <main className="customer-dashboard">
      <section className="customer-searchbar" aria-label="Find a service">
        <form className="customer-search-form" onSubmit={browseServices}>
          <Search size={18} />
          <input aria-label="Search services" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search services, e.g. electrician, plumber..." />
          <button type="submit" aria-label="Search"><Search size={17} /></button>
        </form>
        <label className="customer-city-select">
          <MapPin size={16} />
          <select aria-label="Service city" value={area} onChange={(event) => setArea(event.target.value)}>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
      </section>

      {sectionErrors.length > 0 && (
        <div className="customer-dashboard-alert" role="status">
          Some dashboard details couldn’t be loaded ({sectionErrors.join(', ')}).
          <button type="button" onClick={loadDashboard}>Retry</button>
        </div>
      )}

      <section className="customer-dashboard-grid">
        <div className="customer-dashboard-main">
          <section className="customer-hero">
            <div className="customer-hero-copy">
              <span className="customer-hero-kicker"><Sparkles size={13} /> SAHULAT SERVICES MARKETPLACE</span>
              <h1>Welcome back, {user.name?.split(' ')[0] || 'there'}.</h1>
              <h2>Pakistan’s everyday services, made easy.</h2>
              <p>Book trusted professionals, compare quotations and follow every service update in one place.</p>
              <Link to="/services" className="customer-hero-action">Explore services <ArrowRight size={16} /></Link>
              <div className="customer-hero-trust">
                <span><BadgeCheck size={14} /> Verified professionals</span>
                <span><ShieldCheck size={14} /> Secure account</span>
              </div>
            </div>
            <div className="customer-hero-art" aria-hidden="true">
              <div className="customer-hero-sun" />
              <div className="customer-home-shape"><Home size={78} strokeWidth={1.2} /></div>
              <div className="customer-hero-person"><span /><i /><b /></div>
              <div className="customer-hero-badge"><CheckCircle2 size={15} /> Trusted help, at home</div>
            </div>
          </section>

          <section className="customer-section">
            <div className="customer-section-heading">
              <div><span className="customer-section-kicker">BROWSE BY CATEGORY</span><h2>Our services</h2></div>
              <Link to="/services">View all <ArrowUpRight size={14} /></Link>
            </div>
            {loading ? (
              <div className="customer-category-grid" aria-label="Loading service categories">{[1, 2, 3, 4, 5].map((item) => <div className="customer-category-skeleton" key={item} />)}</div>
            ) : categories.length ? (
              <div className="customer-category-grid">
                {categories.map((category, index) => (
                  <Link to={categoryLink(category)} className="customer-category-card" key={category}>
                    <span className={`customer-category-icon customer-category-tone-${index % 5}`}><CategoryIcon category={category} /></span>
                    <b>{category}</b>
                    <ArrowUpRight size={13} className="customer-category-arrow" />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyPanel icon={Home} title="Services aren’t available right now" description="Try again shortly or explore all services." action={<Link className="customer-inline-link" to="/services">Open service directory <ArrowRight size={13} /></Link>} />
            )}
          </section>

          <section className="customer-lower-grid">
            <div className="customer-panel customer-provider-panel">
              <div className="customer-section-heading">
                <div><span className="customer-section-kicker">AVAILABLE IN {area.toUpperCase()}</span><h2>Featured professionals</h2></div>
                <Link to={`/services?area=${encodeURIComponent(area)}`}>View all <ArrowUpRight size={14} /></Link>
              </div>
              {loading ? (
                <div className="customer-provider-list">{[1, 2, 3].map((item) => <div className="customer-provider-skeleton" key={item} />)}</div>
              ) : providers.length ? (
                <div className="customer-provider-list">
                  {providers.slice(0, 3).map((provider) => (
                    <article className="customer-provider-card" key={provider.id}>
                      <div className="customer-provider-avatar">{provider.avatarUrl ? <img src={provider.avatarUrl} alt="" /> : provider.name?.trim()?.[0]?.toUpperCase() || 'P'}</div>
                      <div className="customer-provider-info">
                        <b>{provider.name}</b>
                        <span className="customer-provider-rating"><Star size={12} fill="currentColor" /> {provider.rating.count ? provider.rating.average.toFixed(1) : 'New'} <small>{provider.rating.count ? `(${provider.rating.count} reviews)` : '(no reviews yet)'}</small></span>
                        <small>{provider.serviceCategories?.slice(0, 2).join(' · ') || 'Verified provider'}</small>
                        <small><MapPin size={11} /> {provider.serviceAreas?.find((item) => item.toLowerCase().includes(area.toLowerCase())) || area}</small>
                      </div>
                      <Link to={categoryLink(provider.serviceCategories?.[0] || '')} aria-label={`Find ${provider.serviceCategories?.[0] || 'services'} from ${provider.name}`}><ArrowUpRight size={15} /></Link>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyPanel icon={ShieldCheck} title={`No featured providers in ${area} yet`} description="Try another city or browse the full service directory." action={<Link className="customer-inline-link" to="/services">Browse services <ArrowRight size={13} /></Link>} />
              )}
            </div>

            <div className="customer-panel customer-bookings-panel">
              <div className="customer-section-heading">
                <div><span className="customer-section-kicker">YOUR SERVICE JOURNEY</span><h2>Recent bookings</h2></div>
                <Link to="/bookings">View all <ArrowUpRight size={14} /></Link>
              </div>
              {loading ? (
                <div className="customer-booking-skeletons"><span /><span /><span /></div>
              ) : recentBookings.length ? (
                <div className="customer-booking-list">
                  {recentBookings.map((booking) => (
                    <Link to="/bookings" className="customer-booking-row" key={booking._id}>
                      <span className="customer-booking-icon"><CategoryIcon category={booking.service?.category || ''} size={17} /></span>
                      <span className="customer-booking-copy"><b>{booking.service?.title || 'Service booking'}</b><small>{formatDate(booking.scheduledAt)}</small></span>
                      <span className={`customer-booking-status status-${booking.status?.toLowerCase().replaceAll(' ', '-')}`}>{booking.status}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyPanel icon={CalendarDays} title={bookings === null ? 'Bookings unavailable' : 'No bookings yet'} description={bookings === null ? 'Reconnect to Sahulat and retry.' : 'Your bookings will appear here once you request a service.'} action={bookings !== null && <Link className="customer-inline-link" to="/services">Find a service <ArrowRight size={13} /></Link>} />
              )}
            </div>
          </section>

          <section className="customer-lower-grid customer-bottom-grid">
            <div className="customer-panel">
              <div className="customer-section-heading"><div><span className="customer-section-kicker">BOOKING UPDATES</span><h2>Recent activity</h2></div><Link to="/notifications">Notifications <ArrowUpRight size={14} /></Link></div>
              {loading ? <div className="customer-booking-skeletons"><span /><span /><span /></div> : activities.length ? (
                <ol className="customer-activity-list">
                  {activities.map((activity, index) => (
                    <li key={`${activity.trackingNumber}-${activity.status}-${activity.timestamp}`}>
                      <span className={`customer-activity-dot${index === 0 ? ' current' : ''}`} />
                      <div><b>{activity.serviceTitle} · {activity.status}</b><small>{formatDate(activity.timestamp)} · {activity.trackingNumber}</small></div>
                    </li>
                  ))}
                </ol>
              ) : <EmptyPanel icon={Clock3} title="No activity to show" description="Booking status updates will appear here." />}
            </div>
            <div className="customer-panel customer-booking-stats">
              <div className="customer-section-heading"><div><span className="customer-section-kicker">YOUR SNAPSHOT</span><h2>Booking overview</h2></div></div>
              {bookings === null ? <p className="customer-panel-error">Booking statistics are unavailable.</p> : (
                <div className="customer-status-summary">
                  {[
                    ['Upcoming', upcomingBookings.length, 'upcoming'],
                    ['In progress', activeBookings.filter((booking) => ['Accepted', 'On the way', 'In Progress'].includes(booking.status)).length, 'active'],
                    ['Completed', safeBookings.filter((booking) => booking.status === 'Completed').length, 'complete'],
                  ].map(([label, count, tone]) => (
                    <div className="customer-status-row" key={label}><span><i className={`tone-${tone}`} />{label}</span><b>{count}</b></div>
                  ))}
                </div>
              )}
              <Link to="/jobs" className="customer-job-cta"><span><Bath size={18} /></span><div><b>Need something custom?</b><small>Post a job and compare provider quotes.</small></div><ArrowUpRight size={15} /></Link>
            </div>
          </section>
        </div>

        <aside className="customer-dashboard-rail">
          <section className="customer-metrics-grid">
            <CustomerMetric label="Total bookings" value={bookings === null ? '—' : safeBookings.length} note="All service requests" Icon={CalendarDays} tone="green" />
            <CustomerMetric label="Total spent" value={bookings === null ? '—' : formatPKR(totalSpent)} note="Paid bookings only" Icon={Wallet} tone="orange" />
            <CustomerMetric label="Provider rating" value={averageRating === null ? '—' : averageRating.toFixed(1)} note={ratingCount ? `${ratingCount} reviews` : 'No ratings yet'} Icon={Star} tone="yellow" />
          </section>

          <section className="customer-wallet-card">
            <div><span className="customer-section-kicker">MY DEMO WALLET</span><Wallet size={19} /></div>
            <b>{wallet ? formatPKR(wallet.balance) : 'Unavailable'}</b>
            <p>Demo credit for trying the booking flow. Not real money.</p>
            <Link to="/wallet">Wallet details <ArrowRight size={14} /></Link>
            <span className="customer-wallet-art" aria-hidden="true" />
          </section>

          <section className="customer-help-card">
            <span className="customer-help-icon"><Sparkles size={19} /></span>
            <div><b>Not sure where to start?</b><p>Search services by name or browse categories to find the right help.</p></div>
            <Link to="/services">Browse services <ArrowRight size={13} /></Link>
          </section>

          <section className="customer-security-card">
            <span><ShieldCheck size={17} /></span>
            <div><b>Verified professionals</b><small>Provider verification is reviewed by Sahulat.</small></div>
          </section>
        </aside>
      </section>
    </main>
  );
}
