import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAuth } from '../context/AuthContext';

const demoAccounts = [
  { role: 'Customer', email: 'demo.customer@sahulat.local' },
  { role: 'Provider', email: 'demo.provider@sahulat.local' },
  { role: 'Admin', email: 'demo.admin@sahulat.local' },
].map((account) => ({ ...account, password: 'DemoPass123!' }));

export default function Auth({ mode }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'customer' });
  const [busy, setBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const selectDemoAccount = ({ email, password }) => setForm((current) => ({ ...current, email, password }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await login({ email: form.email, password: form.password });
      else await register(form);
      nav('/dashboard');
    } catch (error) {
      Swal.fire('Unable to continue', error.response?.data?.message || 'Please check your details and try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const showDemoAccounts = mode === 'login' && import.meta.env.DEV;

  return (
    <div className="container py-14">
      <div className="max-w-md mx-auto card p-7">
        <span className="pill">SAHULAT ACCOUNT</span>
        <h1 className="text-2xl font-black mt-4">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="muted text-sm mt-2">
          {mode === 'login' ? 'Sign in to manage your services.' : 'Join customers and service providers across Sahulat.'}
        </p>

        {showDemoAccounts && (
          <section className="mt-6" aria-label="Demo account shortcuts">
            <p className="text-sm font-semibold mb-2">Quick-fill a demo account</p>
            <div className="grid grid-cols-3 gap-2">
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
            <p className="text-xs muted mt-2">Select a role, then sign in with the filled demo credentials.</p>
          </section>
        )}

        <form onSubmit={submit} className="grid gap-4 mt-7">
          {mode === 'register' && (
            <>
              <label className="text-sm font-semibold">
                Full name
                <input className="field mt-1" name="name" required value={form.name} onChange={change} />
              </label>
              <label className="text-sm font-semibold">
                Phone number
                <input className="field mt-1" name="phone" required value={form.phone} onChange={change} placeholder="03xx xxxxxxx" />
              </label>
              <label className="text-sm font-semibold">
                Account type
                <select className="field mt-1" name="role" value={form.role} onChange={change}>
                  <option value="customer">Customer</option>
                  <option value="provider">Service provider</option>
                </select>
              </label>
            </>
          )}

          <label className="text-sm font-semibold">
            Email
            <input className="field mt-1" type="email" name="email" required value={form.email} onChange={change} autoComplete="email" />
          </label>

          <label className="text-sm font-semibold">
            Password
            <span className="relative block mt-1">
              <input
                className="field pr-12"
                type={passwordVisible ? 'text' : 'password'}
                name="password"
                minLength={mode === 'register' ? 6 : undefined}
                required
                value={form.password}
                onChange={change}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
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

          <button disabled={busy} className="btn btn-primary w-full mt-2">
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="text-sm muted mt-6 text-center">
          {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
          <Link className="text-brand-600 font-bold" to={mode === 'login' ? '/register' : '/login'}>
            {mode === 'login' ? 'Register' : 'Login'}
          </Link>
        </p>
        <p className="text-xs muted mt-4 text-center">Admin accounts are created separately with a server-side invite code.</p>
      </div>
    </div>
  );
}
