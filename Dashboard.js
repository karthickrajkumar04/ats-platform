import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../api';

const ScoreBar = ({ score }) => {
  const cls = score >= 70 ? 'score-high' : score >= 40 ? 'score-mid' : 'score-low';
  return (
    <div className="score-bar">
      <div className="score-track">
        <div className={`score-fill ${cls}`} style={{ width: `${score}%` }} />
      </div>
      <span className="score-text">{score}%</span>
    </div>
  );
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [pipeline, setPipeline] = useState({});
  const [recentApps, setRecentApps] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get('/applications/stats/overview'),
      API.get('/applications/pipeline/summary'),
      API.get('/applications/'),
      API.get('/interviews/upcoming'),
    ]).then(([s, p, a, i]) => {
      setStats(s.data);
      setPipeline(p.data);
      setRecentApps(a.data.slice(0, 5));
      setUpcoming(i.data);
    }).catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;

  const stageBadge = (stage) => {
    const map = {
      applied: 'badge-blue', screening: 'badge-orange',
      interview: 'badge-purple', offer: 'badge-green',
      hired: 'badge-green', rejected: 'badge-red'
    };
    return map[stage] || 'badge-gray';
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header">
          <h1>Dashboard</h1>
          <p>Welcome back! Here's your recruitment overview.</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card"><h3>{stats?.open_jobs || 0}</h3><p>Open Jobs</p></div>
          <div className="stat-card"><h3>{stats?.total_candidates || 0}</h3><p>Candidates</p></div>
          <div className="stat-card"><h3>{stats?.total_applications || 0}</h3><p>Applications</p></div>
          <div className="stat-card"><h3>{stats?.hired || 0}</h3><p>Hired</p></div>
          <div className="stat-card"><h3>{stats?.avg_match_score || 0}%</h3><p>Avg AI Match</p></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="card">
            <div className="card-header"><h2>Pipeline Summary</h2></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {Object.entries(pipeline).map(([stage, count]) => (
                <div key={stage} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600, fontSize: '0.9rem' }}>{stage}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: 120, height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min((count / (stats?.total_applications || 1)) * 100, 100)}%`, height: '100%', background: '#4fc3f7', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontWeight: 700, color: '#203a43', minWidth: 24 }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h2>Upcoming Interviews</h2></div>
            {upcoming.length === 0 ? <p className="no-data">No upcoming interviews</p> :
              upcoming.slice(0, 5).map(i => (
                <div key={i.id} style={{ padding: '0.6rem 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{i.candidate_name}</div>
                  <div style={{ fontSize: '0.8rem', color: '#888' }}>{i.job_title} • {i.interview_type}</div>
                  <div style={{ fontSize: '0.8rem', color: '#4fc3f7', fontWeight: 600 }}>
                    {new Date(i.scheduled_at).toLocaleString()}
                  </div>
                </div>
              ))
            }
          </div>
        </div>

        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header"><h2>Recent Applications</h2></div>
          {recentApps.length === 0 ? <p className="no-data">No applications yet</p> : (
            <table>
              <thead><tr><th>Candidate</th><th>Job</th><th>AI Match</th><th>Stage</th><th>Date</th></tr></thead>
              <tbody>
                {recentApps.map(a => (
                  <tr key={a.id}>
                    <td><div style={{ fontWeight: 600 }}>{a.candidate_name}</div><div style={{ fontSize: '0.8rem', color: '#888' }}>{a.candidate_email}</div></td>
                    <td>{a.job_title}</td>
                    <td style={{ minWidth: 160 }}><ScoreBar score={parseFloat(a.match_score)} /></td>
                    <td><span className={`badge ${stageBadge(a.stage)}`}>{a.stage}</span></td>
                    <td>{new Date(a.applied_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
