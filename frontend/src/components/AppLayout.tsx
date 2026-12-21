import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  ClipboardCheck,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Tags,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { BrandLogo } from './BrandLogo';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  end?: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavEntry[]> = {
  CANDIDATE: [
    { to: '/candidate', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/candidate/competencies', label: 'Competencies & Match', icon: GitBranch },
    { to: '/candidate/assessments', label: 'Assessments', icon: ClipboardCheck },
    { to: '/candidate/certificates', label: 'Certificates', icon: Award },
    { to: '/candidate/jobs', label: 'Roles & Alignment', icon: Briefcase },
    { to: '/candidate/profile', label: 'Profile & Skills', icon: UserCheck },
  ],
  RECRUITER: [
    { to: '/recruiter', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/recruiter/assessments', label: 'Assessments & Assignments', icon: ClipboardCheck },
    { to: '/recruiter/jobs', label: 'Role Postings', icon: Briefcase },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
    { to: '/admin/users', label: 'Users & Organizations', icon: Users },
    { to: '/admin/skills', label: 'Competencies & Skills', icon: Tags },
    { to: '/admin/certificates', label: 'Certificates', icon: Award },
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  CANDIDATE: 'Candidate Portal',
  RECRUITER: 'Organization Portal',
  ADMIN: 'Admin Portal',
};

const PAGE_TITLES: Array<{ match: (path: string) => boolean; title: string }> = [
  { match: (p) => p === '/candidate', title: 'Dashboard' },
  { match: (p) => p.startsWith('/candidate/competencies'), title: 'Competencies & AI Match' },
  { match: (p) => p.includes('/take'), title: 'Assessment' },
  { match: (p) => p.startsWith('/candidate/attempts'), title: 'Assessment Result' },
  { match: (p) => p.startsWith('/candidate/assessments'), title: 'Assessments' },
  { match: (p) => p.startsWith('/candidate/certificates'), title: 'Certificates' },
  { match: (p) => p.startsWith('/candidate/jobs'), title: 'Roles & Alignment' },
  { match: (p) => p.startsWith('/candidate/profile'), title: 'Profile & Skills' },
  { match: (p) => p === '/recruiter', title: 'Dashboard' },
  { match: (p) => p.startsWith('/recruiter/assessments'), title: 'Assessments & Assignments' },
  { match: (p) => p.startsWith('/recruiter/jobs'), title: 'Role Postings' },
  { match: (p) => p === '/admin', title: 'Overview' },
  { match: (p) => p.startsWith('/admin/users'), title: 'Users & Organizations' },
  { match: (p) => p.startsWith('/admin/skills'), title: 'Competencies & Skills' },
  { match: (p) => p.startsWith('/admin/certificates'), title: 'Certificates' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const pageTitle = useMemo(() => {
    const found = PAGE_TITLES.find((entry) => entry.match(location.pathname));
    return found ? found.title : user ? ROLE_LABELS[user.role] : 'Dashboard';
  }, [location.pathname, user]);

  if (!user) return null;

  const items = NAV_BY_ROLE[user.role] || [];
  const sidebarThemeClass = user.role === 'RECRUITER' ? 'sa-sidebar-sage' : 'sa-sidebar-espresso';
  const avatarBg = user.role === 'RECRUITER' ? '#B5673E' : '#B5673E';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarBody = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div className="d-flex flex-column h-100 p-3">
        <div
          className={`d-flex align-items-center ${isCollapsed ? 'justify-content-center' : 'justify-content-between'} px-1 py-2 mb-3`}
        >
          <Link to="/" className="text-decoration-none" onClick={() => setMobileMenuOpen(false)}>
            {isCollapsed ? (
              <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-label="SkillAssess AI">
                <path d="M18 3L30.5 10.2V16.8L18 9.6L5.5 16.8V10.2L18 3Z" fill="#385A53" />
                <path d="M5.5 14.5L18 21.7L24.5 18L30.5 21.4L18 28.6L5.5 21.4V14.5Z" fill="#B5673E" />
                <path d="M5.5 21.8L18 29L30.5 21.8V26.2L18 33.4L5.5 26.2V21.8Z" fill="#D68C61" />
              </svg>
            ) : (
              <BrandLogo variant="light" size="md" subtitle={ROLE_LABELS[user.role]} />
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              className="btn btn-sm p-1 border-0 bg-transparent"
              style={{ color: '#F5F1EA' }}
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="d-flex flex-column gap-1 flex-grow-1" aria-label="Portal navigation">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `sa-nav-link ${isActive ? 'active' : ''} ${isCollapsed ? 'justify-content-center px-2' : ''}`
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                {!isCollapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}

          <div
            style={{
              height: 1,
              backgroundColor: 'rgba(245, 241, 234, 0.12)',
              margin: '0.85rem 0.25rem',
            }}
          />

          <Link
            to="/verify"
            onClick={() => setMobileMenuOpen(false)}
            title={isCollapsed ? 'Verify Certificate' : undefined}
            className={`sa-nav-link ${isCollapsed ? 'justify-content-center px-2' : ''}`}
          >
            <ShieldCheck size={18} strokeWidth={1.8} />
            {!isCollapsed && <span>Verify Certificate</span>}
          </Link>
        </nav>

        <div
          className="mt-auto pt-3"
          style={{ borderTop: '1px solid rgba(245, 241, 234, 0.12)' }}
        >
          <div
            className={`d-flex align-items-center gap-2 px-1 mb-3 ${isCollapsed ? 'justify-content-center' : ''}`}
          >
            <div
              className="rounded-circle d-flex align-items-center justify-content-center fw-semibold text-white flex-shrink-0"
              style={{ width: 34, height: 34, backgroundColor: avatarBg, fontSize: '0.85rem' }}
            >
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="fw-semibold text-truncate" style={{ color: '#F5F1EA', fontSize: '0.84rem' }}>
                  {user.fullName}
                </div>
                <div className="text-truncate" style={{ color: '#B8AFA4', fontSize: '0.73rem' }}>
                  {user.email}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="sa-sidebar-signout"
            title={isCollapsed ? 'Sign Out' : undefined}
          >
            <LogOut size={15} />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside
        className={`sa-sidebar ${sidebarThemeClass} ${collapsed ? 'collapsed' : ''} d-none d-lg-flex no-print`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Top Bar */}
      <div
        className={`d-lg-none px-3 py-2 d-flex align-items-center justify-content-between no-print ${sidebarThemeClass}`}
        style={{ minHeight: 54 }}
      >
        <Link to="/" className="text-decoration-none">
          <BrandLogo variant="light" size="sm" />
        </Link>
        <button
          type="button"
          className="btn btn-sm p-2 border-0 bg-transparent"
          style={{ color: '#F5F1EA' }}
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="d-lg-none no-print">
          <div className="sa-drawer-backdrop" onClick={() => setMobileMenuOpen(false)} />
          <aside className={`sa-drawer ${sidebarThemeClass}`}>
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column min-vh-100" style={{ minWidth: 0 }}>
        <header className="sa-topbar d-none d-lg-flex align-items-center justify-content-between no-print">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-sm p-1 border-0 bg-transparent text-taupe"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <h1 className="mb-0 fw-semibold text-ink" style={{ fontSize: '1.12rem' }}>
              {pageTitle}
            </h1>
          </div>
          <div className="d-flex align-items-center gap-3">
            <Link to="/verify" className="btn btn-sm btn-outline-stone">
              <ShieldCheck size={15} />
              Verify Certificate
            </Link>
            <div
              className="rounded-circle d-flex align-items-center justify-content-center fw-semibold text-white flex-shrink-0"
              style={{ width: 32, height: 32, backgroundColor: avatarBg, fontSize: '0.82rem' }}
              title={`${user.fullName} (${ROLE_LABELS[user.role]})`}
            >
              {user.fullName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1" style={{ maxWidth: 1280, width: '100%', margin: '0 auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
