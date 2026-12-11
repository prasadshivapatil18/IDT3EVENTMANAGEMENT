import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Calendar, Filter, Clock, MapPin, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { schedulingApi, settingsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function CampusCalendarPage() {
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Dynamic conflict tester
  const [testVenue, setTestVenue] = useState('');
  const [testStartDate, setTestStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [testStartTime, setTestStartTime] = useState('10:00');
  const [testEndTime, setTestEndTime] = useState('14:00');
  const [conflictResult, setConflictResult] = useState(null);
  const [testingConflict, setTestingConflict] = useState(false);

  const { toastError, toastSuccess } = useToast();

  const fetchCalendar = async () => {
    try {
      const [eventsRes, venuesRes] = await Promise.all([
        schedulingApi.getCalendarEvents({
          venue: selectedVenue !== 'all' ? selectedVenue : undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
        }),
        settingsApi.getVenues()
      ]);
      setCalendarEvents(eventsRes.data || []);
      setVenues(venuesRes.data || []);
      if (venuesRes.data?.length > 0 && !testVenue) {
        setTestVenue(venuesRes.data[0].name);
      }
    } catch (err) {
      console.error(err);
      toastError('Could not load campus events calendar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
  }, [selectedVenue, selectedCategory]);

  const handleTestConflict = async (e) => {
    e.preventDefault();
    setTestingConflict(true);
    try {
      const res = await schedulingApi.checkConflict({
        venue: testVenue,
        start_date: testStartDate,
        end_date: testStartDate,
        start_time: testStartTime,
        end_time: testEndTime,
      });
      setConflictResult(res.data);
      if (res.data.has_conflict) {
        toastError('Conflict detected with existing bookings!');
      } else {
        toastSuccess('Selected venue is available for these timings!');
      }
    } catch (err) {
      toastError('Failed to run conflict test');
    } finally {
      setTestingConflict(false);
    }
  };

  const handleEventClick = (info) => {
    setSelectedEvent({
      id: info.event.id,
      title: info.event.title,
      start: info.event.start?.toLocaleString(),
      end: info.event.end?.toLocaleString(),
      ...info.event.extendedProps,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Campus Scheduling & Calendar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            FullCalendar centralized event timelines with automated Python venue conflict prevention
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedVenue}
            onChange={(e) => setSelectedVenue(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Institutional Venues</option>
            {venues.map((v) => (
              <option key={v.id} value={v.name}>{v.name}</option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            <option value="technical">Technical</option>
            <option value="hackathon">Hackathon</option>
            <option value="workshop">Workshop</option>
            <option value="cultural">Cultural</option>
            <option value="sports">Sports</option>
            <option value="academic">Academic</option>
          </select>
        </div>
      </div>

      {/* Main Calendar View */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          events={calendarEvents}
          eventClick={handleEventClick}
          height="auto"
          dayMaxEvents={3}
        />
      </div>

      {/* Conflict Detection Verification Tool Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Real-Time Venue Availability & Conflict Checker
            </h3>
            <p className="text-xs text-slate-500">
              Verify that institutional auditoriums or labs are completely free before scheduling
            </p>
          </div>
        </div>

        <form onSubmit={handleTestConflict} className="mt-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Venue</label>
            <select
              value={testVenue}
              onChange={(e) => setTestVenue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.name}>{v.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Date</label>
            <input
              type="date"
              required
              value={testStartDate}
              onChange={(e) => setTestStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Start & End</label>
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={testStartTime}
                onChange={(e) => setTestStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="time"
                value={testEndTime}
                onChange={(e) => setTestEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={testingConflict}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white hover:bg-brand-500 transition-colors"
            >
              {testingConflict ? 'Checking...' : 'Check Availability'}
            </button>
          </div>
        </form>

        {conflictResult && (
          <div className={`mt-4 p-4 rounded-2xl border text-xs flex items-start gap-3 ${
            conflictResult.has_conflict
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-900/50 dark:text-rose-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900/50 dark:text-emerald-200'
          }`}>
            {conflictResult.has_conflict ? (
              <AlertTriangle className="h-5 w-5 text-rose-600 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
            )}
            <div>
              <p className="font-bold">{conflictResult.message}</p>
              {conflictResult.venue_conflicts?.map((vc, idx) => (
                <p key={idx} className="mt-1">
                  • Overlaps with "{vc.conflict_event_name}" ({vc.existing_start} to {vc.existing_end})
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Selected Event Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">
              {selectedEvent.category}
            </span>
            <h3 className="font-bold text-base text-slate-900 dark:text-white mt-2">
              {selectedEvent.title}
            </h3>
            
            <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p><span className="font-semibold text-slate-400">Timing:</span> {selectedEvent.start}</p>
              <p><span className="font-semibold text-slate-400">Venue:</span> {selectedEvent.venue}</p>
              <p><span className="font-semibold text-slate-400">Organizer:</span> {selectedEvent.organizer}</p>
              <p><span className="font-semibold text-slate-400">Capacity:</span> {selectedEvent.max_capacity} Seats</p>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <Link
                to={`/events/${selectedEvent.id}`}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Go to Event Page →
              </Link>
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

