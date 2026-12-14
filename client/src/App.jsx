import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';
import useLangStore, { applyLangToDocument } from './store/useLangStore';

import AdminLayout from './components/layout/AdminLayout';
import VisitorLayout from './components/layout/VisitorLayout';
import PublicLayout from './components/layout/PublicLayout';
import SocketManager from './components/layout/SocketManager';
import SplashLoader from './components/landing/SplashLoader';
import { shouldPlaySplashOnBoot } from './hooks/useSplashDone';
import { KalashIcon } from './components/landing/TempleMotifs';

// Eager Auth & Core Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Unauthorized from './pages/public/Unauthorized';
import LiveStatus from './pages/public/LiveStatus';
import VisitorDashboard from './pages/visitor/Dashboard';
import AddFamilyMember from './pages/visitor/AddFamilyMember';
import RaiseCase from './pages/visitor/RaiseCase';
import VolunteerDashboard from './pages/volunteer/Dashboard';
import VerifyPassphrase from './pages/volunteer/VerifyPassphrase';
import IssueBandConfirm from './pages/volunteer/IssueBandConfirm';
import VolunteerTasks from './pages/volunteer/VolunteerTasks';
import RaiseSOS from './pages/sos/RaiseSOS';
import ProvisionVolunteer from './pages/admin/ProvisionVolunteer';
import LiveChat from './pages/shared/LiveChat';

// Code-split Landing & Heavy Authenticated Pages
const Landing = lazy(() => import('./pages/public/Landing'));
const Navigation = lazy(() => import('./pages/shared/Navigation'));
const ScanQR = lazy(() => import('./pages/volunteer/ScanQR'));
const IssueBandScan = lazy(() => import('./pages/volunteer/IssueBandScan'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const SOSDashboard = lazy(() => import('./pages/sos/SOSDashboard'));
const CasesDashboard = lazy(() => import('./pages/cases/CasesDashboard'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="theme-temple min-h-screen flex flex-col items-center justify-center px-6 text-center bg-[#1A0A0D] text-[#FFF7EA]">
          <p className="font-temple-display text-2xl text-[#E9AE45]">KumbhSahayak</p>
          <p className="mt-2 text-sm text-[#F3E6CC]/80 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c]"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ThemedFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-[#5C0F1B]/15 border border-[#B8862E]/40 flex items-center justify-center animate-pulse">
        <KalashIcon className="w-7 h-7" strokeColor="#B8862E" />
      </div>
      <p className="text-sm font-medium text-text-muted tracking-wide">
        Loading KumbhSahayak...
      </p>
    </div>
  );
}

// Simple Route Guards
function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <SocketManager>{children}</SocketManager>;
}

function App() {
  const lang = useLangStore((state) => state.lang);

  useEffect(() => {
    applyLangToDocument(lang);
  }, [lang]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibility = () => {
      document.documentElement.classList.toggle('ks-tab-hidden', document.hidden);
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const [showSplash, setShowSplash] = useState(() => shouldPlaySplashOnBoot());

  return (
    <>
      {showSplash && <SplashLoader onComplete={() => setShowSplash(false)} />}

      <BrowserRouter>
        <AppErrorBoundary>
          <Suspense fallback={<ThemedFallback />}>
          <Routes>
            {/* Public Landing (Temple Theme) */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
            </Route>

            {/* Public Auth Routes (Pravesh Split Entry) */}
            <Route path="/login" element={<Login key="user-login" />} />
            <Route path="/register" element={<Register key="user-register" />} />
            <Route path="/admin/login" element={<Login key="admin-login" isAdmin={true} />} />

            {/* Public Live Status - No Auth Required */}
            <Route element={<VisitorLayout />}>
              <Route path="/public/status" element={<LiveStatus />} />
            </Route>

            {/* Unauthorized Route */}
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Visitor/Volunteer App */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['visitor', 'volunteer', 'admin', 'superadmin']}>
                  <VisitorLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/navigation" element={<Navigation />} />

              <Route path="/visitor" element={<VisitorDashboard />} />
              <Route path="/visitor/add-member" element={<AddFamilyMember />} />
              <Route path="/visitor/raise-case/:memberId" element={<RaiseCase />} />
              <Route path="/visitor/sos" element={<RaiseSOS />} />
              <Route path="/volunteer" element={<VolunteerDashboard />} />
              <Route path="/volunteer/issue-band/scan" element={<IssueBandScan />} />
              <Route path="/volunteer/issue-band/confirm/:qrCode" element={<IssueBandConfirm />} />
              <Route path="/volunteer/scan" element={<ScanQR />} />
              <Route path="/volunteer/verify/:qrCode" element={<VerifyPassphrase />} />
              <Route path="/volunteer/cases" element={<CasesDashboard />} />
              <Route path="/volunteer/sos" element={<SOSDashboard />} />
              <Route path="/volunteer/sos/raise" element={<RaiseSOS />} />
              <Route path="/volunteer/tasks" element={<VolunteerTasks />} />
              <Route path="/volunteer/chat" element={<LiveChat />} />
            </Route>

            {/* Admin Dashboard */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/cases" element={<CasesDashboard />} />
              <Route path="/admin/sos" element={<SOSDashboard />} />
              <Route path="/admin/provision-volunteer" element={<ProvisionVolunteer />} />
              <Route path="/admin/chat" element={<LiveChat />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </AppErrorBoundary>
      </BrowserRouter>
    </>
  );
}

export default App;
