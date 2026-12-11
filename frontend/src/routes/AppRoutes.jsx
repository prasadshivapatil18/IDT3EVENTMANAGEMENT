import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../components/layout/AppLayout';

// Public pages
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

// Dashboards
import AdminDashboard from '../pages/admin/AdminDashboard';
import CoordinatorDashboard from '../pages/coordinator/CoordinatorDashboard';
import StaffDashboard from '../pages/staff/StaffDashboard';
import StudentDashboard from '../pages/student/StudentDashboard';

// Module pages
import EventsListPage from '../pages/events/EventsListPage';
import EventDetailPage from '../pages/events/EventDetailPage';
import StaffManagementPage from '../pages/staff/StaffManagementPage';
import StaffTimetablePage from '../pages/staff/StaffTimetablePage';
import TaskKanbanPage from '../pages/tasks/TaskKanbanPage';
import CampusCalendarPage from '../pages/calendar/CampusCalendarPage';
import QRAttendancePage from '../pages/attendance/QRAttendancePage';
import StudentTicketsPage from '../pages/student/StudentTicketsPage';
import BudgetManagementPage from '../pages/budget/BudgetManagementPage';
import ReportsPage from '../pages/reports/ReportsPage';
import SettingsPage from '../pages/settings/SettingsPage';
import ProfilePage from '../pages/profile/ProfilePage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Authenticated Dashboard Shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Role Dashboards */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coordinator/dashboard"
          element={
            <ProtectedRoute allowedRoles={['coordinator', 'super_admin']}>
              <CoordinatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRoles={['staff', 'coordinator', 'super_admin']}>
              <StaffDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student', 'staff', 'coordinator', 'super_admin']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        {/* Event Management */}
        <Route path="/events" element={<EventsListPage />} />
        <Route path="/events/:eventId" element={<EventDetailPage />} />

        {/* Staff Management */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['coordinator', 'super_admin']}>
              <StaffManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/timetable"
          element={
            <ProtectedRoute allowedRoles={['staff', 'coordinator', 'super_admin']}>
              <StaffTimetablePage />
            </ProtectedRoute>
          }
        />

        {/* Task Management */}
        <Route
          path="/tasks"
          element={
            <ProtectedRoute allowedRoles={['staff', 'coordinator', 'super_admin']}>
              <TaskKanbanPage />
            </ProtectedRoute>
          }
        />

        {/* Calendar */}
        <Route path="/calendar" element={<CampusCalendarPage />} />

        {/* Attendance */}
        <Route
          path="/attendance"
          element={
            <ProtectedRoute allowedRoles={['staff', 'coordinator', 'super_admin']}>
              <QRAttendancePage />
            </ProtectedRoute>
          }
        />

        {/* Student Tickets */}
        <Route path="/student/tickets" element={<StudentTicketsPage />} />

        {/* Budget */}
        <Route
          path="/budget"
          element={
            <ProtectedRoute allowedRoles={['coordinator', 'super_admin']}>
              <BudgetManagementPage />
            </ProtectedRoute>
          }
        />

        {/* Reports */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['coordinator', 'super_admin']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="/settings/users"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Profile */}
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

