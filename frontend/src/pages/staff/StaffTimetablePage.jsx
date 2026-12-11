import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Clock, Calendar, MapPin, CheckSquare, Sparkles } from 'lucide-react';
import { staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StaffTimetablePage() {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [selectedShift, setSelectedShift] = useState(null);
  const { toastError } = useToast();

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const res = await staffApi.getMyTimetable();
        setTimetable(res.data);

        // Format for FullCalendar
        const formatted = (res.data.assigned_events || []).map((ev) => ({
          id: ev.id,
          title: `${ev.title} (${ev.role_in_event})`,
          start: ev.start,
          end: ev.end,
          backgroundColor: '#4f46e5',
          borderColor: '#4338ca',
          textColor: '#ffffff',
          extendedProps: {
            venue: ev.venue,
            role: ev.role_in_event,
            notes: ev.notes,
            category: ev.category,
          },
        }));

        // Also add task deadlines as markers on calendar
        (res.data.assigned_tasks || []).forEach((t) => {
          if (t.deadline) {
            formatted.push({
              id: `task_${t.id}`,
              title: `Task: ${t.title}`,
              start: t.deadline,
              allDay: true,
              backgroundColor: '#ec4899',
              borderColor: '#db2777',
              textColor: '#ffffff',
              extendedProps: {
                isTask: true,
                priority: t.priority,
                status: t.status,
              },
            });
          }
        });

        setCalendarEvents(formatted);
      } catch (err) {
        console.error(err);
        toastError('Could not load timetable shifts');
      } finally {
        setLoading(false);
      }
    };
    fetchTimetable();
  }, [user]);

  const handleEventClick = (info) => {
    setSelectedShift({
      title: info.event.title,
      start: info.event.start?.toLocaleString(),
      end: info.event.end?.toLocaleString(),
      ...info.event.extendedProps,
    });
  };

  if (loading) {
    return <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Personal Timetable & Schedule
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive calendar view of your assigned shifts, stage duties and deadlines
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-full bg-brand-600" />
            <span>Assigned Events</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-full bg-pink-500" />
            <span>Task Deadlines</span>
          </div>
        </div>
      </div>

      {/* Main Calendar Card */}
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
          editable={false}
          selectable={true}
          dayMaxEvents={3}
        />
      </div>

      {/* Shift Detail Modal */}
      {selectedShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">{selectedShift.title}</h3>
            
            <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p><span className="font-semibold text-slate-500">Timing:</span> {selectedShift.start} {selectedShift.end ? `- ${selectedShift.end}` : ''}</p>
              {selectedShift.venue && (
                <p><span className="font-semibold text-slate-500">Venue:</span> {selectedShift.venue}</p>
              )}
              {selectedShift.role && (
                <p><span className="font-semibold text-slate-500">Role:</span> {selectedShift.role}</p>
              )}
              {selectedShift.notes && (
                <p className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 italic">
                  "{selectedShift.notes}"
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedShift(null)}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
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

