import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Users, CheckCircle2, Clock, DollarSign,
  AlertCircle, BarChart3, Download, PlusCircle, Check, X,
  ArrowUpRight, ChevronRight, Sparkles, Filter
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from 'recharts';
import { analyticsApi, eventsApi, reportsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const { toastSuccess, toastError } = useToast();

  const fetchStats = async () => {
    try {
      const [analyticsRes, pendingRes] = await Promise.all([
        analyticsApi.getDashboardStats(),
        eventsApi.list({ status: 'pending_approval' })
      ]);
      setData(analyticsRes.data);
      setPendingApprovals(pendingRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
      toastError('Could not fetch real-time dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleApprove = async (eventId, eventName) => {
    try {
      await eventsApi.updateStatus(eventId, 'approved');
      toastSuccess(`Approved event "${eventName}"!`);
      fetchStats();
    } catch (err) {
      toastError('Failed to approve event');
    }
  };

  const handleReject = async (eventId, eventName) => {
    try {
      await eventsApi.updateStatus(eventId, 'cancelled', 'Rejected by Super Administrator');
      toastSuccess(`Rejected event "${eventName}"`);
      fetchStats();
    } catch (err) {
      toastError('Failed to reject event');
    }
  };

  const handleExportPdf = async () => {
    try {
      toastSuccess('Generating official PDF report via Python ReportLab...');
      const res = await reportsApi.downloadEventsPdf();
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'official_events_summary.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toastError('Failed to export PDF');
    }
  };

  const handleExportCsv = async () => {
    try {
      toastSuccess('Generating CSV export...');
      const res = await reportsApi.downloadEventsCsv();
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'institutional_events_report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toastError('Failed to export CSV');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
        <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  const m = data?.metrics || {};
  const categoryColors = ['#4f46e5', '#7c3aed', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#64748b'];

  return (
    <div className="space-y-8">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-0.5 rounded-full border border-rose-200 dark:border-rose-900/50">
              Super Admin Console
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Institutional Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time event analytics, staff allocations, budgets and approvals powered by MongoDB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-750 flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-750 flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Download className="h-3.5 w-3.5 text-rose-500" />
            <span>Official PDF</span>
          </button>
          <Link
            to="/events?action=create"
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-1.5"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create Event</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Events */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Events</span>
            <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 flex items-center justify-center">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{m.total_events || 0}</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {m.upcoming_events || 0} upcoming
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
            <span>{m.completed_events || 0} completed</span>
            <span>•</span>
            <span>{m.cancelled_events || 0} cancelled</span>
          </div>
        </div>

        {/* Total Registered Students */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Student Registrations</span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{m.total_registrations || 0}</span>
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Issued Passes</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            {m.total_students || 0} active student accounts
          </p>
        </div>

        {/* Staff Members */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Staff & Volunteers</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{m.total_staff || 0}</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Operational</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Task completion: {m.task_completion_rate}% ({m.completed_tasks}/{m.total_tasks})
          </p>
        </div>

        {/* Budget Utilization */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Budget Spent</span>
            <div className="h-9 w-9 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400 flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ${(m.total_actual_expenses || 0).toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              of ${(m.total_estimated_budget || 0).toLocaleString()}
            </span>
          </div>
          <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 dark:bg-slate-800 overflow-hidden">
            <div
              className="bg-violet-500 h-1.5 rounded-full"
              style={{ width: `${Math.min(100, m.overall_budget_utilization || 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Pending Approvals Section (If Any) */}
      {pendingApprovals.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                Pending Event Approvals ({pendingApprovals.length})
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              Requires Super Admin Action
            </span>
          </div>

          <div className="space-y-3">
            {pendingApprovals.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white border border-amber-100 dark:bg-slate-900 dark:border-slate-800 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded">
                      {ev.category}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{ev.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Coordinator: <span className="font-medium text-slate-700 dark:text-slate-300">{ev.coordinator_name}</span> • 
                    Venue: <span className="font-medium">{ev.venue}</span> • 
                    Date: <span className="font-medium">{ev.start_date}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleReject(ev.id, ev.name)}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40 transition-colors flex items-center gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => handleApprove(ev.id, ev.name)}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors flex items-center gap-1 shadow-sm shadow-emerald-500/20"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Approve Event</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Trend (Bar & Line Combo) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Events & Registration Trends</h2>
              <p className="text-xs text-slate-400 mt-0.5">Monthly velocity across the institution</p>
            </div>
            <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 dark:bg-brand-950 px-2 py-1 rounded">
              Past 6 Months
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthly_trends || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                <Bar dataKey="events" name="Events Conducted" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="registrations" name="Student Registrations" fill="#818cf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Category Distribution Pie */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Events by Category</h2>
              <p className="text-xs text-slate-400 mt-0.5">Institutional distribution</p>
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.category_distribution || []}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {(data?.category_distribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activities & Registrations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Events List */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Recent Institutional Events</h2>
            <Link to="/events" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.recent_events || []).map((ev) => (
              <div key={ev.id} className="py-3 flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white line-clamp-1">
                    {ev.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {ev.venue} • {ev.start_date}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    ev.status === 'published' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                    ev.status === 'ongoing' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300' :
                    ev.status === 'completed' ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' :
                    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {ev.status}
                  </span>
                  <Link to={`/events/${ev.id}`} className="text-slate-400 hover:text-brand-600">
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Student Registrations */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Recent Student Registrations</h2>
            <span className="text-xs text-slate-400">Live feed</span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.recent_registrations || []).map((reg) => (
              <div key={reg.id} className="py-3 flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">
                    {reg.participant_name} <span className="text-slate-400 font-normal">({reg.student_id})</span>
                  </h4>
                  <p className="text-[11px] text-brand-600 dark:text-brand-400 mt-0.5 truncate max-w-xs">
                    {reg.event_name}
                  </p>
                </div>
                <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                  {reg.ticket_code}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

