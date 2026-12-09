import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, UserRound, UserRoundCog, UserX, Users } from 'lucide-react';
import { api, useAuth } from '../context/AuthContext';

const initialFilters = { search: '', role: '', status: '' };
const emptyForm = { name: '', email: '', phone: '', role: 'customer' };
const roles = ['customer', 'provider', 'user', 'staff', 'senior', 'admin'];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ total: 0, pageSize: 25 });
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries({ ...appliedFilters, page }).filter(([, value]) => value !== ''),
      );
      const response = await api.get('/admin/users', { params });
      setUsers(response.data.users);
      setPageInfo({ total: response.data.total, pageSize: response.data.pageSize });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'User accounts could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters, search: filters.search.trim() });
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setPage(1);
  };

  const startEditing = (account) => {
    setEditing(account);
    setForm({ name: account.name, email: account.email, phone: account.phone, role: account.role });
    setNotice('');
  };

  const saveUser = async (event) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.patch(`/admin/users/${editing._id}`, form);
      setEditing(null);
      setNotice('User details were saved.');
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'User details could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (account) => {
    if (account._id === currentUser.id) return;
    if (!window.confirm(`Deactivate ${account.name}'s account? They will lose access, but their booking history will be preserved.`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/admin/users/${account._id}`);
      setNotice(`${account.name} was deactivated. Their records remain available.`);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The account could not be deactivated.');
    }
  };

  const reactivate = async (account) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/admin/users/${account._id}/restore`);
      setNotice(`${account.name}'s account was reactivated.`);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The account could not be reactivated.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize));
  const isEditingSelf = editing && String(editing._id) === String(currentUser.id);

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div>
          <span className="app-page-kicker">ADMINISTRATION</span>
          <h1>User management</h1>
          <p>Search accounts, update contact details and manage platform roles.</p>
        </div>
        <div className="admin-users-total"><Users size={18} /><b>{pageInfo.total.toLocaleString()}</b><span>accounts</span></div>
      </header>

      <form className="admin-user-filters" onSubmit={applyFilters}>
        <label className="admin-user-search"><Search size={16} /><input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} maxLength={100} placeholder="Search name, email or phone" /></label>
        <select className="field" aria-label="Filter by role" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })}>
          <option value="">All roles</option>{roles.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        <select className="field" aria-label="Filter by account status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          <option value="">All account statuses</option><option value="active">Active</option><option value="inactive">Deactivated</option>
        </select>
        <button className="btn btn-primary" type="submit"><Search size={16} /> Search</button>
        <button className="btn btn-light" type="button" onClick={clearFilters}>Clear</button>
      </form>

      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={loadUsers}>Retry</button></div>}
      {notice && <div className="app-alert app-alert-success" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}

      {editing && (
        <form className="admin-user-editor" onSubmit={saveUser}>
          <div className="admin-user-editor-heading"><div><span className="app-page-kicker">EDIT ACCOUNT</span><h2>{editing.name}</h2></div><button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Close</button></div>
          <div className="admin-user-editor-fields">
            <label>Full name<input className="field" value={form.name} minLength={2} maxLength={80} required onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label>Email address<input className="field" type="email" value={form.email} required onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label>Phone<input className="field" type="tel" value={form.phone} minLength={7} maxLength={20} required onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            <label>Account role<select className="field" value={form.role} disabled={isEditingSelf} onChange={(event) => setForm({ ...form, role: event.target.value })}>{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
          </div>
          {isEditingSelf && <p className="admin-user-editor-note"><ShieldCheck size={15} /> Your own role can’t be changed here.</p>}
          {form.role !== editing.role && <p className="admin-user-editor-note"><ShieldCheck size={15} /> Changing a role ends the account’s active sessions. Provider profiles must be verified again.</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save user changes'}</button>
        </form>
      )}

      <section className="admin-users-list" aria-label="User accounts">
        {loading ? <div className="app-panel app-empty-state"><span className="app-loading-dot" />Loading accounts…</div>
          : users.length ? users.map((account) => (
            <article className={`admin-user-row${account.isActive ? '' : ' is-deactivated'}`} key={account._id}>
              <span className="admin-user-avatar">{account.avatarUrl ? <img src={account.avatarUrl} alt="" /> : account.name?.trim()?.[0]?.toUpperCase() || <UserRound size={18} />}</span>
              <div className="admin-user-info"><b>{account.name}</b><span>{account.email}</span><small>{account.phone} · Joined {new Date(account.createdAt).toLocaleDateString()}</small></div>
              <span className={`admin-role-badge role-${account.role}`}>{account.role}</span>
              <span className={`admin-account-status${account.isActive ? ' active' : ''}`}>{account.isActive ? 'Active' : 'Deactivated'}</span>
              <div className="admin-user-actions">
                <button className="btn btn-light" type="button" onClick={() => startEditing(account)}><UserRoundCog size={15} /> Edit</button>
                {account.isActive
                  ? <button className="btn btn-danger-light" type="button" disabled={String(account._id) === String(currentUser.id)} onClick={() => deactivate(account)}><UserX size={15} /> Deactivate</button>
                  : <button className="btn btn-light" type="button" onClick={() => reactivate(account)}>Reactivate</button>}
              </div>
            </article>
          )) : <div className="app-panel app-empty-state"><Users size={24} /><b>No accounts found</b><span>Change your filters or clear the search.</span></div>}
      </section>

      <footer className="admin-users-pagination">
        <span>{pageInfo.total ? `${(page - 1) * pageInfo.pageSize + 1}–${Math.min(page * pageInfo.pageSize, pageInfo.total)} of ${pageInfo.total}` : '0 accounts'}</span>
        <div><button className="btn btn-light" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {totalPages}</span><button className="btn btn-light" type="button" disabled={page >= totalPages || loading} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div>
      </footer>
    </main>
  );
}
