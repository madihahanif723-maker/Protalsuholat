import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAuth } from '../context/AuthContext';

const demoAccounts = [
  { role: 'Customer', email: 'ayesha@gmail.com', password: 'Pa$$w0rd!' },
  { role: 'Provider', email: 'madihahanif723@gmail.com', password: 'Pa$$w0rd!' },
  {
    role: 'Admin',
    email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || '',
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '',
  },
].filter((account) => account.email && account.password);

export default function Auth({ mode }) {
  const { user, login, register, registerAdmin, claimAdmin } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState(() => ({
    name: mode === 'admin-register' ? user?.name || '' : '',
    email: mode === 'admin-register' ? user?.email || '' : '',
    phone: mode === 'admin-register' ? user?.phone || '' : '',
    password: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    role: 'customer',
    inviteCode: '',
  }));
  const [busy, setBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isLogin = mode === 'login';
  const isAdminRegister = mode === 'admin-register';
  const isAdminClaim = isAdminRegister && Boolean(user);
  const isRegister = !isLogin;
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const selectDemoAccount = ({ email, password }) => setForm((current) => ({ ...current, email, password }));

  const submit = async (event) => {
    event.preventDefault();
    if (isAdminClaim && form.newPassword !== form.confirmPassword) {
      Swal.fire('Passwords do not match', 'Enter the same new password in both fields.', 'error');
      return;
    }
    setBusy(true);
    try {
      if (isLogin) await login({ email: form.email, password: form.password });
      else if (isAdminClaim) {
        await claimAdmin({
          inviteCode: form.inviteCode,
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        });
      }
      else if (isAdminRegister) await registerAdmin(form);
      else await register(form);
      nav('/dashboard');
    } catch (error) {
      const message = error.response?.data?.message
        || (error.response?.status === 404
          ? 'The login service is unavailable. Please ask the site administrator to redeploy the backend.'
          : error.response
            ? 'Please check your login details and try again.'
            : 'Could not reach the server. Check your connection and try again.');
      Swal.fire('Unable to continue', message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const showDemoAccounts = mode === 'login' && demoAccounts.length > 0;

  return (
    <div className="container py-14">
      <div className="max-w-md mx-auto card p-7">
        <span className="pill">SAHULAT ACCOUNT</span>
        <h1 className="text-2xl font-black mt-4">{isLogin ? 'Welcome back' : isAdminClaim ? 'Make this the owner admin' : isAdminRegister ? 'Create admin account' : 'Create your account'}</h1>
        <p className="muted text-sm mt-2">
          {isLogin
            ? 'Sign in to manage your services.'
            : isAdminClaim
              ? `You are signed in as ${user.email}. This makes your account the only admin and requires a new password.`
            : isAdminRegister
              ? 'Admin access requires a private server invite code.'
              : 'Join customers and service providers across Sahulat.'}
        </p>

        {showDemoAccounts && (
          <section className="mt-6" aria-label="Demo account shortcuts">
            <p className="text-sm font-semibold mb-2">Quick-fill a demo account</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.role}
                  type="button"
                  className="btn btn-light w-full"
                  onClick={() => selectDemoAccount(account)}
                >
                  {account.role}
                </button>
              ))}
            </div>
            <p className="text-xs muted mt-2">Select a role, then sign in with its public demo account.</p>
          </section>
        )}

        <form onSubmit={submit} className="grid gap-4 mt-7">
          {isRegister && !isAdminClaim && (
            <>
              <label className="text-sm font-semibold">
                Full name
                <input className="field mt-1" name="name" required value={form.name} onChange={change} />
              </label>
              <label className="text-sm font-semibold">
                Phone number
                <input className="field mt-1" name="phone" required value={form.phone} onChange={change} placeholder="03xx xxxxxxx" />
              </label>
              {!isAdminRegister && (
                <label className="text-sm font-semibold">
                  Account type
                  <select className="field mt-1" name="role" value={form.role} onChange={change}>
                    <option value="customer">Customer</option>
                    <option value="user">User</option>
                    <option value="provider">Service provider</option>
                  </select>
                </label>
              )}
            </>
          )}

          {(isLogin || !isAdminClaim) && (
            <>
              <label className="text-sm font-semibold">
                Email
                <input className="field mt-1" type="email" name="email" required value={form.email} onChange={change} autoComplete="email" />
              </label>
              <label className="text-sm font-semibold">
                {isAdminRegister ? 'Password (at least 12 characters)' : 'Password'}
                <span className="relative block mt-1">
                  <input
                    className="field pr-12"
                    type={passwordVisible ? 'text' : 'password'}
                    name="password"
                    minLength={isAdminRegister ? 12 : isRegister ? 6 : undefined}
                    required
                    value={form.password}
                    onChange={change}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex items-center px-3 muted"
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={passwordVisible}
                  >
                    {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
            </>
          )}

          {isAdminClaim && (
            <>
              <label className="text-sm font-semibold">
                Current password
                <input className="field mt-1" type="password" name="currentPassword" required value={form.currentPassword} onChange={change} autoComplete="current-password" />
              </label>
              <label className="text-sm font-semibold">
                New admin password (at least 12 characters)
                <input className="field mt-1" type="password" name="newPassword" minLength={12} maxLength={128} required value={form.newPassword} onChange={change} autoComplete="new-password" />
              </label>
              <label className="text-sm font-semibold">
                Confirm new password
                <input className="field mt-1" type="password" name="confirmPassword" minLength={12} maxLength={128} required value={form.confirmPassword} onChange={change} autoComplete="new-password" />
              </label>
            </>
          )}

          {isAdminRegister && (
            <label className="text-sm font-semibold">
              Admin invite code
              <input className="field mt-1" type="password" name="inviteCode" required value={form.inviteCode} onChange={change} autoComplete="off" />
            </label>
          )}

          <button disabled={busy} className="btn btn-primary w-full mt-2">
            {busy ? 'Please wait...' : isLogin ? 'Sign in' : isAdminClaim ? 'Make me sole admin' : isAdminRegister ? 'Create admin account' : 'Create account'}
          </button>
        </form>

        <p className="text-sm muted mt-6 text-center">
          {isLogin ? "Don't have an account? " : 'Already registered? '}
          <Link className="text-brand-600 font-bold" to={isLogin ? '/register' : '/login'}>
            {isLogin ? 'Register' : 'Login'}
          </Link>
        </p>
        {mode === 'register' && (
          <p className="text-xs muted mt-4 text-center">
            Need an admin account? <Link className="text-brand-600 font-bold" to="/admin/register">Register with an invite code</Link>.
          </p>
        )}
        {isLogin && (
          <p className="text-xs muted mt-4 text-center">
            Need admin access? <Link className="text-brand-600 font-bold" to="/admin/register">Create an admin account with an invite code</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
