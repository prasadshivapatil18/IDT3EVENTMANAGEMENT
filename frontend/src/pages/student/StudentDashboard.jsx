import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Ticket, Calendar, MapPin, Clock, QrCode, Sparkles, 
  ChevronRight, CheckCircle2, Download, ExternalLink 
} from 'lucide-react';
import { registrationsApi, eventsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const { toastSuccess, toastError } = useToast();

  const fetchData = async () => {
    try {
      const [regRes, eventsRes] = await Promise.all([
        registrationsApi.getMy(),
        eventsApi.listPublic({ limit: 4 })
      ]);
      setRegistrations(regRes.data || []);
      setUpcomingEvents(eventsRes.data || []);
    } catch (err) {
      console.error(err);
      toastError('Failed to load student portal data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleCancelRegistration = async (regId) => {
    if (!window.confirm('Are you sure you want to cancel this registration?')) return;
    try {
      await registrationsApi.cancel(regId);
      toastSuccess('Registration cancelled successfully');
      fetchData();
    } catch (err) {
      toastError('Could not cancel registration');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  const activeRegistrations = registrations.filter((r) => r.status === 'confirmed');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/50">
            Student Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Hi, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Student ID: {user?.student_or_staff_id} • {user?.department}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/events"
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-1.5"
          >
            <Calendar className="h-4 w-4" />
            <span>Discover Events</span>
          </Link>
          <Link
            to="/student/tickets"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Ticket className="h-4 w-4" />
            <span>All Tickets ({activeRegistrations.length})</span>
          </Link>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Confirmed Passes</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">{activeRegistrations.length}</span>
            <span className="text-xs font-medium text-emerald-600">Active</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Attended Events</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {registrations.filter((r) => r.attended).length}
            </span>
            <span className="text-xs font-medium text-slate-400">Completed</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Campus Events Available</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{upcomingEvents.length}+</span>
            <span className="text-xs font-medium text-slate-400">Registrations open</span>
          </div>
        </div>
      </div>

      {/* Main Grid: My QR Entry Passes & Browse Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* My Registered Passes */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">My Active QR Entry Passes</h2>
            <Link to="/student/tickets" className="text-xs font-semibold text-brand-600">
              View Ticket Wallet
            </Link>
          </div>

          <div className="space-y-4">
            {activeRegistrations.length === 0 ? (
              <div className="text-center py-8">
                <Ticket className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">You haven't registered for any upcoming events yet.</p>
                <Link to="/events" className="mt-3 inline-block text-xs font-semibold text-brand-600 hover:underline">
                  Browse events directory →
                </Link>
              </div>
            ) : (
              activeRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-mono font-bold bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">
                      {reg.ticket_code}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-1">
                      {reg.event_name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                      <span>{reg.event_start_date}</span>
                      <span>•</span>
                      <span>{reg.event_venue}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedTicket(reg)}
                      className="rounded-xl bg-brand-600 p-2.5 text-white hover:bg-brand-500 shadow-sm transition-all"
                      title="View & Download QR Ticket"
                    >
                      <QrCode className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleCancelRegistration(reg.id)}
                      className="text-xs text-rose-500 hover:text-rose-700 p-1"
                      title="Cancel Registration"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recommended Upcoming Events */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Discover Campus Events</h2>
            <Link to="/events" className="text-xs font-semibold text-brand-600">
              Explore All
            </Link>
          </div>

          <div className="space-y-4">
            {upcomingEvents.map((ev) => {
              const isRegistered = registrations.some((r) => r.event_id === ev.id && r.status === 'confirmed');
              return (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 hover:border-brand-300 transition-all flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded">
                        {ev.category}
                      </span>
                      <span className="text-xs font-semibold text-emerald-600">
                        {ev.available_seats} seats left
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-1">
                      {ev.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {ev.start_date} • {ev.venue}
                    </p>
                  </div>

                  <div>
                    {isRegistered ? (
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" />
                        Registered
                      </span>
                    ) : (
                      <Link
                        to={`/events/${ev.id}`}
                        className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500 transition-colors"
                      >
                        Register
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* QR Ticket Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center animate-in zoom-in-95 duration-150">
            <span className="inline-block rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-2">
              Official Campus Entry Pass
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-2">
              {selectedTicket.event_name}
            </h3>

            {/* QR Code Container */}
            <div className="my-5 inline-block p-4 bg-white rounded-2xl shadow-inner border border-slate-200">
              <img
                src={selectedTicket.qr_code_base64}
                alt="Entry Ticket QR"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p>
                <span className="font-semibold text-slate-400">Participant:</span> {selectedTicket.participant_name}
              </p>
              <p>
                <span className="font-semibold text-slate-400">Student ID:</span> {selectedTicket.student_id}
              </p>
              <p>
                <span className="font-semibold text-slate-400">Venue:</span> {selectedTicket.event_venue}
              </p>
              <p className="font-mono font-bold text-sm text-brand-600 mt-2">
                {selectedTicket.ticket_code}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => setSelectedTicket(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <a
                href={selectedTicket.qr_code_base64}
                download={`Ticket_${selectedTicket.ticket_code}.png`}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500 shadow-sm transition-all flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save Pass</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

