import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  end?: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  CANDIDATE: [
    { to: '/candidate', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
    { to: '/candidate/competencies', label: 'Competencies & AI Match', icon: 'bi-diagram-3' },
    { to: '/candidate/assessments', label: 'Assessments', icon: 'bi-journal-check' },
    { to: '/candidate/certificates', label: 'Certificates', icon: 'bi-award' },
    { to: '/candidate/jobs', label: 'Roles & Alignment', icon: 'bi-briefcase' },
    { to: '/candidate/profile', label: 'Profile & Skills', icon: 'bi-person-badge' },
  ],
  RECRUITER: [
    { to: '/recruiter', label: 'Organization Hub', icon: 'bi-building', end: true },
    { to: '/recruiter/assessments', label: 'Assessments & Assignments', icon: 'bi-clipboard2-check' },
    { to: '/recruiter/jobs', label: 'Role Postings', icon: 'bi-briefcase-fill' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Analytics Overview', icon: 'bi-graph-up-arrow', end: true },
    { to: '/admin/users', label: 'Users & Verification', icon: 'bi-people' },
    { to: '/admin/skills', label: 'Competencies & Skills', icon: 'bi-tags' },
    { to: '/admin/certificates', label: 'Certificates', icon: 'bi-patch-check' },
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  CANDIDATE: 'Candidate Portal',
  RECRUITER: 'Organization Portal',
  ADMIN: 'Admin Portal',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const items = NAV_BY_ROLE[user.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="d-flex flex-column h-100 p-3">
      <Link to="/" className="text-decoration-none d-flex align-items-center gap-2 px-2 py-2 mb-3">
        <div
          className="rounded d-flex align-items-center justify-content-center"
          style={{ width: 34, height: 34, backgroundColor: '#6d28d9' }}
        >
          <i className="bi bi-clipboard2-check text-white" />
        </div>
        <div>
          <div className="fw-bold text-white fs-6 lh-1">SkillAssess AI</div>
          <small className="text-white-50" style={{ fontSize: '0.72rem' }}>
            {ROLE_LABELS[user.role]}
          </small>
        </div>
      </Link>

      <nav className="d-flex flex-column gap-1 flex-grow-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) => `sa-nav-link ${isActive ? 'active' : ''}`}
          >
            <i className={`bi ${item.icon}`} />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <hr className="border-secondary my-3 opacity-25" />

        <Link
          to="/verify"
          onClick={() => setMobileMenuOpen(false)}
          className="sa-nav-link"
        >
          <i className="bi bi-shield-check" />
          <span>Verify Certificate</span>
        </Link>
      </nav>

      <div className="mt-auto pt-3 border-top border-secondary border-opacity-25">
        <div className="d-flex align-items-center gap-2 px-2 mb-3">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
            style={{ width: 34, height: 34, backgroundColor: '#6d28d9' }}
          >
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <div className="text-white fw-semibold text-truncate small">{user.fullName}</div>
            <div className="text-white-50 text-truncate" style={{ fontSize: '0.74rem' }}>
              {user.email}
            </div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn btn-outline-light btn-sm w-100">
          <i className="bi bi-box-arrow-right me-2" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sa-sidebar d-none d-lg-flex no-print">{sidebarContent}</aside>

      <div className="d-lg-none bg-navy px-3 py-2 d-flex align-items-center justify-content-between no-print">
        <Link to="/" className="text-decoration-none text-white fw-bold d-flex align-items-center gap-2">
          <i className="bi bi-clipboard2-check text-purple" />
          <span>SkillAssess AI</span>
        </Link>
        <button
          className="btn btn-outline-light btn-sm"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'}`} />
        </button>
      </div>
      {mobileMenuOpen && (
        <div className="d-lg-none bg-navy no-print">{sidebarContent}</div>
      )}

      <div className="flex-grow-1 d-flex flex-column min-vh-100 overflow-x-hidden">
        <header className="sa-topbar d-none d-lg-flex align-items-center justify-content-between no-print">
          <div className="d-flex align-items-center gap-2">
            <span className="fw-semibold text-navy">{ROLE_LABELS[user.role]}</span>
            <span className="text-muted small">• Competency Assessment &amp; Certification</span>
          </div>
          <Link to="/verify" className="btn btn-sm btn-outline-purple">
            Verify Certificate
          </Link>
        </header>

        <main className="p-3 p-md-4 flex-grow-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
