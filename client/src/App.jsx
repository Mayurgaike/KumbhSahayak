import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';

import VisitorLayout from './components/layout/VisitorLayout';
import AdminLayout from './components/layout/AdminLayout';
import SidebarLayout from './components/layout/SidebarLayout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Unauthorized from './pages/auth/Unauthorized';

import VisitorDashboard from './pages/visitor/Dashboard';
import AddFamilyMember from './pages/visitor/AddFamilyMember';
import RaiseCase from './pages/visitor/RaiseCase';

import VolunteerDashboard from './pages/volunteer/Dashboard';
import ScanQR from './pages/volunteer/ScanQR';
import VerifyPassphrase from './pages/volunteer/VerifyPassphrase';
import IssueBandScan from './pages/volunteer/IssueBandScan';
import IssueBandConfirm from './pages/volunteer/IssueBandConfirm';
import VolunteerTasks from './pages/volunteer/VolunteerTasks';
import ReportFoundPerson from './pages/volunteer/ReportFoundPerson';

import AdminDashboard from './pages/admin/Dashboard';
import ProvisionVolunteer from './pages/admin/ProvisionVolunteer';
import AdminVolunteers from './pages/admin/AdminVolunteers';
import VolunteerDetail from './pages/admin/VolunteerDetail';

import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import AdminDetail from './pages/superadmin/AdminDetail';
import ProvisionAdmin from './pages/superadmin/ProvisionAdmin';
import AuditLogs from './pages/superadmin/AuditLogs';
import SystemConfigPage from './pages/superadmin/SystemConfigPage';

import LiveStatus from './pages/public/LiveStatus';
import CasesDashboard from './pages/cases/CasesDashboard';
import RaiseSOS from './pages/sos/RaiseSOS';
import SOSDashboard from './pages/sos/SOSDashboard';
import Navigation from './pages/shared/Navigation';
import LiveChat from './pages/shared/LiveChat';
import TaskManagement from './pages/shared/TaskManagement';
import EmergencyBroadcast from './pages/shared/EmergencyBroadcast';
import Profile from './pages/shared/Profile';
import PilgrimGuide from './pages/visitor/PilgrimGuide';
import ManageVisitorGuide from './pages/shared/ManageVisitorGuide';

import SocketManager from './components/layout/SocketManager';
import { GlobalModalHost } from './components/ui/Modal';
import AutoTranslator from './components/common/AutoTranslator';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <SocketManager>{children}</SocketManager>;
}

function PublicStatusWrapper() {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) {
    return (
      <SocketManager>
        <SidebarLayout />
      </SocketManager>
    );
  }
  return <LiveStatus standalone />;
}

function App() {
  return (
    <BrowserRouter>
      <AutoTranslator />
      <GlobalModalHost />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<Login isAdmin />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Live Status: renders inside SidebarLayout when logged in, standalone when public */}
        <Route element={<PublicStatusWrapper />}>
          <Route path="/public/status" element={<LiveStatus />} />
        </Route>

        {/* Shared Authenticated Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['visitor', 'volunteer', 'admin', 'superadmin']}>
              <SidebarLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/navigation" element={<Navigation />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Visitor Dedicated Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['visitor', 'admin', 'superadmin']}>
              <VisitorLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/visitor" element={<VisitorDashboard />} />
          <Route path="/visitor/add-member" element={<AddFamilyMember />} />
          <Route path="/visitor/raise-case/:memberId" element={<RaiseCase />} />
          <Route path="/visitor/sos" element={<RaiseSOS />} />
          <Route path="/visitor/guide" element={<PilgrimGuide initialTab="hotel" />} />
          <Route path="/visitor/guide/temples" element={<PilgrimGuide initialTab="temple" />} />
          <Route path="/visitor/guide/dates" element={<PilgrimGuide initialTab="event" />} />
          <Route path="/visitor/guide/transport" element={<PilgrimGuide initialTab="transport" />} />
          <Route path="/visitor/guide/facilities" element={<PilgrimGuide initialTab="facility" />} />
        </Route>

        {/* Volunteer Dedicated Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['volunteer', 'admin', 'superadmin']}>
              <SidebarLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/volunteer" element={<VolunteerDashboard />} />
          <Route path="/volunteer/found-person" element={<ReportFoundPerson />} />
          <Route path="/volunteer/issue-band/scan" element={<IssueBandScan />} />
          <Route path="/volunteer/issue-band/confirm/:qrCode" element={<IssueBandConfirm />} />
          <Route path="/volunteer/scan" element={<ScanQR />} />
          <Route path="/volunteer/verify/:qrCode" element={<VerifyPassphrase />} />
          <Route path="/volunteer/cases" element={<CasesDashboard />} />
          <Route path="/volunteer/sos" element={<SOSDashboard />} />
          <Route path="/volunteer/sos/raise" element={<RaiseSOS />} />
          <Route path="/volunteer/tasks" element={<VolunteerTasks />} />
          <Route path="/volunteer/broadcast" element={<EmergencyBroadcast />} />
          <Route path="/volunteer/chat" element={<LiveChat />} />
        </Route>

        {/* Zone Admin Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/volunteers" element={<AdminVolunteers />} />
          <Route path="/admin/volunteers/:volunteerId" element={<VolunteerDetail />} />
          <Route path="/admin/tasks" element={<TaskManagement />} />
          <Route path="/admin/broadcast" element={<EmergencyBroadcast />} />
          <Route path="/admin/cases" element={<CasesDashboard />} />
          <Route path="/admin/sos" element={<SOSDashboard />} />
          <Route path="/admin/provision-volunteer" element={<ProvisionVolunteer />} />
          <Route path="/admin/visitor-guide" element={<ManageVisitorGuide />} />
          <Route path="/admin/chat" element={<LiveChat />} />
        </Route>

        {/* Super Admin Exclusive Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['superadmin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/superadmin" element={<SuperAdminDashboard initialView="overview" />} />
          <Route path="/superadmin/admins" element={<SuperAdminDashboard initialView="admins" />} />
          <Route path="/superadmin/admins/:adminId" element={<AdminDetail />} />
          <Route path="/superadmin/provision-admin" element={<ProvisionAdmin />} />
          <Route path="/superadmin/volunteers" element={<AdminVolunteers />} />
          <Route path="/superadmin/tasks" element={<TaskManagement />} />
          <Route path="/superadmin/broadcast" element={<EmergencyBroadcast />} />
          <Route path="/superadmin/visitor-guide" element={<ManageVisitorGuide />} />
          <Route path="/superadmin/audit-logs" element={<AuditLogs />} />
          <Route path="/superadmin/config" element={<SystemConfigPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
