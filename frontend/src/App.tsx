import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';
import { AdminCertificatesPage } from './pages/admin/AdminCertificatesPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminSkillsPage } from './pages/admin/AdminSkillsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AssessmentsCatalogPage } from './pages/candidate/AssessmentsCatalogPage';
import { AttemptResultPage } from './pages/candidate/AttemptResultPage';
import { CandidateDashboard } from './pages/candidate/CandidateDashboard';
import { CandidateProfilePage } from './pages/candidate/CandidateProfilePage';
import { CompetencyProfilePage } from './pages/candidate/CompetencyProfilePage';
import { JobsBoardPage } from './pages/candidate/JobsBoardPage';
import { MyCertificatesPage } from './pages/candidate/MyCertificatesPage';
import { TakeAssessmentPage } from './pages/candidate/TakeAssessmentPage';
import { ManageAssessmentsPage } from './pages/recruiter/ManageAssessmentsPage';
import { ManageJobsPage } from './pages/recruiter/ManageJobsPage';
import { RecruiterDashboard } from './pages/recruiter/RecruiterDashboard';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />

          {/* Candidate Portal */}
          <Route
            path="/candidate"
            element={
              <ProtectedRoute allowedRoles={['CANDIDATE']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<CandidateDashboard />} />
            <Route path="competencies" element={<CompetencyProfilePage />} />
            <Route path="assessments" element={<AssessmentsCatalogPage />} />
            <Route path="assessments/:assessmentId/take" element={<TakeAssessmentPage />} />
            <Route path="attempts/:attemptId" element={<AttemptResultPage />} />
            <Route path="jobs" element={<JobsBoardPage />} />
            <Route path="certificates" element={<MyCertificatesPage />} />
            <Route path="profile" element={<CandidateProfilePage />} />
          </Route>

          {/* Organization / Recruiter Portal */}
          <Route
            path="/recruiter"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RecruiterDashboard />} />
            <Route path="jobs" element={<ManageJobsPage />} />
            <Route path="assessments" element={<ManageAssessmentsPage />} />
          </Route>

          {/* Administrator Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="skills" element={<AdminSkillsPage />} />
            <Route path="certificates" element={<AdminCertificatesPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
