import React, { useState, useEffect } from 'react';
import { 
  Users, Search, Filter, Sparkles, UserPlus, Trash2, 
  CheckCircle2, AlertTriangle, ShieldCheck, Clock, Calendar, 
  MapPin, X, ChevronRight, Zap, Award 
} from 'lucide-react';
import { staffApi, eventsApi, settingsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StaffManagementPage() {
  const { user, isCoordinator, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError, toastWarning } = useToast();

  const [staffList, setStaffList] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');

  // Selected staff profile drawer / modal
  const [selectedStaff, setSelectedStaff] = useState(null);

  // Intelligent Staff Recommendation Modal
  const [showRecommendModal, setShowRecommendModal] = useState(false);
  const [recommendEventId, setRecommendEventId] = useState('');
  const [reqSkills, setReqSkills] = useState('Audio/Visual, Stage Lighting');
  const [preferredDept, setPreferredDept] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [runningRecommendation, setRunningRecommendation] = useState(false);

  // Allocation input role
  const [allocRole, setAllocRole] = useState('Operations Specialist');
  const [allocNotes, setAllocNotes] = useState('Report to Main Stage');

  const fetchStaffData = async () => {
    setLoading(true);
    try {
      const [staffRes, eventsRes] = await Promise.all([
        staffApi.list({
          search: search.trim() || undefined,
          department: department !== 'all' ? department : undefined,
        }),
        eventsApi.list({ status: 'all' })
      ]);
      setStaffList(staffRes.data || []);
      setEvents(eventsRes.data || []);
      if (eventsRes.data?.length > 0 && !recommendEventId) {
        setRecommendEventId(eventsRes.data[0].id);
      }
    } catch (err) {
      console.error(err);
      toastError('Could not load staff members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [department]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStaffData();
  };

  const handleRunRecommendation = async () => {
    if (!recommendEventId) {
      toastWarning('Please select a target event for recommendation');
      return;
    }
    setRunningRecommendation(true);
    try {
      const skillsArray = reqSkills.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await staffApi.recommend({
        event_id: recommendEventId,
        required_skills: skillsArray,
        preferred_department: preferredDept || undefined,
        number_needed: 4
      });
      setRecommendations(res.data || []);
      toastSuccess(`Computed top ${res.data.length} matched staff candidates`);
    } catch (err) {
      toastError('Failed to compute staff recommendations');
    } finally {
      setRunningRecommendation(false);
    }
  };

  const handleAllocate = async (staffId) => {
    try {
      await staffApi.allocate({
        event_id: recommendEventId,
        staff_id: staffId,
        role_in_event: allocRole,
        notes: allocNotes,
      });
      toastSuccess('Staff allocated successfully to event!');
      fetchStaffData();
      // Refresh recommendations to reflect updated workload
      handleRunRecommendation();
    } catch (err) {
      toastError(err.response?.data?.detail?.message || err.response?.data?.detail || 'Allocation failed');
    }
  };

  const departments = [
    'all',
    'Computer Science & Engineering',
    'Design & Media Arts',
    'Athletics & Physical Education',
    'Biotechnology',
    'Business Administration & MBA',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Staff & Volunteer Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor personnel skills, availability, and run intelligent automated allocation algorithms
          </p>
        </div>

        {(isCoordinator || isSuperAdmin) && (
          <button
            onClick={() => setShowRecommendModal(true)}
            className="rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand-500/30 hover:opacity-95 transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Sparkles className="h-4 w-4" />
            <span>AI Staff Recommendation</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, staff ID, skills..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d === 'all' ? 'All Departments' : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Staff Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : staffList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Users className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">No Staff Members Found</h3>
          <p className="text-xs text-slate-400 mt-1">Try resetting your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffList.map((st) => (
            <div
              key={st.user_id}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:shadow-md dark:border-slate-800 dark:bg-slate-900 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={st.avatar}
                      alt={st.name}
                      className="h-12 w-12 rounded-xl object-cover ring-2 ring-brand-500/20"
                    />
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{st.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{st.designation}</p>
                      <span className="text-[10px] font-mono text-slate-400">{st.staff_id_number}</span>
                    </div>
                  </div>

                  {/* Workload Status Badge */}
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    st.workload_status === 'Overburdened' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' :
                    st.workload_status === 'Heavy' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                    st.workload_status === 'Normal' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300' :
                    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  }`}>
                    {st.workload_status} ({st.workload_score}%)
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1.5 text-slate-500 dark:text-slate-400">
                  <p><span className="font-semibold text-slate-700 dark:text-slate-300">Department:</span> {st.department}</p>
                  <p><span className="font-semibold text-slate-700 dark:text-slate-300">Email:</span> {st.email}</p>
                </div>

                {/* Skills Chips */}
                <div className="mt-3">
                  <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(st.skills || []).map((sk, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  <span className="font-bold text-slate-900 dark:text-white">{st.assigned_events_count}</span> Events •{' '}
                  <span className="font-bold text-slate-900 dark:text-white">{st.assigned_tasks_count}</span> Tasks
                </span>
                <button
                  onClick={() => setSelectedStaff(st)}
                  className="font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <span>View Shifts</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Intelligent Staff Recommendation Modal */}
      {showRecommendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 flex items-center justify-center">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Python Intelligent Staff Recommendation
                  </h3>
                  <p className="text-xs text-slate-500">
                    Matches skills, department alignment, and workload balance while detecting schedule clashes
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRecommendModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Inputs Form */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Event</label>
                <select
                  value={recommendEventId}
                  onChange={(e) => setRecommendEventId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.name} ({ev.start_date})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Required Skills (Comma separated)</label>
                <input
                  type="text"
                  value={reqSkills}
                  onChange={(e) => setReqSkills(e.target.value)}
                  placeholder="e.g. Audio/Visual, Network Engineering"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Role / Responsibility to Assign</label>
                <input
                  type="text"
                  value={allocRole}
                  onChange={(e) => setAllocRole(e.target.value)}
                  placeholder="e.g. Chief Audio Engineer"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={handleRunRecommendation}
                disabled={runningRecommendation}
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand-500/30 hover:bg-brand-500 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                <span>{runningRecommendation ? 'Analyzing Staff Matrix...' : 'Compute Optimal Recommendations'}</span>
              </button>
            </div>

            {/* Results Table */}
            <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Algorithm Ranked Matches
              </h4>

              {recommendations.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Click "Compute Optimal Recommendations" to run the Python matching engine.
                </p>
              ) : (
                <div className="space-y-3">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.staff_id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        rec.has_conflict
                          ? 'border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{rec.name}</h4>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                            {rec.match_score}% Match
                          </span>
                          <span className="text-xs text-slate-400">{rec.department}</span>
                        </div>

                        {rec.has_conflict ? (
                          <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Schedule Conflict: {rec.conflict_reason}</span>
                          </p>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                            <span className="text-slate-500">Matched Skills:</span>
                            {rec.skills_matched?.map((sk, i) => (
                              <span key={i} className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded">
                                {sk}
                              </span>
                            ))}
                            <span className="text-slate-400 ml-2">Workload: {rec.current_workload_score}% ({rec.workload_status})</span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleAllocate(rec.staff_id)}
                        disabled={rec.has_conflict}
                        className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500 disabled:opacity-40 transition-colors shadow-sm"
                      >
                        Allocate to Event
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Selected Staff Profile Shifts Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <img src={selectedStaff.avatar} alt={selectedStaff.name} className="h-12 w-12 rounded-xl object-cover" />
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">{selectedStaff.name}</h3>
                  <p className="text-xs text-slate-500">{selectedStaff.department} • {selectedStaff.staff_id_number}</p>
                </div>
              </div>
              <button onClick={() => setSelectedStaff(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Active Event Shifts ({selectedStaff.assigned_events?.length || 0})
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {(selectedStaff.assigned_events || []).map((ev) => (
                  <div key={ev.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-white">{ev.event_name}</h5>
                      <p className="text-slate-500">Role: <span className="font-semibold text-brand-600">{ev.role_in_event}</span></p>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(ev.assigned_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setSelectedStaff(null)}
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

