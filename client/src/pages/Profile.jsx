import { useEffect, useMemo, useState } from 'react';
import { Camera, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../context/AuthContext';

const emptyPassword = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function Profile() {
  const { user, updateProfile, changePassword } = useAuth();
  const [form, setForm] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '' });
  const [photo, setPhoto] = useState(null);
  const [password, setPassword] = useState(emptyPassword);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const photoPreview = useMemo(() => photo ? URL.createObjectURL(photo) : user.avatarUrl, [photo, user.avatarUrl]);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photoPreview);
  }, [photo, photoPreview]);

  const submitProfile = async (event) => {
    event.preventDefault();
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (photo) data.append('avatar', photo);

    setSavingProfile(true);
    try {
      await updateProfile(data);
      setPhoto(null);
      await Swal.fire('Profile updated', 'Your account details have been saved.', 'success');
    } catch (error) {
      Swal.fire('Could not update profile', error.response?.data?.message || 'Please try again.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    if (password.newPassword !== password.confirmPassword) {
      await Swal.fire('Passwords do not match', 'Re-enter the same new password in both fields.', 'error');
      return;
    }
    if (password.newPassword.length < 8) {
      await Swal.fire('Password too short', 'Use at least 8 characters for your new password.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword });
      setPassword(emptyPassword);
      await Swal.fire('Password changed', 'Your other active sessions have been signed out.', 'success');
    } catch (error) {
      Swal.fire('Could not change password', error.response?.data?.message || 'Please try again.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const selectPhoto = (event) => {
    const selected = event.target.files?.[0] || null;
    if (selected && !['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      event.target.value = '';
      Swal.fire('Unsupported image', 'Choose a JPG, PNG, or WebP image.', 'error');
      return;
    }
    if (selected && selected.size > 2 * 1024 * 1024) {
      event.target.value = '';
      Swal.fire('Image too large', 'Choose an image no larger than 2 MB.', 'error');
      return;
    }
    setPhoto(selected);
  };

  return (
    <main className="container py-10">
      <p className="text-sm text-brand-600 font-bold">ACCOUNT SETTINGS</p>
      <h1 className="text-3xl font-black mt-1">My profile</h1>
      <p className="muted mt-2">Update your personal details, profile photo, and password.</p>

      <div className="grid lg:grid-cols-[1.2fr_.8fr] gap-5 mt-7">
        <form onSubmit={submitProfile} className="card p-6 grid gap-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="user-avatar profile-avatar">
                {photoPreview
                  ? <img src={photoPreview} alt={`${user.name}'s profile`} />
                  : user.name?.trim()?.[0]?.toUpperCase() || 'S'}
              </span>
              <label className="profile-photo-button" title="Choose profile picture">
                <Camera size={15} />
                <input type="file" aria-label="Choose profile picture" accept="image/png,image/jpeg,image/webp" onChange={selectPhoto} />
              </label>
            </div>
            <div>
              <h2 className="font-bold text-lg">{user.name}</h2>
              <p className="muted text-sm capitalize">{user.role} account</p>
              <p className="muted text-xs mt-1">JPG, PNG, or WebP · up to 2 MB</p>
            </div>
          </div>

          <label className="text-sm font-semibold">
            Full name
            <input className="field mt-1" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} maxLength={80} required />
          </label>
          <label className="text-sm font-semibold">
            Email address
            <input className="field mt-1" type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label className="text-sm font-semibold">
            Phone number
            <input className="field mt-1" type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} minLength={7} maxLength={20} required />
          </label>
          <button className="btn btn-primary justify-center" disabled={savingProfile}>
            <Save size={16} /> {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>

        <form onSubmit={submitPassword} className="card p-6 grid content-start gap-5">
          <div className="flex items-center gap-3">
            <span className="brand-mark"><ShieldCheck size={18} /></span>
            <div>
              <h2 className="font-bold text-lg">Security</h2>
              <p className="muted text-sm">Verify your current password to change it.</p>
            </div>
          </div>
          <label className="text-sm font-semibold">
            Current password
            <input className="field mt-1" type="password" autoComplete="current-password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} required />
          </label>
          <label className="text-sm font-semibold">
            New password
            <input className="field mt-1" type="password" autoComplete="new-password" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} minLength={8} maxLength={128} required />
          </label>
          <label className="text-sm font-semibold">
            Confirm new password
            <input className="field mt-1" type="password" autoComplete="new-password" value={password.confirmPassword} onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })} minLength={8} maxLength={128} required />
          </label>
          <button className="btn btn-light justify-center" disabled={savingPassword}>
            <KeyRound size={16} /> {savingPassword ? 'Changing...' : 'Change password'}
          </button>
          <div className="text-xs muted flex gap-2"><UserRound size={15} /> Changing your password signs out your other active sessions.</div>
        </form>
      </div>
    </main>
  );
}
