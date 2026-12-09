import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ClipboardList, Clock3, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../context/AuthContext';

export default function StaffDashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/staff/tasks');
      setTasks(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your assigned tasks could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateTask = async (task, status) => {
    let note = '';
    if (status === 'submitted') {
      const result = await Swal.fire({
        title: 'Submit task for review?',
        input: 'textarea',
        inputLabel: 'Work completed or handoff notes (optional)',
        showCancelButton: true,
        confirmButtonText: 'Submit',
      });
      if (!result.isConfirmed) return;
      note = result.value || '';
    }
    try {
      await api.patch(`/staff/tasks/${task._id}`, { status, note });
      await load();
    } catch (requestError) {
      Swal.fire('Task not updated', requestError.response?.data?.message || 'Please try again.', 'error');
    }
  };

  return (
    <main className="container dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow"><span className="eyebrow-line" />STAFF WORKSPACE</div>
          <h1>Your assigned tasks</h1>
          <p>Update your assigned work and submit completed tasks for review.</p>
        </div>
        <div className="welcome-actions"><span className="welcome-date">Good to see you, {user?.name?.split(' ')[0]}</span></div>
      </section>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
      <section className="grid gap-4">
        {loading ? <div className="panel-card p-6">Loading your tasks…</div>
          : tasks.length ? tasks.map((task) => (
            <article className="panel-card p-5" key={task._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><span className="panel-kicker">ASSIGNED TASK</span><h2 className="text-lg font-bold mt-1">{task.title}</h2></div>
                <span className="pill capitalize">{task.status.replaceAll('_', ' ')}</span>
              </div>
              <p className="muted mt-3">{task.description}</p>
              {task.dueDate && <p className="text-sm mt-2"><Clock3 size={14} className="inline mr-1" />Due {new Date(task.dueDate).toLocaleDateString()}</p>}
              {task.reviewNote && <p className="app-alert app-alert-error mt-3">Review note: {task.reviewNote}</p>}
              {task.staffNote && <p className="text-sm muted mt-2">Your latest note: {task.staffNote}</p>}
              {task.status === 'assigned' || task.status === 'needs_revision' ? (
                <button className="btn btn-primary mt-4" type="button" onClick={() => updateTask(task, 'in_progress')}><ClipboardList size={15} /> Start task</button>
              ) : task.status === 'in_progress' ? (
                <button className="btn btn-primary mt-4" type="button" onClick={() => updateTask(task, 'submitted')}><CheckCircle2 size={15} /> Submit for review</button>
              ) : task.status === 'submitted' ? (
                <p className="text-sm muted mt-4"><Clock3 size={15} className="inline mr-1" />Submitted and waiting for Senior review.</p>
              ) : (
                <p className="text-sm text-green-700 mt-4"><CheckCircle2 size={15} className="inline mr-1" />Approved</p>
              )}
              {task.statusHistory?.length > 0 && (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer">Activity history <ArrowUpRight size={14} className="inline" /></summary>
                  <ul className="grid gap-1 mt-2">{task.statusHistory.map((entry) => <li key={entry._id || `${entry.status}-${entry.createdAt}`}>{entry.status.replaceAll('_', ' ')}{entry.changedBy?.name ? ` by ${entry.changedBy.name}` : ''} · {new Date(entry.createdAt).toLocaleString()}{entry.note ? ` — ${entry.note}` : ''}</li>)}</ul>
                </details>
              )}
            </article>
          )) : <div className="panel-card p-8 text-center"><ClipboardList size={24} className="mx-auto" /><b className="block mt-2">No tasks assigned</b><p className="muted mt-1">New assignments from your Senior team will appear here.</p></div>}
      </section>
      <button className="btn btn-light mt-5" type="button" onClick={load}><RefreshCw size={15} /> Refresh tasks</button>
    </main>
  );
}
