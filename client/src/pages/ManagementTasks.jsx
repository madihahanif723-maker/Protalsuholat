import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, Users } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../context/AuthContext';

const emptyTask = { assignedTo: '', title: '', description: '', dueDate: '' };
const taskStatuses = ['assigned', 'in_progress', 'submitted', 'needs_revision', 'approved'];

export default function ManagementTasks() {
  const [staff, setStaff] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [report, setReport] = useState(null);
  const [form, setForm] = useState(emptyTask);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [staffResponse, taskResponse, reportResponse] = await Promise.all([
        api.get('/management/staff'),
        api.get('/management/tasks'),
        api.get('/management/reports'),
      ]);
      setStaff(staffResponse.data);
      setTasks(taskResponse.data);
      setReport(reportResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Staff and task information could not be loaded.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const assignTask = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/management/tasks', form);
      setForm(emptyTask);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Task could not be assigned.');
    } finally {
      setSaving(false);
    }
  };

  const reviewTask = async (task, status) => {
    let reviewNote = '';
    if (status === 'needs_revision') {
      const result = await Swal.fire({
        title: 'Request a revision',
        input: 'textarea',
        inputLabel: 'Explain what needs to be changed',
        inputValidator: (value) => value.trim().length < 5 ? 'Please provide a short reason.' : undefined,
        showCancelButton: true,
        confirmButtonText: 'Send feedback',
      });
      if (!result.isConfirmed) return;
      reviewNote = result.value;
    } else {
      const result = await Swal.fire({ title: 'Approve this task?', showCancelButton: true, confirmButtonText: 'Approve' });
      if (!result.isConfirmed) return;
    }
    try {
      await api.patch(`/management/tasks/${task._id}`, { status, reviewNote });
      await load();
    } catch (requestError) {
      Swal.fire('Review not saved', requestError.response?.data?.message || 'Please try again.', 'error');
    }
  };

  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">TEAM OPERATIONS</span><h1>Staff and tasks</h1><p>Assign work, monitor task progress and review submissions.</p></div>
        <div className="admin-users-total"><Users size={18} /><b>{report?.staffCount ?? 0}</b><span>active staff</span></div>
      </header>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
      <section className="stats-grid" aria-label="Task report">
        {taskStatuses.map((status) => (
          <article className="stat-card stat-mint" key={status}>
            <div className="stat-card-top"><span className="capitalize">{status.replaceAll('_', ' ')}</span><span className="stat-icon"><ClipboardList size={18} /></span></div>
            <b className="stat-value">{report?.statusCounts?.[status] ?? '—'}</b>
            <div className="stat-card-bottom"><span>Tasks</span></div>
          </article>
        ))}
      </section>
      <form className="admin-user-editor mt-6" onSubmit={assignTask}>
        <div className="admin-user-editor-heading"><div><span className="app-page-kicker">NEW ASSIGNMENT</span><h2>Assign staff work</h2></div></div>
        {!staff.length && <p className="muted">No active Staff accounts exist yet. An Admin can assign the Staff role in User management.</p>}
        <div className="admin-user-editor-fields">
          <label>Staff member<select className="field" required value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })}><option value="">Select staff</option>{staff.map((member) => <option value={member._id} key={member._id}>{member.name} · {member.email}</option>)}</select></label>
          <label>Task title<input className="field" required minLength={4} maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>Due date<input className="field" type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value || '' })} /></label>
          <label className="md:col-span-2">Description<textarea className="field" required minLength={10} maxLength={3000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        </div>
        <button className="btn btn-primary mt-4" type="submit" disabled={saving || !staff.length}>{saving ? 'Assigning…' : 'Assign task'}</button>
      </form>
      <section className="mt-8">
        <div className="flex items-center justify-between gap-3 mb-4"><h2 className="text-xl font-bold">Team activity</h2><button className="btn btn-light" type="button" onClick={load}><RefreshCw size={15} /> Refresh</button></div>
        <div className="grid gap-4">
          {tasks.map((task) => (
            <article className="panel-card p-5" key={task._id}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="panel-kicker">{task.assignedTo?.name || 'Staff'} · {task.assignedBy?.name || 'Manager'}</span><h3 className="text-lg font-bold mt-1">{task.title}</h3></div><span className="pill capitalize">{task.status.replaceAll('_', ' ')}</span></div>
              <p className="muted mt-2">{task.description}</p>
              {task.dueDate && <p className="text-sm mt-2">Due {new Date(task.dueDate).toLocaleDateString()}</p>}
              {task.staffNote && <p className="text-sm mt-2"><b>Staff update:</b> {task.staffNote}</p>}
              {task.reviewNote && <p className="text-sm mt-2"><b>Review note:</b> {task.reviewNote}</p>}
              {task.status === 'submitted' && <div className="flex flex-wrap gap-2 mt-4"><button className="btn btn-primary" type="button" onClick={() => reviewTask(task, 'approved')}>Approve work</button><button className="btn btn-light" type="button" onClick={() => reviewTask(task, 'needs_revision')}>Request revision</button></div>}
              {task.statusHistory?.length > 0 && <details className="mt-4 text-sm"><summary className="cursor-pointer">Activity history</summary><ul className="grid gap-1 mt-2">{task.statusHistory.map((entry) => <li key={entry._id || `${entry.status}-${entry.createdAt}`}>{entry.status.replaceAll('_', ' ')}{entry.changedBy?.name ? ` by ${entry.changedBy.name}` : ''} · {new Date(entry.createdAt).toLocaleString()}{entry.note ? ` — ${entry.note}` : ''}</li>)}</ul></details>}
            </article>
          ))}
          {!tasks.length && <div className="panel-card p-8 text-center muted">No tasks have been assigned yet.</div>}
        </div>
      </section>
    </main>
  );
}
