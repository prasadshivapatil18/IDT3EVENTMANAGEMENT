import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, CheckSquare, Clock, MapPin, QrCode, 
  Sparkles, CheckCircle2, AlertCircle, ChevronRight 
} from 'lucide-react';
import { staffApi, tasksApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StaffDashboard() {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toastSuccess, toastError } = useToast();

  const fetchStaffData = async () => {
    try {
      const [tableRes, tasksRes] = await Promise.all([
        staffApi.getMyTimetable(),
        tasksApi.list({ assigned_to: user?.id })
      ]);
      setTimetable(tableRes.data);
      setTasks(tasksRes.data || []);
    } catch (err) {
      console.error(err);
      toastError('Failed to load personalized timetable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [user]);

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await tasksApi.updateStatus(taskId, newStatus);
      toastSuccess('Task progress updated');
      fetchStaffData();
    } catch (err) {
      toastError('Could not update task');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const assignedEvents = timetable?.assigned_events || [];
  const workload = timetable?.workload || {};

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900/50">
            Staff & Volunteer Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Department: {user?.department} • ID: {user?.student_or_staff_id}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/attendance"
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-emerald-500/30 hover:bg-emerald-500 transition-all flex items-center gap-2"
          >
            <QrCode className="h-4 w-4" />
            <span>Launch QR Scanner</span>
          </Link>
          <Link
            to="/staff/timetable"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Clock className="h-4 w-4" />
            <span>My Timetable</span>
          </Link>
        </div>
      </div>

      {/* Workload Status Card Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Assigned Responsibilities</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{assignedEvents.length}</span>
            <span className="text-xs font-medium text-emerald-600">Events</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Scheduled on campus</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">My Task Queue</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {tasks.filter((t) => t.status !== 'completed').length}
            </span>
            <span className="text-xs font-medium text-slate-400">Pending tasks</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            {tasks.filter((t) => t.status === 'completed').length} completed
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Workload Index</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{workload.workload_score || 0}%</span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">
              {workload.workload_status || 'Normal'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Balanced responsibility load</p>
        </div>
      </div>

      {/* Grid: Assigned Events & Assigned Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned Events Roster */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Assigned Events & Roles</h2>
            <Link to="/staff/timetable" className="text-xs font-semibold text-brand-600">
              Full Schedule
            </Link>
          </div>

          <div className="space-y-3">
            {assignedEvents.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No current event assignments.</p>
            ) : (
              assignedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{ev.title}</span>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded">
                      {ev.role_in_event}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {ev.start ? ev.start.replace('T', ' ') : ''}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {ev.venue}
                    </span>
                  </div>
                  {ev.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                      <span className="font-semibold text-slate-500">Instructions:</span> {ev.notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Assigned Tasks */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">My Action Tasks</h2>
            <Link to="/tasks" className="text-xs font-semibold text-brand-600">
              Kanban Board
            </Link>
          </div>

          <div className="space-y-3">
            {tasks.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No assigned tasks at the moment.</p>
            ) : (
              tasks.slice(0, 5).map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                        t.priority === 'urgent' ? 'bg-rose-100 text-rose-700' :
                        t.priority === 'high' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {t.priority}
                      </span>
                      <h4 className="font-semibold text-xs text-slate-900 dark:text-white truncate">{t.title}</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Event: {t.event_name} • Deadline: {t.deadline}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {t.status !== 'completed' ? (
                      <button
                        onClick={() => handleUpdateTaskStatus(t.id, 'completed')}
                        className="rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 px-2.5 py-1 text-xs font-medium transition-colors"
                        title="Mark Completed"
                      >
                        Complete
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

