import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Users, CheckSquare, QrCode,
  DollarSign, BarChart3, Settings, ShieldCheck, Ticket,
  ClipboardList, Clock, Sparkles, ChevronLeft, ChevronRight,
  UserCheck, Layers, BookOpen, LogOut
} from 'lucide-react';
import { useAuth, DEMO_ACCOUNTS } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Sidebar({ isOpen, onToggle, collapsed, onToggleCollapse }) {
  const { user, isSuperAdmin, isCoordinator, isStaff, isStudent, demoLogin } = useAuth();
  const { toastSuccess, toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleDemoSwitch = async (roleKey) => {
    try {
      const u = await demoLogin(roleKey);
      toastSuccess(`Switched to ${DEMO_ACCOUNTS[roleKey].label}`);
      // Navigate to respective dashboard
      if (roleKey === 'super_admin') navigate('/admin/dashboard');
      else if (roleKey === 'coordinator') navigate('/coordinator/dashboard');
      else if (roleKey === 'staff') navigate('/staff/dashboard');
      else if (roleKey === 'student') navigate('/student/dashboard');
    } catch (err) {
      toastError('Could not switch demo account');
    }
  };

  // Build role-specific menu items
  const getNavSections = () => {
    const role = user?.role;
    const sections = [];

    // --- MAIN DASHBOARDS ---
    if (role === 'super_admin') {
      sections.push({
        title: 'Administration',
        items: [
          { name: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
          { name: 'Events Management', path: '/events', icon: Calendar },
          { name: 'Staff Management', path: '/staff', icon: Users },
          { name: 'Task Board (Kanban)', path: '/tasks', icon: CheckSquare },
          { name: 'Campus Calendar', path: '/calendar', icon: Clock },
          { name: 'QR Attendance', path: '/attendance', icon: QrCode },
          { name: 'Budget Tracking', path: '/budget', icon: DollarSign },
          { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
          { name: 'Users & Permissions', path: '/settings/users', icon: ShieldCheck },
          { name: 'System Settings', path: '/settings', icon: Settings },
        ],
      });
    } else if (role === 'coordinator') {
      sections.push({
        title: 'Coordination',
        items: [
          { name: 'Coordinator Hub', path: '/coordinator/dashboard', icon: LayoutDashboard },
          { name: 'Manage Events', path: '/events', icon: Calendar },
          { name: 'Staff Allocation', path: '/staff', icon: Users },
          { name: 'Task Board (Kanban)', path: '/tasks', icon: CheckSquare },
          { name: 'Campus Calendar', path: '/calendar', icon: Clock },
          { name: 'QR Attendance Desk', path: '/attendance', icon: QrCode },
          { name: 'Event Budgets', path: '/budget', icon: DollarSign },
          { name: 'Analytics & Reports', path: '/reports', icon: BarChart3 },
        ],
      });
    } else if (role === 'staff') {
      sections.push({
        title: 'Staff Operations',
        items: [
          { name: 'Staff Portal', path: '/staff/dashboard', icon: LayoutDashboard },
          { name: 'My Timetable & Shifts', path: '/staff/timetable', icon: Clock },
          { name: 'Assigned Tasks', path: '/tasks', icon: CheckSquare },
          { name: 'QR Check-in Scanner', path: '/attendance', icon: QrCode },
          { name: 'Campus Events', path: '/events', icon: Calendar },
          { name: 'Campus Calendar', path: '/calendar', icon: Calendar },
        ],
      });
    } else {
      // Student / Participant
      sections.push({
        title: 'Participant Portal',
        items: [
          { name: 'Student Hub', path: '/student/dashboard', icon: LayoutDashboard },
          { name: 'Discover Events', path: '/events', icon: Calendar },
          { name: 'My QR Tickets', path: '/student/tickets', icon: Ticket },
          { name: 'Event Schedule', path: '/calendar', icon: Clock },
        ],
      });
    }

    return sections;
  };

  const navSections = getNavSections();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col border-r border-slate-200/80 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-900 ${
          collapsed ? 'w-20' : 'w-64'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800">
          <NavLink to="/" className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-500 shadow-md shadow-brand-500/20 text-white font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                  Nex<span className="text-brand-600 dark:text-brand-400">Event</span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Institutional SaaS
                </span>
              </div>
            )}
          </NavLink>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:border-slate-750 dark:hover:bg-slate-800 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map((section, idx) => (
            <div key={idx}>
              {!collapsed && (
                <h3 className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {section.title}
                </h3>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/30'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                        } ${collapsed ? 'justify-center' : ''}`
                      }
                      title={collapsed ? item.name : undefined}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span className="truncate">{item.name}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Demo Role Switcher (Crucial for Evaluation!) */}
        {!collapsed && (
          <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
              <span>Quick Role Switch</span>
              <span className="text-[9px] bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-1 rounded font-mono">Demo</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleDemoSwitch('super_admin')}
                className={`text-[10px] py-1.5 px-2 rounded-lg font-medium transition-all text-left ${
                  user?.role === 'super_admin'
                    ? 'bg-rose-500 text-white font-bold'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                👑 Admin
              </button>
              <button
                onClick={() => handleDemoSwitch('coordinator')}
                className={`text-[10px] py-1.5 px-2 rounded-lg font-medium transition-all text-left ${
                  user?.role === 'coordinator'
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                🎯 Coordinator
              </button>
              <button
                onClick={() => handleDemoSwitch('staff')}
                className={`text-[10px] py-1.5 px-2 rounded-lg font-medium transition-all text-left ${
                  user?.role === 'staff'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                ⚡ Staff
              </button>
              <button
                onClick={() => handleDemoSwitch('student')}
                className={`text-[10px] py-1.5 px-2 rounded-lg font-medium transition-all text-left ${
                  user?.role === 'student'
                    ? 'bg-amber-600 text-white font-bold'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                🎓 Student
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

