import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, Users, CheckSquare, PlusCircle, ArrowUpRight, 
  Clock, MapPin, DollarSign, AlertTriangle, ChevronRight, Sparkles 
} from 'lucide-react';
import { eventsApi, tasksApi, staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function CoordinatorDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eventsRes, tasksRes, staffRes] = await Promise.all([
          eventsApi.list({ coordinator_id: user?.id }),
          tasksApi.list(),
          staffApi.list()
        ]);
        setEvents(eventsRes.data || []);
        setTasks(tasksRes.data || []);
        setStaffList(staffRes.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const totalRegistrations = events.reduce((sum, e) => sum + (e.registered_count || 0), 0);
  const totalBudget = events.reduce((sum, e) => sum + (e.estimated_budget || 0), 0);
  const totalSpent = events.reduce((sum, e) => sum + (e.actual_expenses || 0), 0);
  const pendingTasks = tasks.filter((t) => t.status !== 'completed');

  // Identify overburdened staff
  const overburdenedStaff = staffList.filter((s) => s.workload_status === 'Overburdened' || s.workload_status === 'Heavy');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900/50">
            Event Coordinator Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Coordinate activities, track volunteer workloads & manage real-time registrations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/events?action=create"
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-1.5"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create New Event</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">My Coordinated Events</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{events.length}</span>
            <span className="text-xs font-medium text-brand-600">Active portfolio</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Participants</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">{totalRegistrations}</span>
            <span className="text-xs font-medium text-slate-400">Registered</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Tasks</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{pendingTasks.length}</span>
            <span className="text-xs font-medium text-slate-400">Across staff</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Budget Spent</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-violet-600 dark:text-violet-400">${totalSpent.toLocaleString()}</span>
            <span className="text-xs font-medium text-slate-400">of ${totalBudget.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Staff Workload Warnings (If any overburdened) */}
      {overburdenedStaff.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h3 className="font-bold text-xs text-amber-900 dark:text-amber-200 uppercase tracking-wider">
              Staff Workload Alert
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            The following staff members have high responsibility allocations. Consider redistributing responsibilities:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {overburdenedStaff.map((st) => (
              <div key={st.id} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-amber-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">{st.name}</h4>
                  <p className="text-[11px] text-slate-400">{st.department}</p>
                </div>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 px-2 py-0.5 rounded">
                  Score: {st.workload_score}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Coordinated Events Roster */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white">Active Events Roster</h2>
            <p className="text-xs text-slate-400 mt-0.5">Events assigned to your coordination desk</p>
          </div>
          <Link to="/events" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
            View All
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-slate-200 p-5 bg-slate-50/50 hover:bg-white hover:border-brand-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">
                    {ev.category}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">{ev.status}</span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{ev.name}</h3>
                <div className="mt-3 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>{ev.start_date} ({ev.start_time})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <span>{ev.registered_count} / {ev.max_capacity} Registrations</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between">
                <Link
                  to={`/events/${ev.id}`}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <span>Manage Details</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={`/attendance?event=${ev.id}`}
                  className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-brand-600 hover:text-white dark:bg-slate-700 dark:text-slate-200 transition-colors"
                >
                  QR Desk
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

