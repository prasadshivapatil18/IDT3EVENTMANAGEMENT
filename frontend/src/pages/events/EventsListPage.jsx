import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  Calendar, Search, Filter, PlusCircle, LayoutGrid, List, 
  MapPin, Clock, Users, Copy, Trash2, Edit, AlertTriangle, 
  Sparkles, CheckCircle2, X 
} from 'lucide-react';
import { eventsApi, settingsApi, schedulingApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function EventsListPage() {
  const { user, isCoordinator, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError, toastWarning } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Filter states
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');

  // Create Event Modal state
  const [showCreateModal, setShowCreateModal] = useState(searchParams.get('action') === 'create');
  const [venues, setVenues] = useState([]);
  const [conflictWarning, setConflictWarning] = useState(null);
  const [checkingConflict, setCheckingConflict] = useState(false);

  const [newEvent, setNewEvent] = useState({
    name: '',
    description: '',
    category: 'technical',
    banner_url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '17:00',
    venue: 'Grand University Auditorium',
    organizer: 'Campus Events Directorate',
    max_capacity: 200,
    estimated_budget: 5000.0,
    requirements: 'Student ID required',
    tags: 'Campus, Academic',
    status: isSuperAdmin ? 'approved' : 'pending_approval',
  });

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'all') params.category = category;
      if (status !== 'all') params.status = status;

      const res = await eventsApi.list(params);
      setEvents(res.data || []);
    } catch (err) {
      console.error(err);
      toastError('Could not load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [category, status]);

  // Load venues for modal
  useEffect(() => {
    const loadVenues = async () => {
      try {
        const res = await settingsApi.getVenues();
        setVenues(res.data || []);
      } catch (err) {}
    };
    loadVenues();
  }, []);

  // Conflict detection hook when user changes venue or timing
  useEffect(() => {
    if (!showCreateModal) return;
    const checkSchedule = async () => {
      setCheckingConflict(true);
      try {
        const res = await schedulingApi.checkConflict({
          venue: newEvent.venue,
          start_date: newEvent.start_date,
          end_date: newEvent.end_date,
          start_time: newEvent.start_time,
          end_time: newEvent.end_time,
        });
        if (res.data.has_conflict) {
          setConflictWarning(res.data.message || 'Scheduling conflict detected for this venue & timing.');
        } else {
          setConflictWarning(null);
        }
      } catch (err) {
        setConflictWarning(null);
      } finally {
        setCheckingConflict(false);
      }
    };

    const timer = setTimeout(checkSchedule, 400);
    return () => clearTimeout(timer);
  }, [newEvent.venue, newEvent.start_date, newEvent.end_date, newEvent.start_time, newEvent.end_time, showCreateModal]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleDuplicate = async (eventId) => {
    try {
      await eventsApi.duplicate(eventId);
      toastSuccess('Event duplicated as draft');
      fetchEvents();
    } catch (err) {
      toastError('Failed to duplicate event');
    }
  };

  const handleDelete = async (eventId, name) => {
    if (!window.confirm(`Are you sure you want to delete event "${name}"? This removes all associated registrations and tasks.`)) {
      return;
    }
    try {
      await eventsApi.delete(eventId);
      toastSuccess('Event deleted successfully');
      fetchEvents();
    } catch (err) {
      toastError('Failed to delete event');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (conflictWarning) {
      if (!window.confirm('A venue conflict was detected. Do you want to submit anyway?')) {
        return;
      }
    }
    try {
      const payload = {
        ...newEvent,
        requirements: newEvent.requirements ? newEvent.requirements.split(',').map((s) => s.trim()) : [],
        tags: newEvent.tags ? newEvent.tags.split(',').map((s) => s.trim()) : [],
        max_capacity: parseInt(newEvent.max_capacity, 10),
        estimated_budget: parseFloat(newEvent.estimated_budget),
      };
      await eventsApi.create(payload);
      toastSuccess('Event created successfully in MongoDB!');
      setShowCreateModal(false);
      fetchEvents();
    } catch (err) {
      toastError(err.response?.data?.detail?.message || err.response?.data?.detail || 'Failed to create event');
    }
  };

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'technical', label: 'Technical' },
    { value: 'hackathon', label: 'Hackathon' },
    { value: 'workshop', label: 'Workshop' },
    { value: 'cultural', label: 'Cultural' },
    { value: 'sports', label: 'Sports' },
    { value: 'academic', label: 'Academic' },
    { value: 'conference', label: 'Conference' },
  ];

  const statuses = [
    { value: 'all', label: 'All Statuses' },
    { value: 'published', label: 'Published' },
    { value: 'ongoing', label: 'Ongoing' },
    { value: 'approved', label: 'Approved' },
    { value: 'pending_approval', label: 'Pending Approval' },
    { value: 'draft', label: 'Draft' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Campus Events Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discover, organize and monitor institutional events with MongoDB persistence
          </p>
        </div>

        {(isCoordinator || isSuperAdmin) && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create Event</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <form onSubmit={handleSearch} className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, venue..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          <div className="border-l border-slate-200 dark:border-slate-700 pl-2 flex items-center gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400' : 'text-slate-400 hover:text-slate-600'}`}
              title="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400' : 'text-slate-400 hover:text-slate-600'}`}
              title="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Events Display */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Calendar className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-900 dark:text-white">No Events Found</h3>
          <p className="text-xs text-slate-400 mt-1">Try clearing your search query or status filter.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between transition-all"
            >
              <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                  src={ev.banner_url}
                  alt={ev.name}
                  className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-slate-950/80 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                    {ev.category}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                    ev.status === 'published' ? 'bg-emerald-500/90 text-white' :
                    ev.status === 'ongoing' ? 'bg-indigo-500/90 text-white' :
                    ev.status === 'approved' ? 'bg-blue-500/90 text-white' :
                    ev.status === 'pending_approval' ? 'bg-amber-500/90 text-white' :
                    ev.status === 'completed' ? 'bg-slate-800/90 text-white' :
                    'bg-rose-500/90 text-white'
                  }`}>
                    {ev.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1">{ev.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1.5 leading-relaxed">
                    {ev.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-brand-600" />
                      <span>{ev.start_date} ({ev.start_time})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-brand-600" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-brand-600" />
                      <span>{ev.registered_count} / {ev.max_capacity} Seats filled</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <Link
                    to={`/events/${ev.id}`}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    View Details →
                  </Link>

                  {(isCoordinator || isSuperAdmin) && (
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <button
                        onClick={() => handleDuplicate(ev.id)}
                        className="p-1 hover:text-slate-600 dark:hover:text-slate-200"
                        title="Duplicate Event"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(ev.id, ev.name)}
                        className="p-1 hover:text-rose-600"
                        title="Delete Event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/50 dark:border-slate-700 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-4">Event Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Venue</th>
                  <th className="p-4">Date & Time</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Capacity</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-4">
                      <Link to={`/events/${ev.id}`} className="font-bold text-slate-900 dark:text-white hover:text-brand-600">
                        {ev.name}
                      </Link>
                      <p className="text-[11px] text-slate-400">{ev.organizer}</p>
                    </td>
                    <td className="p-4 uppercase font-semibold text-slate-600 dark:text-slate-300">{ev.category}</td>
                    <td className="p-4">{ev.venue}</td>
                    <td className="p-4 whitespace-nowrap">{ev.start_date} ({ev.start_time})</td>
                    <td className="p-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {ev.status}
                      </span>
                    </td>
                    <td className="p-4">{ev.registered_count} / {ev.max_capacity}</td>
                    <td className="p-4 text-right">
                      <Link to={`/events/${ev.id}`} className="text-brand-600 hover:underline font-semibold">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create New Institutional Event</h3>
                <p className="text-xs text-slate-500">Includes real-time Python scheduling conflict detection</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Conflict Detection Alert Badge */}
            {conflictWarning && (
              <div className="mt-4 p-3 rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Venue Scheduling Conflict: </span>
                  {conflictWarning}
                </div>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={newEvent.name}
                  onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                  placeholder="e.g. National Robotics & Autonomous Drone Challenge"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="Detailed description of activities, target audience, agenda..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {categories.filter((c) => c.value !== 'all').map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Venue *</label>
                  <select
                    value={newEvent.venue}
                    onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {venues.map((v) => (
                      <option key={v.id} value={v.name}>{v.name} (Cap: {v.capacity})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.start_date}
                    onChange={(e) => setNewEvent({ ...newEvent, start_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.end_date}
                    onChange={(e) => setNewEvent({ ...newEvent, end_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={newEvent.start_time}
                    onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={newEvent.end_time}
                    onChange={(e) => setNewEvent({ ...newEvent, end_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={newEvent.max_capacity}
                    onChange={(e) => setNewEvent({ ...newEvent, max_capacity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Est Budget ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={newEvent.estimated_budget}
                    onChange={(e) => setNewEvent({ ...newEvent, estimated_budget: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Organizer</label>
                  <input
                    type="text"
                    value={newEvent.organizer}
                    onChange={(e) => setNewEvent({ ...newEvent, organizer: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-brand-500/30 hover:bg-brand-500 transition-all"
                >
                  Save & Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

