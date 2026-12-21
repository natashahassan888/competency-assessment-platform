import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Layers,
  ShieldCheck,
  Target,
  UserRound,
} from 'lucide-react';
import { getDashboardPath, useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

function LaptopPreview() {
  return (
    <div className="mx-auto" style={{ maxWidth: 460 }}>
      {/* Screen */}
      <div
        style={{
          backgroundColor: '#2A2521',
          borderRadius: '14px 14px 0 0',
          padding: '10px 10px 0 10px',
          boxShadow: '0 18px 40px rgba(36, 32, 28, 0.14)',
        }}
      >
        <div className="d-flex align-items-center justify-content-center mb-1">
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              backgroundColor: '#4A423B',
            }}
          />
        </div>
        <div
          className="d-flex overflow-hidden"
          style={{
            backgroundColor: '#F7F3EC',
            borderRadius: '6px 6px 0 0',
            minHeight: 220,
          }}
        >
          {/* Mini Sidebar */}
          <div
            className="p-2 d-flex flex-column gap-2"
            style={{ width: 66, backgroundColor: '#2A2521', flexShrink: 0 }}
          >
            <div style={{ height: 10, width: 34, borderRadius: 3, backgroundColor: '#B5673E' }} />
            <div style={{ height: 16, borderRadius: 4, backgroundColor: '#B5673E', opacity: 0.9 }} />
            <div style={{ height: 8, width: 42, borderRadius: 3, backgroundColor: '#4B433C' }} />
            <div style={{ height: 8, width: 38, borderRadius: 3, backgroundColor: '#4B433C' }} />
            <div style={{ height: 8, width: 44, borderRadius: 3, backgroundColor: '#4B433C' }} />
            <div className="mt-auto" style={{ height: 10, borderRadius: 3, backgroundColor: '#3D3630' }} />
          </div>

          {/* Mini Content */}
          <div className="flex-grow-1 p-3 d-flex flex-column gap-2">
            {/* Top row */}
            <div className="d-flex justify-content-between align-items-center mb-1">
              <div style={{ height: 10, width: 92, borderRadius: 3, backgroundColor: '#24201C' }} />
              <div className="d-flex gap-1">
                <div style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#EFEAE0' }} />
                <div style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#B5673E' }} />
              </div>
            </div>

            {/* Stat cards */}
            <div className="row g-2">
              <div className="col-4">
                <div className="bg-white rounded p-2" style={{ border: '1px solid #E4DCD0' }}>
                  <div style={{ height: 6, width: '65%', borderRadius: 2, backgroundColor: '#D4CAB9' }} />
                  <div className="mt-1" style={{ height: 12, width: '40%', borderRadius: 2, backgroundColor: '#24201C' }} />
                </div>
              </div>
              <div className="col-4">
                <div className="bg-white rounded p-2" style={{ border: '1px solid #E4DCD0' }}>
                  <div style={{ height: 6, width: '70%', borderRadius: 2, backgroundColor: '#D4CAB9' }} />
                  <div className="mt-1" style={{ height: 12, width: '45%', borderRadius: 2, backgroundColor: '#385A53' }} />
                </div>
              </div>
              <div className="col-4">
                <div className="bg-white rounded p-2" style={{ border: '1px solid #E4DCD0' }}>
                  <div style={{ height: 6, width: '60%', borderRadius: 2, backgroundColor: '#D4CAB9' }} />
                  <div className="mt-1" style={{ height: 12, width: '42%', borderRadius: 2, backgroundColor: '#B5673E' }} />
                </div>
              </div>
            </div>

            {/* Lower panels */}
            <div className="row g-2 flex-grow-1">
              <div className="col-7">
                <div className="bg-white rounded p-2 h-100 d-flex flex-column justify-content-between" style={{ border: '1px solid #E4DCD0' }}>
                  <div>
                    <div style={{ height: 7, width: '60%', borderRadius: 2, backgroundColor: '#B5673E', opacity: 0.7 }} />
                    <div className="mt-2" style={{ height: 6, width: '90%', borderRadius: 2, backgroundColor: '#EFEAE0' }} />
                    <div className="mt-1" style={{ height: 6, width: '75%', borderRadius: 2, backgroundColor: '#EFEAE0' }} />
                  </div>
                  <div className="d-flex justify-content-end mt-2">
                    <div style={{ height: 14, width: 62, borderRadius: 4, backgroundColor: '#B5673E' }} />
                  </div>
                </div>
              </div>
              <div className="col-5">
                <div className="bg-white rounded p-2 h-100 d-flex align-items-end justify-content-between gap-1" style={{ border: '1px solid #E4DCD0' }}>
                  {[38, 62, 48, 80, 68].map((h, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${h}%`,
                        borderRadius: '3px 3px 0 0',
                        backgroundColor: i === 3 ? '#385A53' : '#D9A789',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Base */}
      <div
        style={{
          height: 11,
          background: 'linear-gradient(180deg, #B8AEA2 0%, #8A8076 100%)',
          borderRadius: '0 0 12px 12px',
          margin: '0 -14px',
        }}
      >
        <div
          className="mx-auto"
          style={{
            width: 68,
            height: 4,
            borderRadius: '0 0 4px 4px',
            backgroundColor: '#766D64',
          }}
        />
      </div>
    </div>
  );
}

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div id="home" className="min-vh-100 d-flex flex-column sa-warm-canvas">
      {/* Top Navigation */}
      <header className="sa-public-nav">
        <div className="container py-3 d-flex align-items-center justify-content-between gap-3">
          <Link to="/" className="text-decoration-none flex-shrink-0">
            <BrandLogo size="md" />
          </Link>

          <nav className="d-none d-md-flex align-items-center gap-4">
            <a href="#home" className="sa-public-nav-link active">Home</a>
            <a href="#features" className="sa-public-nav-link">Features</a>
            <a href="#portals" className="sa-public-nav-link">Portals</a>
            <Link to="/verify" className="sa-public-nav-link">Verify Certificate</Link>
          </nav>

          <div className="d-flex align-items-center gap-2">
            {user ? (
              <Link to={getDashboardPath(user.role)} className="btn btn-terracotta btn-sm">
                Open Portal
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-stone btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-terracotta btn-sm">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-5">
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6 sa-reveal">
              <h1
                className="fw-bold mb-3"
                style={{
                  fontSize: 'clamp(2.1rem, 4vw, 3.1rem)',
                  lineHeight: 1.12,
                  letterSpacing: '-0.03em',
                }}
              >
                Assess Skills. Verify Competence. Build{' '}
                <span style={{ color: '#385A53' }}>Better Teams.</span>
              </h1>
              <p
                className="text-taupe mb-4"
                style={{ fontSize: '1.02rem', lineHeight: 1.6, maxWidth: 480 }}
              >
                A platform for competency-based assessments, skill matching and verifiable professional credentials.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link
                  to={user ? getDashboardPath(user.role) : '/register'}
                  className="btn btn-terracotta btn-lg px-4"
                >
                  {user ? 'Open Portal' : 'Create Account'}
                  <ArrowRight size={16} />
                </Link>
                {!user && (
                  <Link to="/login" className="btn btn-outline-stone btn-lg px-4">
                    Sign In
                  </Link>
                )}
              </div>
            </div>

            <div className="col-lg-6 sa-reveal">
              <LaptopPreview />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Stage Workflow */}
      <section id="features" className="py-4 py-lg-5">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-4">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="sa-icon-tile"
                  style={{ backgroundColor: '#F5E8E0', color: '#B5673E', width: 44, height: 44 }}
                >
                  <Target size={20} strokeWidth={1.8} />
                </div>
                <div>
                  <h6 className="fw-semibold text-ink mb-1">1. Competency Mapping</h6>
                  <p className="small text-taupe mb-0">
                    Define and map role-based competencies against documented skills and evidence.
                  </p>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="sa-icon-tile"
                  style={{ backgroundColor: '#F5E8E0', color: '#B5673E', width: 44, height: 44 }}
                >
                  <Layers size={20} strokeWidth={1.8} />
                </div>
                <div>
                  <h6 className="fw-semibold text-ink mb-1">2. Targeted Assessments</h6>
                  <p className="small text-taupe mb-0">
                    Assign structured assessments to evaluate skills with objective server-side grading.
                  </p>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="sa-icon-tile"
                  style={{ backgroundColor: '#F5E8E0', color: '#B5673E', width: 44, height: 44 }}
                >
                  <ClipboardCheck size={20} strokeWidth={1.8} />
                </div>
                <div>
                  <h6 className="fw-semibold text-ink mb-1">3. Assessment Results &amp; Certification</h6>
                  <p className="small text-taupe mb-0">
                    Issue and verify professional credentials with unique public verification IDs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Portals */}
      <section id="portals" className="py-4 py-lg-5 flex-grow-1">
        <div className="container">
          <h2 className="fw-bold text-ink mb-3" style={{ fontSize: '1.35rem' }}>
            Role-Based Portals
          </h2>
          <div className="row g-3 g-lg-4">
            <div className="col-md-4">
              <div className="sa-card sa-card-interactive p-4 h-100">
                <div
                  className="sa-icon-tile mb-3"
                  style={{ backgroundColor: '#F5E8E0', color: '#B5673E', width: 38, height: 38 }}
                >
                  <UserRound size={18} strokeWidth={1.8} />
                </div>
                <h6 className="fw-semibold text-ink mb-2">Candidates</h6>
                <p className="small text-taupe mb-0">
                  Take assessments, track your progress, inspect competency alignment, and earn verifiable certificates.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="sa-card sa-card-interactive p-4 h-100">
                <div
                  className="sa-icon-tile mb-3"
                  style={{ backgroundColor: '#E9F0EE', color: '#385A53', width: 38, height: 38 }}
                >
                  <Building2 size={18} strokeWidth={1.8} />
                </div>
                <h6 className="fw-semibold text-ink mb-2">Organizations &amp; Recruiters</h6>
                <p className="small text-taupe mb-0">
                  Create assessments, assign tests to candidates, and hire based on verified competencies.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="sa-card sa-card-interactive p-4 h-100">
                <div
                  className="sa-icon-tile mb-3"
                  style={{ backgroundColor: '#FAF2E1', color: '#A6721A', width: 38, height: 38 }}
                >
                  <ShieldCheck size={18} strokeWidth={1.8} />
                </div>
                <h6 className="fw-semibold text-ink mb-2">Administrators</h6>
                <p className="small text-taupe mb-0">
                  Manage users, verify organizations, curate competencies, and oversee platform activity.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-3 border-top" style={{ borderColor: '#E4DCD0' }}>
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2 small text-taupe">
          <span>SkillAssess AI</span>
          <Link to="/verify" className="text-taupe text-decoration-none">
            Verify Certificate
          </Link>
        </div>
      </footer>
    </div>
  );
}
