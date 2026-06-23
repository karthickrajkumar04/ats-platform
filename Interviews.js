import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../api';

const Interviews = () => {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    application_id: '', interviewer_id: '', scheduled_at: '',
    duration_minutes: 60, interview_type: 'Technical', mode: 'Video Call', meeting_link: ''
  });
  const [feedback, setFeedback] = useState({ feedback: '', rating: 5, status: 'completed' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [iv, apps] = await Promise.all([
        API.get('/interviews/'),
        API.get('/applications/')
      ]);
      setInterviews(iv.data);
      setApplications(apps.data.filter(a => ['screening', 'interview'].includes(a.stage)));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const scheduleInterview = async (e) => {
    e.preventDefault();
    try {
      await API.post('/interviews/', form);
      setShowForm(false);
      setForm({ application_id: '', interviewer_id: '', scheduled_at: '', duration_minutes: 60, interview_type: 'Technical', mode: 'Video Call', meeting_link: '' });
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || 'Failed to schedule'); }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    try {
      await API.put(`/interviews/${feedbackModal.id}/feedback`, feedback);
      setFeedbackModal(null);
      setFeedback({ feedback: '', rating: 5, status: 'completed' });
      fetchData();
    } catch (err) { alert('Failed to submit feedback'); }
  };

  const cancelInterview = async (id) => {
    if (!window.confirm('Cancel this interview?')) return;
    await API.delete(`/interviews/${id}`);
    fetchData();
  };

  const statusBadge = (s) => {
    const map = { scheduled: 'badge-blue', completed: 'badge-green', cancelled: 'badge-red' };
    return map[s] || 'badge-gray';
  };

  const stars = (r) => '★'.repeat(r) + '☆'.repeat(5 - r);

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div><h1>Interviews</h1><p>{interviews.length} total interviews</p></div>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ Cancel' : '+ Schedule Interview'}
          </button>
        </div>

        {showForm && (
          <div className="card">
            <h2 style={{ marginBottom: '1.25rem', color: '#203a43' }}>Schedule New Interview</h2>
            <form onSubmit={scheduleInterview}>
              <div className="form-row">
                <div className="form-group">
                  <label>Application (Candidate → Job) *</label>
                  <select value={form.application_id} onChange={e => setForm({...form, application_id: e.target.value})} required>
                    <option value="">Select application</option>
                    {applications.map(a => (
                      <option key={a.id} value={a.id}>{a.candidate_name} → {a.job_title}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Interviewer ID</label>
                  <input type="number" placeholder="Enter interviewer user ID" value={form.interviewer_id}
                    onChange={e => setForm({...form, interviewer_id: e.target.value})} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date & Time *</label>
                  <input type="datetime-local" value={form.scheduled_at}
                    onChange={e => setForm({...form, scheduled_at: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <input type="number" value={form.duration_minutes}
                    onChange={e => setForm({...form, duration_minutes: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Interview Type</label>
                  <select value={form.interview_type} onChange={e => setForm({...form, interview_type: e.target.value})}>
                    <option>Technical</option><option>HR</option><option>Final</option><option>Cultural Fit</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Mode</label>
                  <select value={form.mode} onChange={e => setForm({...form, mode: e.target.value})}>
                    <option>Video Call</option><option>In-person</option><option>Phone</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Meeting Link</label>
                <input type="url" placeholder="https://meet.google.com/..." value={form.meeting_link}
                  onChange={e => setForm({...form, meeting_link: e.target.value})} />
              </div>
              <button type="submit" className="btn btn-primary">Schedule Interview</button>
            </form>
          </div>
        )}

        <div className="card">
          {interviews.length === 0 ? <p className="no-data">No interviews scheduled yet.</p> : (
            <table>
              <thead>
                <tr><th>Candidate</th><th>Job</th><th>Type</th><th>Mode</th><th>Scheduled At</th><th>Status</th><th>Rating</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {interviews.map(iv => (
                  <tr key={iv.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{iv.candidate_name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#888' }}>{iv.candidate_email}</div>
                    </td>
                    <td>{iv.job_title}</td>
                    <td><span className="badge badge-purple">{iv.interview_type}</span></td>
                    <td>{iv.mode}</td>
                    <td>
                      <div>{new Date(iv.scheduled_at).toLocaleDateString()}</div>
                      <div style={{ fontSize: '0.78rem', color: '#888' }}>{new Date(iv.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td><span className={`badge ${statusBadge(iv.status)}`}>{iv.status}</span></td>
                    <td>
                      {iv.rating ? <span style={{ color: '#f57c00', fontSize: '1rem' }}>{stars(iv.rating)}</span> : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        {iv.status === 'scheduled' && (
                          <>
                            <button className="btn btn-sm btn-success" onClick={() => setFeedbackModal(iv)}>Feedback</button>
                            <button className="btn btn-sm btn-danger" onClick={() => cancelInterview(iv.id)}>Cancel</button>
                          </>
                        )}
                        {iv.meeting_link && (
                          <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary">Join</a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {feedbackModal && (
          <div className="modal-overlay" onClick={() => setFeedbackModal(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Interview Feedback</h2>
                <button className="btn-close" onClick={() => setFeedbackModal(null)}>✕</button>
              </div>
              <p style={{ marginBottom: '1rem', color: '#666' }}>
                {feedbackModal.candidate_name} — {feedbackModal.interview_type} Interview
              </p>
              <form onSubmit={submitFeedback}>
                <div className="form-group">
                  <label>Feedback / Notes *</label>
                  <textarea placeholder="Write detailed interview feedback..." value={feedback.feedback}
                    onChange={e => setFeedback({...feedback, feedback: e.target.value})} required
                    style={{ minHeight: 120 }} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Rating (1–5)</label>
                    <select value={feedback.rating} onChange={e => setFeedback({...feedback, rating: parseInt(e.target.value)})}>
                      {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} — {'★'.repeat(n)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Outcome</label>
                    <select value={feedback.status} onChange={e => setFeedback({...feedback, status: e.target.value})}>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">Submit Feedback</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default Interviews;
