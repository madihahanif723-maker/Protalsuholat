import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../context/AuthContext';

function nextHourInput() {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function ProviderApplication() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ bio: '', serviceCategories: 'Home Repair' });
  const [files, setFiles] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotStart, setSlotStart] = useState(nextHourInput);
  const [loadError, setLoadError] = useState('');
  const [slotError, setSlotError] = useState('');
  const [savingSlot, setSavingSlot] = useState(false);

  const loadSlots = useCallback(async () => {
    try {
      const response = await api.get('/providers/availability');
      setSlots(response.data);
      setSlotError('');
    } catch (error) {
      setSlotError(error.response?.data?.message || 'Your availability could not be loaded.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/providers/me')
      .then((response) => {
        if (!active) return;
        setProfile(response.data);
        setForm({
          bio: response.data.bio || '',
          serviceCategories: response.data.serviceCategories?.join(', ') || '',
        });
      })
      .catch((error) => {
        if (active) setLoadError(error.response?.data?.message || 'Provider profile could not be loaded.');
      });
    loadSlots();
    return () => { active = false; };
  }, [loadSlots]);

  const submitApplication = async (event) => {
    event.preventDefault();
    const data = new FormData();
    data.append('bio', form.bio);
    data.append('serviceCategories', form.serviceCategories);
    files.forEach((file) => data.append('documents', file));
    try {
      const response = await api.post('/providers/apply', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(response.data);
      await Swal.fire('Application submitted', 'Your application is pending admin review.', 'success');
    } catch (error) {
      Swal.fire('Upload failed', error.response?.data?.message || 'Check Cloudinary settings and try again.', 'error');
    }
  };

  const addSlot = async (event) => {
    event.preventDefault();
    setSavingSlot(true);
    try {
      await api.post('/providers/availability', { startAt: new Date(slotStart).toISOString() });
      await loadSlots();
      await Swal.fire('Time added', 'Customers can now request this appointment after your profile is verified.', 'success');
    } catch (error) {
      Swal.fire('Could not add time', error.response?.data?.message || 'Please choose another full-hour time.', 'error');
    } finally {
      setSavingSlot(false);
    }
  };

  const removeSlot = async (slotId) => {
    try {
      await api.delete(`/providers/availability/${slotId}`);
      await loadSlots();
    } catch (error) {
      Swal.fire('Could not remove time', error.response?.data?.message || 'Refresh the calendar and try again.', 'error');
    }
  };

  return (
    <main className="container py-10">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-black">Provider application</h1>
        <p className="muted mt-2">Submit service details and set the hours customers can book.</p>

        {loadError && <p className="card p-4 mt-5 text-sm text-red-700" role="alert">{loadError}</p>}
        {profile && (
          <div className="card p-4 mt-5 flex flex-wrap items-center justify-between gap-3">
            <b>Verification status</b>
            <span className="pill">{profile.verificationStatus}</span>
            {profile.rejectionReason && <p className="w-full text-sm">{profile.rejectionReason}</p>}
          </div>
        )}

        <form onSubmit={submitApplication} className="card p-6 mt-5 grid gap-4">
          <label className="text-sm font-semibold">
            About your experience
            <textarea className="field mt-1" rows="4" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} required maxLength={2000} />
          </label>
          <label className="text-sm font-semibold">
            Service categories (comma separated)
            <input className="field mt-1" value={form.serviceCategories} onChange={(event) => setForm({ ...form, serviceCategories: event.target.value })} placeholder="Home Repair, Health" required />
          </label>
          <label className="text-sm font-semibold">
            Documents (JPG, PNG or PDF; max 5 MB each)
            <input className="field mt-1" type="file" multiple accept="image/png,image/jpeg,application/pdf" onChange={(event) => setFiles([...event.target.files])} />
          </label>
          <button className="btn btn-primary">Submit for verification</button>
        </form>

        <section className="card p-6 mt-5">
          <div className="flex items-start gap-3">
            <CalendarPlus size={21} className="text-brand-600 mt-1" />
            <div>
              <h2 className="font-bold text-xl">Availability calendar</h2>
              <p className="muted text-sm mt-1">Add one-hour appointment starts. A slot is reserved immediately when a customer requests it, preventing double bookings.</p>
            </div>
          </div>
          <form onSubmit={addSlot} className="flex flex-col sm:flex-row gap-3 mt-5">
            <label className="text-sm font-semibold flex-1">
              Start time
              <input className="field mt-1" type="datetime-local" step="3600" value={slotStart} onChange={(event) => setSlotStart(event.target.value)} required />
            </label>
            <button className="btn btn-primary sm:self-end" disabled={savingSlot}>{savingSlot ? 'Adding...' : 'Add hour'}</button>
          </form>
          {slotError && <p className="text-sm text-red-700 mt-4" role="alert">{slotError}</p>}
          <div className="grid gap-2 mt-5">
            {slots.map((slot) => (
              <div className="flex flex-wrap items-center justify-between gap-3 border rounded-xl p-3" key={slot._id}>
                <div>
                  <b className="text-sm">{new Date(slot.startAt).toLocaleString()}</b>
                  <p className="muted text-xs mt-1">{slot.booking?.trackingNumber ? `Booking ${slot.booking.trackingNumber}` : 'One-hour appointment'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill capitalize">{slot.status}</span>
                  {slot.status === 'available' && (
                    <button className="btn btn-light" type="button" aria-label="Remove available time" onClick={() => removeSlot(slot._id)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!slots.length && !slotError && <p className="muted text-sm">No future times added yet.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
