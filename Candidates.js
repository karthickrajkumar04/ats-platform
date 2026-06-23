import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../api';

const Candidates = () => {
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [file, setFile] = useState(null);
  const [jobId, setJobId] = useState('');
  const [manual, setManual] = useState({ name: '', email: '', phone: '', location: '', current_role: '', experience_years: 0, skills: '' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [c, j] = await Promise.all([API.get('/candidates/'), API.get('/jobs/')]);
      setCandidates(c.data);
      setJobs(j.data.filter(j => j.status === 'open'));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return alert('Please select a file');
    setUploading(true); setUploadResult(null);
    const formData = new FormData();
    formData.append('file', file);
    if (jobId) formData.append('job_id', jobId);
    try {
      const res = await API.post('/candidates/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult(res.data);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Upload failed');
    } finally { setUploading(false); }
  };

  const handleManual = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(manual).forEach(([k, v]) => formData.append(k, v));
    try {
      await API.post('/candidates/manual', formData);
      setShowManual(false);
      setManual({ name: '', email: '', phone: '', location: '', current_role: '', experience_years: 0, skills: '' });
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || 'Failed to add candidate'); }
  };

  const deleteCandidate = async (id) => {
    if (!window.confirm('Delete this candidate?')) return;
    await API.delete(`/candidates/${id}`);
    fetchData();
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div><h1>Candidates</h1><p>{candidates.length} candidates in database</p></div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => { setShowManual(!showManual); setShowUpload(false); }}>+ Add Manually</button>
            <button className="btn btn-primary" onClick={() => { setShowUpload(!showUpload); setShowManual(false); }}>📄 Upload Resume</button>
          </div>
        </div>

        {showUpload && (
          <div className="card">
            <h2 style={{ marginBottom: '1.25rem', color: '#203a43' }}>Upload & Parse Resume (AI)</h2>
            <form onSubmit={handleUpload}>
              <div className="form-row">
                <div className="form-group">
                  <label>Resume File (PDF / DOCX / TXT)</label>
                  <input type="file" accept=".pdf,.docx,.txt"
                    onChange={e => { setFile(e.target.files[0]); setUploadResult(null); }} />
                </div>
                <div className="form-group">
                  <label>Apply to Job (optional)</label>
                  <select value={jobId} onChange={e => setJobId(e.target.value)}>
                    <option value="">— Select job —</option>
                    {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={uploading}>
                {uploading ? '⏳ Parsing...' : '🤖 Parse with AI'}
              </button>
            </form>

            {uploadResult && (
              <div style={{ marginTop: '1.5rem', background: '#f0faf4', border: '1px solid #a5d6a7', borderRadius: 10, padding: '1.25rem' }}>
                <h3 style={{ color: '#2e7d32', marginBottom: '1rem' }}>✅ Resume Parsed Successfully!</h3>
                <div className="form-row">
                  <div><b>Name:</b> {uploadResult.parsed?.name}</div>
                  <div><b>Email:</b> {uploadResult.parsed?.email}</div>
                  <div><b>Phone:</b> {uploadResult.parsed?.phone || '—'}</div>
                  <div><b>Experience:</b> {uploadResult.parsed?.experience_years} yrs</div>
                </div>
                <div style={{ marginTop: '0.75rem' }}>
                  <b>Extracted Skills:</b>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                    {uploadResult.parsed?.skills?.map(s => (
                      <span key={s} className="badge badge-blue">{s}</span>
                    ))}
                  </div>
                </div>
                {uploadResult.match_score !== undefined && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <b>AI Match Score:</b>{' '}
                    <span style={{ color: uploadResult.match_score >= 70 ? '#2e7d32' : uploadResult.match_score >= 40 ? '#e65100' : '#c62828', fontWeight: 700, fontSize: '1.1rem' }}>
                      {uploadResult.match_score}%
                    </span>
                    <div style={{ marginTop: '0.4rem' }}>
                      <b>Matched Skills:</b> {uploadResult.matched_skills?.join(', ') || 'None'}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {showManual && (
          <div className="card">
            <h2 style={{ marginBottom: '1.25rem', color: '#203a43' }}>Add Candidate Manually</h2>
            <form onSubmit={handleManual}>
              <div className="form-row">
                <div className="form-group"><label>Full Name *</label>
                  <input type="text" value={manual.name} onChange={e => setManual({...manual, name: e.target.value})} required /></div>
                <div className="form-group"><label>Email *</label>
                  <input type="email" value={manual.email} onChange={e => setManual({...manual, email: e.target.value})} required /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Phone</label>
                  <input type="text" value={manual.phone} onChange={e => setManual({...manual, phone: e.target.value})} /></div>
                <div className="form-group"><label>Location</label>
                  <input type="text" value={manual.location} onChange={e => setManual({...manual, location: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Current Role</label>
                  <input type="text" value={manual.current_role} onChange={e => setManual({...manual, current_role: e.target.value})} /></div>
                <div className="form-group"><label>Experience (years)</label>
                  <input type="number" value={manual.experience_years} min="0" onChange={e => setManual({...manual, experience_years: e.target.value})} /></div>
              </div>
              <div className="form-group"><label>Skills (comma-separated)</label>
                <input type="text" placeholder="e.g. python,react,sql" value={manual.skills} onChange={e => setManual({...manual, skills: e.target.value})} /></div>
              <button type="submit" className="btn btn-primary">Add Candidate</button>
            </form>
          </div>
        )}

        <div className="card">
          {candidates.length === 0 ? <p className="no-data">No candidates yet. Upload a resume to get started!</p> : (
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Experience</th><th>Skills</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {candidates.map(c => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      {c.current_role && <div style={{ fontSize: '0.78rem', color: '#888' }}>{c.current_role}</div>}
                    </td>
                    <td>{c.email}</td>
                    <td>{c.experience_years} yrs</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {(c.skills || '').split(',').filter(Boolean).slice(0, 4).map(s => (
                          <span key={s} className="badge badge-blue" style={{ fontSize: '0.72rem' }}>{s.trim()}</span>
                        ))}
                        {(c.skills || '').split(',').filter(Boolean).length > 4 &&
                          <span className="badge badge-gray" style={{ fontSize: '0.72rem' }}>+{(c.skills || '').split(',').length - 4}</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => setSelected(c)}>View</button>
                        <button className="btn btn-sm btn-danger" onClick={() => deleteCandidate(c.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <div className="modal-overlay" onClick={() => setSelected(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2>👤 {selected.name}</h2>
                <button className="btn-close" onClick={() => setSelected(null)}>✕</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div><b>Email:</b> {selected.email}</div>
                <div><b>Phone:</b> {selected.phone || '—'}</div>
                <div><b>Location:</b> {selected.location || '—'}</div>
                <div><b>Current Role:</b> {selected.current_role || '—'}</div>
                <div><b>Experience:</b> {selected.experience_years} years</div>
                <div>
                  <b>Skills:</b>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                    {(selected.skills || '').split(',').filter(Boolean).map(s => (
                      <span key={s} className="badge badge-blue">{s.trim()}</span>
                    ))}
                  </div>
                </div>
                {selected.resume_text && (
                  <div>
                    <b>Resume Preview:</b>
                    <div style={{ background: '#f8f9fa', borderRadius: 8, padding: '0.75rem', marginTop: '0.5rem', fontSize: '0.82rem', color: '#555', maxHeight: 200, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                      {selected.resume_text.slice(0, 800)}...
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default Candidates;
