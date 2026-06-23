import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../api';

const STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];
const STAGE_COLORS = {
  applied: '#1565c0', screening: '#e65100', interview: '#6a1b9a',
  offer: '#2e7d32', hired: '#1b5e20', rejected: '#c62828'
};

const ScoreBar = ({ score }) => {
  const cls = score >= 70 ? '#43a047' : score >= 40 ? '#fb8c00' : '#e53935';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
      <div style={{ flex: 1, height: 5, background: '#eee', borderRadius: 3 }}>
        <div style={{ width: `${score}%`, height: '100%', background: cls, borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: cls }}>{score}%</span>
    </div>
  );
};

const Pipeline = () => {
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [filterJob, setFilterJob] = useState('');
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [apps, j] = await Promise.all([API.get('/applications/'), API.get('/jobs/')]);
      setApplications(apps.data);
      setJobs(j.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const moveStage = async (appId, newStage) => {
    setMoving(appId);
    try {
      await API.put(`/applications/${appId}/stage`, { stage: newStage });
      setApplications(prev => prev.map(a => a.id === appId ? { ...a, stage: newStage } : a));
    } catch (err) { alert('Failed to update stage'); }
    finally { setMoving(null); }
  };

  const filtered = filterJob
    ? applications.filter(a => a.job_id === parseInt(filterJob))
    : applications;

  const byStage = (stage) => filtered.filter(a => a.stage === stage);

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div><h1>Hiring Pipeline</h1><p>Drag candidates through your hiring stages</p></div>
          <select className="btn btn-secondary" value={filterJob} onChange={e => setFilterJob(e.target.value)}
            style={{ minWidth: 200 }}>
            <option value="">All Jobs</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </div>

        <div className="pipeline">
          {STAGES.map(stage => {
            const cards = byStage(stage);
            return (
              <div className="pipeline-col" key={stage}>
                <div className="pipeline-col-header" style={{ background: STAGE_COLORS[stage], color: 'white' }}>
                  <span style={{ textTransform: 'capitalize' }}>{stage}</span>
                  <span style={{ background: 'rgba(255,255,255,0.25)', borderRadius: 12, padding: '0 8px', fontSize: '0.8rem' }}>{cards.length}</span>
                </div>
                <div className="pipeline-cards">
                  {cards.length === 0 && <div style={{ textAlign: 'center', color: '#bbb', fontSize: '0.8rem', padding: '1rem' }}>Empty</div>}
                  {cards.map(app => (
                    <div className="pipeline-card" key={app.id}
                      style={{ borderLeftColor: STAGE_COLORS[stage], opacity: moving === app.id ? 0.5 : 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#203a43' }}>{app.candidate_name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '0.3rem' }}>{app.job_title}</div>
                      <ScoreBar score={parseFloat(app.match_score || 0)} />
                      <div style={{ marginTop: '0.6rem', display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {STAGES.filter(s => s !== stage).map(s => (
                          <button key={s} onClick={() => moveStage(app.id, s)}
                            style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: '#f0f0f0', border: 'none', borderRadius: 4, cursor: 'pointer', color: '#333', transition: 'background 0.2s' }}
                            onMouseOver={e => e.target.style.background = '#e0e0e0'}
                            onMouseOut={e => e.target.style.background = '#f0f0f0'}>
                            → {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default Pipeline;
