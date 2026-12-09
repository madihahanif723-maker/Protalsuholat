import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, Users } from 'lucide-react';
import { api } from '../context/AuthContext';

export default function SeniorDashboard({ user }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await api.get('/management/reports');
      setReport(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Team reports could not be loaded.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cards = [
    ['Active staff', report?.staffCount ?? '—', Users],
    ['Total tasks', report?.totalTasks ?? '—', ClipboardList],
    ['Awaiting review', report?.statusCounts?.submitted ?? '—', ClipboardList],
    ['Completed', report?.statusCounts?.approved ?? '—', ClipboardList],
  ];

  return (
    <main className="container dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow"><span className="eyebrow-line" />SENIOR WORKSPACE</div>
          <h1>Team operations</h1>
          <p>Assign work, follow staff activity and review submitted tasks.</p>
        </div>
        <div className="welcome-actions">
          <span className="welcome-date">Good to see you, {user.name?.split(' ')[0]}</span>
          <Link to="/management/tasks" className="btn btn-primary dashboard-action">Manage tasks <ArrowUpRight size={16} /></Link>
        </div>
      </section>
      {error && <div className="app-alert app-alert-error" role="alert">{error}<button type="button" onClick={load}>Retry</button></div>}
      <section className="stats-grid" aria-label="Team task summary">
        {cards.map(([label, value, Icon]) => (
          <article className="stat-card stat-mint" key={label}>
            <div className="stat-card-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
            <b className="stat-value">{value}</b>
            <div className="stat-card-bottom"><span>Current operations</span></div>
          </article>
        ))}
      </section>
      <section className="panel-card recent-card">
        <div className="panel-heading"><div><span className="panel-kicker">TEAM WORKFLOW</span><h2>Supervise assigned work</h2></div></div>
        <p className="muted mt-3">Senior access is limited to staff and task operations. Admin account management and system controls remain restricted to Admins.</p>
        <Link to="/management/tasks" className="text-link mt-4 inline-flex">Open staff and task management <ArrowUpRight size={15} /></Link>
      </section>
    </main>
  );
}
