import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar, MapPin, Clock, Users, DollarSign, QrCode,
  CheckCircle2, AlertCircle, Sparkles, MessageSquare, Star,
  Share2, ArrowLeft, Download, Plus, Trash2, Send
} from 'lucide-react';
import {
  eventsApi, registrationsApi, staffApi, budgetApi,
  communicationsApi, feedbackApi, tasksApi
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function EventDetailPage() {
  const { eventId } = useParams();
  const { user, isCoordinator, isSuperAdmin, isStudent } = useAuth();
  const { toastSuccess, toastError } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Sub-resources
  const [registrations, setRegistrations] = useState([]);
  const [staffAllocations, setStaffAllocations] = useState([]);
  const [budgetSummary, setBudgetSummary] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [feedbackStats, setFeedbackStats] = useState(null);
  const [eventTasks, setEventTasks] = useState([]);

  // Registration Modal state for Student
  const [showRegModal, setShowRegModal] = useState(false);
  const [regFormData, setRegFormData] = useState({
    participant_name: user?.name || '',
    student_id: user?.student_or_staff_id || '',
    email: user?.email || '',
    department: user?.department || 'Computer Science & Engineering',
    contact_number: user?.phone || '+1 555-0199',
  });
  const [generatedTicket, setGeneratedTicket] = useState(null);

  // New announcement state
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnContent, setNewAnnContent] = useState('');
  const [commentInputs, setCommentInputs] = useState({});

  // Feedback Modal
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackData, setFeedbackData] = useState({
    overall_rating: 5,
    organization_rating: 5,
    venue_rating: 5,
    comments: '',
    suggestions: ''
  });

  const fetchAllData = async () => {
    try {
      const evRes = await eventsApi.get(eventId);
      setEvent(evRes.data);

      // Fetch related data in parallel
      const [regsRes, staffRes, budgetRes, annRes, feedRes, tasksRes] = await Promise.allSettled([
        registrationsApi.getEventRegistrations(eventId),
        staffApi.list(),
        budgetApi.getSummary(eventId),
        communicationsApi.getEventAnnouncements(eventId),
        feedbackApi.getEventStats(eventId),
        tasksApi.list({ event_id: eventId })
      ]);

      if (regsRes.status === 'fulfilled') setRegistrations(regsRes.value.data || []);
      if (staffRes.status === 'fulfilled') {
        const allStaff = staffRes.value.data || [];
        // Filter allocations for this event
        const matched = [];
        allStaff.forEach(s => {
          (s.assigned_events || []).forEach(ae => {
            if (ae.event_id === eventId) {
              matched.push({
                allocation_id: ae.id,
                staff_id: s.user_id,
                staff_name: s.name,
                department: s.department,
                designation: s.designation,
                role_in_event: ae.role_in_event,
                notes: ae.notes
              });
            }
          });
        });
        setStaffAllocations(matched);
      }
      if (budgetRes.status === 'fulfilled') setBudgetSummary(budgetRes.value.data);
      if (annRes.status === 'fulfilled') setAnnouncements(annRes.value.data || []);
      if (feedRes.status === 'fulfilled') setFeedbackStats(feedRes.value.data);
      if (tasksRes.status === 'fulfilled') setEventTasks(tasksRes.value.data || []);

    } catch (err) {
      console.error(err);
      toastError('Could not load event details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [eventId]);

  const isUserRegistered = registrations.some(r => r.user_id === user?.id && r.status === 'confirmed');

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await registrationsApi.register({
        event_id: eventId,
        ...regFormData
      });
      toastSuccess('Successfully registered! Your QR Ticket is ready.');
      setGeneratedTicket(res.data);
      fetchAllData();
    } catch (err) {
      toastError(err.response?.data?.detail || 'Registration failed');
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await communicationsApi.createAnnouncement({
        event_id: eventId,
        title: newAnnTitle,
        content: newAnnContent,
        priority: 'normal',
        target_audience: 'all'
      });
      toastSuccess('Announcement broadcasted to participants');
      setNewAnnTitle('');
      setNewAnnContent('');
      const annRes = await communicationsApi.getEventAnnouncements(eventId);
      setAnnouncements(annRes.data || []);
    } catch (err) {
      toastError('Could not post announcement');
    }
  };

  const handlePostComment = async (announcementId) => {
    const text = commentInputs[announcementId];
    if (!text || !text.trim()) return;

    try {
      await communicationsApi.addComment({
        announcement_id: announcementId,
        content: text.trim()
      });
      setCommentInputs({ ...commentInputs, [announcementId]: '' });
      const annRes = await communicationsApi.getEventAnnouncements(eventId);
      setAnnouncements(annRes.data || []);
    } catch (err) {
      toastError('Failed to post reply');
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      await feedbackApi.submit({
        event_id: eventId,
        ...feedbackData
      });
      toastSuccess('Thank you for submitting your event feedback!');
      setShowFeedbackModal(false);
      const feedRes = await feedbackApi.getEventStats(eventId);
      setFeedbackStats(feedRes.data);
    } catch (err) {
      toastError(err.response?.data?.detail || 'Failed to submit feedback');
    }
  };

  if (loading) {
    return <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (!event) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-bold">Event not found</h2>
        <Link to="/events" className="text-brand-600 mt-2 inline-block">Back to Events</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Return */}
      <div className="flex items-center justify-between">
        <Link to="/events" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Events</span>
        </Link>
        <span className="text-[11px] font-mono text-slate-400">ID: {event.id}</span>
      </div>

      {/* Hero Banner Header Card */}
      <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
        <div className="relative h-64 sm:h-80 w-full overflow-hidden">
          <img src={event.banner_url} alt={event.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
          
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 mb-2">
                <span className="rounded-full bg-brand-500/90 backdrop-blur-md px-3 py-0.5 text-[11px] font-bold text-white uppercase tracking-wider">
                  {event.category}
                </span>
                <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-0.5 text-[11px] font-bold text-white uppercase tracking-wider">
                  {event.status}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                {event.name}
              </h1>
              <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-brand-400" />
                  {event.start_date} to {event.end_date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-brand-400" />
                  {event.start_time} - {event.end_time}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-400" />
                  {event.venue}
                </span>
              </p>
            </div>

            {/* Registration Action */}
            <div>
              {isUserRegistered ? (
                <div className="rounded-2xl bg-emerald-500/95 backdrop-blur-md px-4 py-2.5 text-white flex items-center gap-2 text-xs font-bold shadow-lg">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>You are Registered!</span>
                </div>
              ) : (
                <button
                  onClick={() => setShowRegModal(true)}
                  disabled={event.available_seats <= 0 || event.status !== 'published'}
                  className="rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/40 hover:bg-brand-500 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  <Ticket className="h-4 w-4" />
                  <span>
                    {event.available_seats > 0 ? `Register (${event.available_seats} seats left)` : 'Fully Booked'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { key: 'overview', label: 'Overview & Rules' },
          { key: 'staff', label: `Staff & Crew (${staffAllocations.length})` },
          { key: 'participants', label: `Participants (${registrations.length})` },
          { key: 'tasks', label: `Task Checklist (${eventTasks.length})` },
          { key: 'budget', label: 'Financial Budget' },
          { key: 'communications', label: `Announcements (${announcements.length})` },
          { key: 'feedback', label: `Reviews (${feedbackStats?.total_reviews || 0})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-2">About the Event</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Participation Requirements</h3>
              <ul className="space-y-2">
                {(event.requirements || []).map((req, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Event Metadata</h3>
              <div className="text-xs space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Organizer</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{event.organizer}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Coordinator</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{event.coordinator_name}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Total Capacity</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{event.max_capacity} Seats</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Registration Deadline</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{event.registration_deadline || 'Open'}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Est Budget</span>
                  <span className="font-semibold text-emerald-600">${event.estimated_budget?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Staff Allocations */}
      {activeTab === 'staff' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Assigned Staff & Volunteers</h3>
              <p className="text-xs text-slate-400">Personnel allocated to this event by coordination</p>
            </div>
            {(isCoordinator || isSuperAdmin) && (
              <Link
                to={`/staff`}
                className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500 transition-colors"
              >
                Intelligent Staff Allocator
              </Link>
            )}
          </div>

          {staffAllocations.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No staff members allocated yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {staffAllocations.map((st) => (
                <div key={st.allocation_id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                  <span className="text-[10px] font-bold uppercase bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">
                    {st.role_in_event}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-2">{st.staff_name}</h4>
                  <p className="text-xs text-slate-500">{st.department} • {st.designation}</p>
                  {st.notes && <p className="text-xs text-slate-400 mt-2 italic">"{st.notes}"</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Participants */}
      {activeTab === 'participants' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Confirmed Student Registrations</h3>
              <p className="text-xs text-slate-400">{registrations.length} students confirmed with QR codes</p>
            </div>
            {(isCoordinator || isSuperAdmin) && (
              <Link
                to={`/attendance?event=${eventId}`}
                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors flex items-center gap-1.5"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Open QR Attendance Desk</span>
              </Link>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-500">
                <tr>
                  <th className="p-3">Ticket Code</th>
                  <th className="p-3">Participant Name</th>
                  <th className="p-3">Student ID</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Attended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {registrations.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono font-bold text-brand-600">{r.ticket_code}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{r.participant_name}</td>
                    <td className="p-3">{r.student_id}</td>
                    <td className="p-3">{r.department}</td>
                    <td className="p-3">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3">
                      {r.attended ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Present
                        </span>
                      ) : (
                        <span className="text-slate-400">Absent</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Tasks */}
      {activeTab === 'tasks' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Event Responsibilities & Tasks</h3>
            <Link to="/tasks" className="text-xs font-semibold text-brand-600">Open Kanban Board →</Link>
          </div>
          <div className="space-y-3">
            {eventTasks.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No tasks logged for this event.</p>
            ) : (
              eventTasks.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-bold uppercase bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded mr-2">
                      {t.priority}
                    </span>
                    <span className="font-semibold text-xs text-slate-900 dark:text-white">{t.title}</span>
                    <p className="text-[11px] text-slate-400 mt-0.5">Assigned to: {t.assigned_to_name} • Deadline: {t.deadline}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Budget */}
      {activeTab === 'budget' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Budget Utilization</h3>
              <p className="text-xs text-slate-400">
                Allocated: ${budgetSummary?.estimated_budget?.toLocaleString()} • Spent: ${budgetSummary?.actual_expenses?.toLocaleString()}
              </p>
            </div>
            <Link to="/budget" className="text-xs font-semibold text-brand-600">Full Financial Module →</Link>
          </div>

          <div className="space-y-3">
            {(budgetSummary?.expenses || []).map((exp) => (
              <div key={exp.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded mr-2">
                    {exp.category}
                  </span>
                  <span className="font-semibold text-xs text-slate-900 dark:text-white">{exp.title}</span>
                  <p className="text-[11px] text-slate-400">{exp.expense_date}</p>
                </div>
                <span className="font-bold text-xs text-slate-900 dark:text-white">
                  ${exp.amount?.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Communications */}
      {activeTab === 'communications' && (
        <div className="space-y-6">
          {(isCoordinator || isSuperAdmin) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Broadcast Official Announcement</h3>
              <form onSubmit={handlePostAnnouncement} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newAnnTitle}
                  onChange={(e) => setNewAnnTitle(e.target.value)}
                  placeholder="Announcement subject (e.g. Wi-Fi credentials, schedule shift)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <textarea
                  rows={2}
                  required
                  value={newAnnContent}
                  onChange={(e) => setNewAnnContent(e.target.value)}
                  placeholder="Detailed message..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500 transition-colors"
                >
                  Broadcast Announcement
                </button>
              </form>
            </div>
          )}

          <div className="space-y-4">
            {announcements.map((ann) => (
              <div key={ann.id} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{ann.title}</h4>
                  <span className="text-[10px] text-slate-400">{new Date(ann.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{ann.content}</p>

                {/* Comments List */}
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  {(ann.comments || []).map((c) => (
                    <div key={c.id} className="text-xs bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                      <span className="font-semibold text-slate-900 dark:text-white">{c.user_name}: </span>
                      <span className="text-slate-600 dark:text-slate-300">{c.content}</span>
                    </div>
                  ))}

                  {/* Add reply */}
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="text"
                      value={commentInputs[ann.id] || ''}
                      onChange={(e) => setCommentInputs({ ...commentInputs, [ann.id]: e.target.value })}
                      placeholder="Write a reply or question..."
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      onClick={() => handlePostComment(ann.id)}
                      className="rounded-xl bg-brand-600 p-2 text-white hover:bg-brand-500"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 7: Feedback */}
      {activeTab === 'feedback' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Participant Feedback & Ratings</h3>
              <p className="text-xs text-slate-400">
                Average Overall Rating: {feedbackStats?.avg_overall || 0} / 5.0 ({feedbackStats?.total_reviews || 0} reviews)
              </p>
            </div>
            {isUserRegistered && (
              <button
                onClick={() => setShowFeedbackModal(true)}
                className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-500"
              >
                Submit Feedback
              </button>
            )}
          </div>

          <div className="space-y-3">
            {(feedbackStats?.reviews || []).map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">{r.user_name}</span>
                  <div className="flex items-center text-amber-400">
                    {[...Array(r.overall_rating)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                {r.comments && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{r.comments}</p>}
                {r.suggestions && (
                  <p className="text-[11px] text-brand-600 dark:text-brand-400 mt-1 italic">
                    Suggestion: {r.suggestions}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student Registration Modal */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {!generatedTicket ? (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Confirm Event Registration</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{event.name}</p>

                <form onSubmit={handleRegister} className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={regFormData.participant_name}
                      onChange={(e) => setRegFormData({ ...regFormData, participant_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Student ID</label>
                    <input
                      type="text"
                      required
                      value={regFormData.student_id}
                      onChange={(e) => setRegFormData({ ...regFormData, student_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">University Email</label>
                    <input
                      type="email"
                      required
                      value={regFormData.email}
                      onChange={(e) => setRegFormData({ ...regFormData, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      required
                      value={regFormData.contact_number}
                      onChange={(e) => setRegFormData({ ...regFormData, contact_number: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowRegModal(false)}
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-500 shadow-md shadow-brand-500/30"
                    >
                      Generate QR Pass
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* Success & QR Code display */
              <div className="text-center py-2">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Registration Confirmed!</h3>
                <p className="text-xs text-slate-500 mt-1">Present this QR Code pass at the venue entrance</p>

                <div className="my-4 inline-block p-3 bg-white rounded-2xl border border-slate-200 shadow-inner">
                  <img src={generatedTicket.qr_code_base64} alt="QR Code" className="w-44 h-44 mx-auto" />
                </div>

                <p className="font-mono font-bold text-sm text-brand-600">{generatedTicket.ticket_code}</p>

                <div className="mt-5 flex justify-center gap-3">
                  <button
                    onClick={() => {
                      setShowRegModal(false);
                      setGeneratedTicket(null);
                    }}
                    className="rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Done
                  </button>
                  <a
                    href={generatedTicket.qr_code_base64}
                    download={`Pass_${generatedTicket.ticket_code}.png`}
                    className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500 flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PNG</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feedback Submission Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Submit Event Review</h3>
            <p className="text-xs text-slate-500 mt-1">{event.name}</p>

            <form onSubmit={handleSubmitFeedback} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Overall Experience</label>
                <select
                  value={feedbackData.overall_rating}
                  onChange={(e) => setFeedbackData({ ...feedbackData, overall_rating: parseInt(e.target.value, 10) })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5 - Exceptional)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 - Very Good)</option>
                  <option value={3}>⭐⭐⭐ (3 - Average)</option>
                  <option value={2}>⭐⭐ (2 - Below Average)</option>
                  <option value={1}>⭐ (1 - Poor)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Comments</label>
                <textarea
                  rows={2}
                  value={feedbackData.comments}
                  onChange={(e) => setFeedbackData({ ...feedbackData, comments: e.target.value })}
                  placeholder="What did you enjoy most about this event?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Suggestions for Improvement</label>
                <textarea
                  rows={2}
                  value={feedbackData.suggestions}
                  onChange={(e) => setFeedbackData({ ...feedbackData, suggestions: e.target.value })}
                  placeholder="How could we make the next event even better?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFeedbackModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-500"
                >
                  Post Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

