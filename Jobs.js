import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../api';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '', department: '', location: '', description: '',
    requirements: '', required_skills: '', experience_years: 0, job_type: 'Full-time'
  });

  useEffect(() => { fetchJobs(); }, []);

  const fetchJobs = async () => {
    try {
      const res = await API.get('/jobs/');
      setJobs(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post('/jobs/', form);
      setShowForm(false);
      setForm({ title: '', department: '', location: '', description: '', requirements: '', required_skills: '', experience_years: 0, job_type: 'Full-time' });
      fetchJobs();
    } catch (err) { alert('Failed to create job'); }
  };

  const toggleStatus = async (job) => {
    const newStatus = job.status === 'open' ? 'closed' : 'open';
    await API.put(`/jobs/${job.id}`, { status: newStatus });
    fetchJobs();
  };

  const deleteJob = async (id) => {
    if (!window.confirm('Delete this job posting?')) return;
    await API.delete(`/jobs/${id}`);
    fetchJobs();
  };

  const statusBadge = (s) => s === 'open' ? 'badge-green' : s === 'paused' ? 'badge-orange' : 'badge-red';

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div><h1>Job Postings</h1><p>Manage all open positions</p></div>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ Cancel' : '+ Post New Job'}
          </button>
        </div>

        {showForm && (
          <div className="card">
            <h2 style={{ marginBottom: '1.5rem', color: '#203a43' }}>Post New Job</h2>
            <form onSubmit={handleCreate}>
              <div className="form-row">
                <div className="form-group">
                  <label>Job Title *</label>
                  <input type="text" placeholder="e.g. Frontend Developer" value={form.title}
                    onChange={e => setForm({...form, title: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>Department</label>
                  <input type="text" placeholder="e.g. Engineering" value={form.department}
                    onChange={e => setForm({...form, department: e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Location</label>
                  <input type="text" placeholder="e.g. Chennai, India" value={form.location}
                    onChange={e => setForm({...form, location: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Job Type</label>
                  <select value={form.job_type} onChange={e => setForm({...form, job_type: e.target.value})}>
                    <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Job Description *</label>
                <textarea placeholder="Describe the role, responsibilities..." value={form.description}
                  onChange={e => setForm({...form, description: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Requirements *</label>
                <textarea placeholder="List qualifications and requirements..." value={form.requirements}
                  onChange={e => setForm({...form, requirements: e.target.value})} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Required Skills (comma-separated) *</label>
                  <input type="text" placeholder="e.g. react,python,postgresql" value={form.required_skills}
                    onChange={e => setForm({...form, required_skills: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>Experience (years)</label>
                  <input type="number" value={form.experience_years} min="0"
                    onChange={e => setForm({...form, experience_years: e.target.value})} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Post Job</button>
            </form>
          </div>
        )}

        <div className="card">
          {jobs.length === 0 ? <p className="no-data">No job postings yet. Create one above!</p> : (
            <table>
              <thead>
                <tr><th>Title</th><th>Department</th><th>Location</th><th>Type</th><th>Applicants</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {jobs.map(j => (
                  <tr key={j.id}>
                    <td><div style={{ fontWeight: 600 }}>{j.title}</div><div style={{ fontSize: '0.78rem', color: '#888' }}>Posted {new Date(j.created_at).toLocaleDateString()}</div></td>
                    <td>{j.department || '—'}</td>
                    <td>{j.location || '—'}</td>
                    <td><span className="badge badge-blue">{j.job_type}</span></td>
                    <td><span style={{ fontWeight: 700, color: '#203a43' }}>{j.application_count}</span></td>
                    <td><span className={`badge ${statusBadge(j.status)}`}>{j.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => toggleStatus(j)}>
                          {j.status === 'open' ? 'Close' : 'Open'}
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => deleteJob(j.id)}>Delete</button>
                      </div>
                    </td>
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
export default Jobs;
