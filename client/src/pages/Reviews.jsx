import { useCallback, useEffect, useState } from 'react';
import { MessageSquareText, Pencil, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { api, useAuth } from '../context/AuthContext';

export default function Reviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [editingId, setEditingId] = useState('');
  const [draft, setDraft] = useState({ rating: 5, comment: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/reviews');
      setReviews(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Reviews could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (event, review) => {
    event.preventDefault();
    try {
      await api.patch(`/reviews/${review._id}`, { rating: Number(draft.rating), comment: draft.comment });
      setEditingId('');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Review could not be updated.');
    }
  };

  const remove = async (review) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try {
      await api.delete(`/reviews/${review._id}`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Review could not be deleted.');
    }
  };

  const heading = user.role === 'provider' ? 'Reviews from customers' : user.role === 'admin' ? 'Review moderation' : 'My reviews';

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">SERVICE FEEDBACK</span><h1>{heading}</h1><p>{user.role === 'provider' ? 'Feedback customers have left on your completed bookings.' : user.role === 'admin' ? 'Review marketplace feedback and remove content when needed.' : 'Update or remove reviews you have submitted.'}</p></div>
        <span className="app-page-heading-icon"><Star size={21} /></span>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}

      <section className="review-list">
        {loading ? <div className="app-panel app-empty-state">Loading reviews…</div>
          : reviews.length ? reviews.map((review) => {
            const ownReview = user.role === 'customer' && String(review.customer?._id) === String(user.id);
            return (
              <article className="app-panel review-card" key={review._id}>
                <header className="review-card-heading">
                  <span className="review-avatar">{(user.role === 'provider' ? review.customer?.name : review.provider?.name)?.trim()?.[0]?.toUpperCase() || 'S'}</span>
                  <div><b>{user.role === 'provider' ? review.customer?.name || 'Customer' : review.provider?.name || 'Provider'}</b><small>{review.booking?.service?.title || 'Completed service'} · {review.booking?.trackingNumber || 'Booking'}</small></div>
                  <span className="review-rating"><Star size={15} fill="currentColor" /> {review.rating}/5</span>
                </header>
                {editingId === review._id ? (
                  <form className="review-edit-form" onSubmit={(event) => save(event, review)}>
                    <label>Rating<select className="field" value={draft.rating} onChange={(event) => setDraft({ ...draft, rating: event.target.value })}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating}>{rating}</option>)}</select></label>
                    <label>Comment<textarea className="field" rows="3" maxLength={1000} value={draft.comment} onChange={(event) => setDraft({ ...draft, comment: event.target.value })} /></label>
                    <div><button className="btn btn-primary" type="submit">Save review</button><button className="btn btn-light" type="button" onClick={() => setEditingId('')}>Cancel</button></div>
                  </form>
                ) : <p className="review-comment">{review.comment || 'No written comment.'}</p>}
                <footer className="review-card-footer">
                  <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                  {user.role === 'customer' && ownReview && editingId !== review._id && <button className="btn btn-light" type="button" onClick={() => { setEditingId(review._id); setDraft({ rating: review.rating, comment: review.comment || '' }); }}><Pencil size={14} /> Edit</button>}
                  {(ownReview || user.role === 'admin') && <button className="btn btn-danger-light" type="button" onClick={() => remove(review)}><Trash2 size={14} /> Delete</button>}
                </footer>
              </article>
            );
          }) : <div className="app-panel app-empty-state"><MessageSquareText size={24} /><b>No reviews yet</b><span>{user.role === 'provider' ? 'Customer feedback will appear after a completed booking is reviewed.' : 'Once a completed booking is reviewed, it will appear here.'}</span></div>}
      </section>
      {user.role === 'customer' && <p className="app-help-note"><ShieldCheck size={14} /> Reviews can only be submitted for completed bookings. You can also add one from the My Bookings page.</p>}
    </main>
  );
}
