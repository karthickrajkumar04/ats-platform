import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' },
    { path: '/jobs', icon: '💼', label: 'Job Postings' },
    { path: '/candidates', icon: '👥', label: 'Candidates' },
    { path: '/pipeline', icon: '🔄', label: 'Pipeline' },
    { path: '/interviews', icon: '📅', label: 'Interviews' },
  ];

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="sidebar">
      <div className="sidebar-brand">
        <span>🎯</span> RecruitAI
      </div>
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <div
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span className="icon">{item.icon}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
          <div>
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role?.toUpperCase()}</div>
          </div>
        </div>
        <button className="btn-logout-sidebar" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
};
export default Sidebar;
