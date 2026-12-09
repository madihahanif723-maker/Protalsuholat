import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { api, useAuth } from '../context/AuthContext';

const cities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Hyderabad', 'Multan', 'Peshawar'];

export default function Services() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'All');
  const [area, setArea] = useState(() => searchParams.get('area') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', description: '', category: 'Home Repair', basePrice: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/services', { params: area ? { area } : undefined });
      setItems(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Services could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [area]);

  useEffect(() => { load(); }, [load]);

  const categories = useMemo(() => {
    const values = [...new Set(items.map((item) => item.category))];
    if (category !== 'All' && !values.includes(category)) values.unshift(category);
    return ['All', ...values];
  }, [items, category]);
  const visible = items.filter((item) => (
    (category === 'All' || item.category === category)
    && `${item.title} ${item.description || ''}`.toLowerCase().includes(search.toLowerCase())
  ));

  const add = async (event) => {
    event.preventDefault();
    try {
      await api.post('/admin/services', { ...form, basePrice: Number(form.basePrice) });
      setForm({ title: '', description: '', category: 'Home Repair', basePrice: '' });
      await load();
      await Swal.fire('Added', 'Service added successfully', 'success');
    } catch (requestError) {
      Swal.fire('Error', requestError.response?.data?.message || 'Could not add service', 'error');
    }
  };

  const remove = async (id) => {
    const confirmation = await Swal.fire({
      title: 'Deactivate service?',
      showCancelButton: true,
      confirmButtonText: 'Deactivate',
    });
    if (!confirmation.isConfirmed) return;
    try {
      await api.delete(`/admin/services/${id}`);
      await load();
    } catch (requestError) {
      Swal.fire('Error', requestError.response?.data?.message || 'Could not deactivate service', 'error');
    }
  };

  return (
    <main className="container services-page">
      <header className="services-heading">
        <div><span className="customer-section-kicker">SAHULAT MARKETPLACE</span><h1>Find the right help.</h1><p className="muted">Choose a service and schedule trusted help at home.</p></div>
        <div className="services-controls">
          <label className="services-search"><Search size={16} /><input aria-label="Search services" placeholder="Search services..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label className="services-area"><MapPin size={15} /><select aria-label="Filter by city" value={area} onChange={(event) => setArea(event.target.value)}><option value="">All cities</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        </div>
      </header>

      <div className="services-categories" aria-label="Service category filters">
        {categories.map((item) => (
          <button type="button" key={item} onClick={() => setCategory(item)} className={`service-filter${category === item ? ' selected' : ''}`}>{item}</button>
        ))}
      </div>

      {user?.role === 'admin' && (
        <form onSubmit={add} className="card services-admin-form">
          <input className="field" placeholder="Service title" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <input className="field" placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <input className="field" placeholder="Category" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <input className="field" type="number" min="0" placeholder="Price PKR" required value={form.basePrice} onChange={(event) => setForm({ ...form, basePrice: event.target.value })} />
          <button className="btn btn-primary"><Plus size={16} /> Add service</button>
        </form>
      )}

      {error && <div className="services-error" role="alert">{error}<button type="button" onClick={load}>Try again</button></div>}
      {loading ? (
        <div className="services-grid" aria-label="Loading services">{[1, 2, 3].map((item) => <div className="service-skeleton" key={item} />)}</div>
      ) : (
        <div className="services-grid">
          {visible.map((service, index) => (
            <article className="card service-card" key={service._id}>
              <span className={`service-card-accent service-accent-${index % 4}`} />
              <div className="service-card-content">
                <span className="pill">{service.category}</span>
                <h2>{service.title}</h2>
                <p className="muted">{service.description}</p>
                <div className="service-card-footer">
                  <div><small>Starting from</small><b>{`PKR ${Number(service.basePrice || 0).toLocaleString()}`}</b></div>
                  {user?.role === 'admin'
                    ? <button className="btn btn-light" type="button" onClick={() => remove(service._id)} aria-label={`Deactivate ${service.title}`}><Trash2 size={15} /></button>
                    : user?.role === 'provider'
                      ? <span className="muted service-provider-note">Provider listing</span>
                      : ['senior', 'staff'].includes(user?.role)
                        ? <span className="muted service-provider-note">Service directory</span>
                      : <Link to={`/book/${service._id}`} className="btn btn-primary">Book now <ArrowRight size={15} /></Link>}
                </div>
              </div>
            </article>
          ))}
          {!visible.length && <div className="services-empty">{error ? 'Service results are unavailable.' : 'No services match these filters.'}</div>}
        </div>
      )}
    </main>
  );
}
