import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { api } from '../context/AuthContext';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await api.get('/notifications');
      setItems(response.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Notifications could not be loaded.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const read = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await load();
      window.dispatchEvent(new Event('sahulat:notifications:refresh'));
    } catch (requestError) {
      Swal.fire('Could not update notification', requestError.response?.data?.message || 'Please try again.', 'error');
    }
  };

  return (
    <main className="container py-10">
      <h1 className="text-3xl font-black">Notifications</h1>
      <p className="muted mt-2">Booking alerts and account updates are saved here.</p>
      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      <div className="grid gap-3 mt-7">
        {items.map((notification) => (
          <button
            type="button"
            onClick={() => read(notification._id)}
            className={`card p-5 text-left ${notification.isRead ? 'opacity-60' : ''}`}
            key={notification._id}
          >
            <div className="flex justify-between">
              <b>{notification.title}</b>
              {!notification.isRead && <span className="pill">New</span>}
            </div>
            <p className="text-sm muted mt-2">{notification.message}</p>
            <p className="text-xs muted mt-3">{new Date(notification.createdAt).toLocaleString()}</p>
          </button>
        ))}
        {!items.length && !error && <div className="card p-8 text-center muted">You are all caught up.</div>}
      </div>
    </main>
  );
}
