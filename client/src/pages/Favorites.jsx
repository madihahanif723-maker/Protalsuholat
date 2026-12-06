import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Heart, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import { api } from '../context/AuthContext';

const cities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Hyderabad', 'Multan', 'Peshawar'];

export default function Favorites() {
  const [saved, setSaved] = useState([]);
  const [providers, setProviders] = useState([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [area, setArea] = useState('Karachi');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const savedIds = useMemo(() => new Set(saved.map((item) => String(item.provider.id))), [saved]);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [directory, favorites] = await Promise.all([
        api.get('/providers', { params: { area, search: appliedSearch || undefined } }),
        api.get('/favorites'),
      ]);
      setProviders(directory.data);
      setSaved(favorites.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Providers could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [area, appliedSearch]);

  useEffect(() => { loadProviders(); }, [loadProviders]);

  const toggleFavorite = async (provider) => {
    setBusyId(String(provider.id));
    setError('');
    try {
      if (savedIds.has(String(provider.id))) {
        await api.delete(`/favorites/${provider.id}`);
      } else {
        await api.post(`/favorites/${provider.id}`);
      }
      await loadProviders();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Favourite could not be updated.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">TRUSTED PROFESSIONALS</span><h1>Favourites</h1><p>Save verified providers and find them quickly next time.</p></div>
        <span className="app-page-heading-icon"><Heart size={21} /></span>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={loadProviders}>Retry</button></div>}

      <section className="app-panel favorites-tools">
        <div><span className="app-page-kicker">PROVIDER DIRECTORY</span><h2>Discover professionals</h2><p>Only active, verified and available providers appear here.</p></div>
        <form className="favorites-search" onSubmit={(event) => { event.preventDefault(); setAppliedSearch(search.trim()); }}>
          <label><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or category" maxLength={100} /></label>
          <label><MapPin size={15} /><select value={area} onChange={(event) => setArea(event.target.value)} aria-label="Filter providers by city">{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        </form>
      </section>

      <section className="app-page-section">
        <div className="app-section-heading"><div><span className="app-page-kicker">YOUR SAVED LIST</span><h2>Saved providers <span>{saved.length}</span></h2></div></div>
        {saved.length ? <div className="provider-card-grid">{saved.map((item) => (
          <article className="provider-directory-card" key={item.id}>
            <ProviderDetails provider={item.provider} />
            <button type="button" className="btn btn-danger-light" disabled={busyId === String(item.provider.id)} onClick={() => toggleFavorite(item.provider)}><Heart size={15} fill="currentColor" /> Remove</button>
          </article>
        ))}</div> : <div className="app-panel app-empty-state"><Heart size={24} /><b>No favourites saved</b><span>Use the heart on a provider card below to add one.</span></div>}
      </section>

      <section className="app-page-section">
        <div className="app-section-heading"><div><span className="app-page-kicker">IN {area.toUpperCase()}</span><h2>Available providers</h2></div><span className="app-result-count">{providers.length} shown</span></div>
        {loading ? <div className="app-panel app-empty-state">Loading verified providers…</div>
          : providers.length ? <div className="provider-card-grid">{providers.map((provider) => (
            <article className="provider-directory-card" key={provider.id}>
              <ProviderDetails provider={provider} />
              <button type="button" className={`btn ${savedIds.has(String(provider.id)) ? 'btn-danger-light' : 'btn-primary'}`} disabled={busyId === String(provider.id)} onClick={() => toggleFavorite(provider)}>
                <Heart size={15} fill={savedIds.has(String(provider.id)) ? 'currentColor' : 'none'} />{savedIds.has(String(provider.id)) ? 'Saved' : 'Add favourite'}
              </button>
            </article>
          ))}</div> : <div className="app-panel app-empty-state"><ShieldCheck size={24} /><b>No available providers found</b><span>Try another city or search term.</span></div>}
      </section>
    </main>
  );
}

function ProviderDetails({ provider }) {
  return (
    <div className="provider-directory-details">
      <span className="provider-directory-avatar">{provider.avatarUrl ? <img src={provider.avatarUrl} alt="" /> : provider.name?.trim()?.[0]?.toUpperCase() || 'P'}</span>
      <div>
        <h3>{provider.name}</h3>
        <span className="provider-directory-verified"><ShieldCheck size={13} /> Verified provider</span>
        <p>{provider.serviceCategories?.join(' · ') || 'Service professional'}</p>
        <small><MapPin size={12} /> {provider.serviceAreas?.join(', ') || 'Service areas vary'} <Star size={12} fill="currentColor" /> {provider.rating.count ? `${provider.rating.average.toFixed(1)} (${provider.rating.count})` : 'New provider'}</small>
      </div>
      <ArrowUpRight size={15} className="provider-directory-arrow" />
    </div>
  );
}
