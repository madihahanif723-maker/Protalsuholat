import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../context/AuthContext';

export default function Book() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [serviceError, setServiceError] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadSlots = useCallback(async () => {
    setLoadingSlots(true);
    setError('');
    try {
      const from = new Date();
      const to = new Date(from.getTime() + 31 * 24 * 60 * 60 * 1000);
      const response = await api.get('/availability', {
        params: { service: id, from: from.toISOString(), to: to.toISOString() },
      });
      setSlots(response.data);
      setSelectedSlot((current) => response.data.some((slot) => slot.id === current) ? current : '');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Appointment times could not be loaded.');
    } finally {
      setLoadingSlots(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    api.get(`/services/${id}`)
      .then((response) => { if (active) setService(response.data); })
      .catch((requestError) => { if (active) setServiceError(requestError.response?.data?.message || 'Service could not be loaded.'); });
    loadSlots();
    return () => { active = false; };
  }, [id, loadSlots]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await api.post('/bookings', { service: id, availabilitySlot: selectedSlot, address });
      const notice = response.data.notificationWarning || `Your tracking number is ${response.data.trackingNumber}`;
      await Swal.fire('Booking requested', notice, response.data.notificationWarning ? 'warning' : 'success');
      navigate('/bookings');
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Please try again.';
      await Swal.fire('Booking failed', message, 'error');
      if (requestError.response?.status === 409) loadSlots();
    } finally {
      setSubmitting(false);
    }
  };

  if (!service && !serviceError) return <div className="container py-20">Loading service...</div>;
  if (serviceError) return <div className="container py-20 text-red-700" role="alert">{serviceError}</div>;

  return (
    <main className="container py-12">
      <div className="max-w-xl mx-auto card p-7">
        <span className="pill">NEW BOOKING</span>
        <h1 className="text-2xl font-black mt-4">Book {service?.title || 'a service'}</h1>
        {service && <p className="muted mt-2">Starting from PKR {service.basePrice.toLocaleString()}</p>}
        <form onSubmit={submit} className="grid gap-4 mt-7">
          <label className="text-sm font-semibold">
            Service address
            <textarea className="field mt-1" rows="3" required minLength={5} maxLength={500} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="House, street, area, city" />
          </label>
          <label className="text-sm font-semibold">
            Available appointment
            <select className="field mt-1" required value={selectedSlot} onChange={(event) => setSelectedSlot(event.target.value)} disabled={loadingSlots || !slots.length}>
              <option value="">{loadingSlots ? 'Loading appointments...' : 'Choose an available appointment'}</option>
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {new Date(slot.startAt).toLocaleString()} · {slot.provider.name}
                </option>
              ))}
            </select>
          </label>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          {!loadingSlots && !error && !slots.length && (
            <p className="muted text-sm flex gap-2"><CalendarDays size={17} /> No verified provider has an open time in the next 31 days.</p>
          )}
          <button className="btn btn-primary" disabled={submitting || loadingSlots || !selectedSlot}>
            {submitting ? 'Requesting...' : 'Confirm booking request'}
          </button>
        </form>
      </div>
    </main>
  );
}
