import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, Plus, Clock, AlertCircle, CheckCircle2, 
  User, Calendar, Filter, X, ChevronRight, ArrowRight 
} from 'lucide-react';
import { tasksApi, eventsApi, staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function TaskKanbanPage() {
  const { user, isCoordinator, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError } = useToast();

  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');

  // Create Task Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    event_id: '',
    assigned_to: '',
    priority: 'medium',
    deadline: new Date().toISOString().split('T')[0],
    status: 'todo',
    completion_percentage: 0,
  });

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const [tasksRes, eventsRes, staffRes] = await Promise.all([
        tasksApi.list({
          event_id: selectedEventId !== 'all' ? selectedEventId : undefined,
          priority: selectedPriority !== 'all' ? selectedPriority : undefined,
        }),
        eventsApi.list({ status: 'all' }),
        staffApi.list()
      ]);
      setTasks(tasksRes.data || []);
      setEvents(eventsRes.data || []);
      setStaffList(staffRes.data || []);

      if (eventsRes.data?.length > 0 && !newTask.event_id) {
        setNewTask((prev) => ({
          ...prev,
          event_id: eventsRes.data[0].id,
          assigned_to: staffRes.data?.[0]?.user_id || '',
        }));
      }
    } catch (err) {
      console.error(err);
      toastError('Could not load Kanban tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [selectedEventId, selectedPriority]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await tasksApi.updateStatus(taskId, newStatus);
      toastSuccess(`Task moved to ${newStatus.replace('_', ' ').toUpperCase()}`);
      fetchTasks();
    } catch (err) {
      toastError('Could not update task status');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await tasksApi.delete(taskId);
      toastSuccess('Task deleted');
      fetchTasks();
    } catch (err) {
      toastError('Failed to delete task');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await tasksApi.create(newTask);
      toastSuccess('New task assigned successfully!');
      setShowCreateModal(false);
      fetchTasks();
    } catch (err) {
      toastError('Failed to create task');
    }
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'border-slate-300 dark:border-slate-700', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    { id: 'in_progress', title: 'In Progress', color: 'border-brand-400 dark:border-brand-700', badge: 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300' },
    { id: 'under_review', title: 'Under Review', color: 'border-amber-400 dark:border-amber-700', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
    { id: 'completed', title: 'Completed', color: 'border-emerald-400 dark:border-emerald-700', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  ];

  const getPriorityBadge = (p) => {
    switch (p) {
      case 'urgent':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border-rose-200';
      case 'high':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200';
      case 'medium':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Task Management Board
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive Kanban board for coordinating event logistics, AV and crew responsibilities
          </p>
        </div>

        {(isCoordinator || isSuperAdmin) && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Assign New Task</span>
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Associated Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <span className="text-xs font-medium text-slate-400">
          Showing {tasks.length} active tasks
        </span>
      </div>

      {/* Kanban 4-Column Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className={`rounded-2xl border-t-4 border bg-slate-100/60 dark:bg-slate-900/60 p-4 flex flex-col min-h-[500px] ${col.color}`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {col.title}
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${col.badge}`}>
                  {colTasks.length}
                </span>
              </div>

              {/* Task Cards in this Column */}
              <div className="space-y-3 flex-1">
                {colTasks.length === 0 ? (
                  <div className="h-32 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
                    No tasks here
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md dark:border-slate-800 dark:bg-slate-900 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`text-[9px] font-bold uppercase tracking-wider border px-1.5 py-0.5 rounded ${getPriorityBadge(task.priority)}`}>
                            {task.priority}
                          </span>
                          {task.is_overdue && (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                              <AlertCircle className="h-3 w-3" /> Overdue
                            </span>
                          )}
                        </div>

                        <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-tight">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {task.description}
                          </p>
                        )}
                        <p className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 mt-2 truncate">
                          Event: {task.event_name}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                        <div className="flex items-center gap-1.5 truncate max-w-[130px]">
                          <img
                            src={task.assigned_to_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${task.assigned_to_name}`}
                            alt={task.assigned_to_name}
                            className="h-5 w-5 rounded-full object-cover"
                          />
                          <span className="truncate">{task.assigned_to_name}</span>
                        </div>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {task.deadline}
                        </span>
                      </div>

                      {/* Quick Move Action Buttons */}
                      <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 text-[10px]">
                        {col.id !== 'todo' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'todo')}
                            className="text-slate-400 hover:text-slate-600"
                            title="Move to To Do"
                          >
                            ← To Do
                          </button>
                        )}
                        {col.id !== 'in_progress' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'in_progress')}
                            className="text-brand-600 hover:underline font-semibold"
                            title="Move to In Progress"
                          >
                            In Progress
                          </button>
                        )}
                        {col.id !== 'under_review' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'under_review')}
                            className="text-amber-600 hover:underline font-semibold"
                            title="Move to Under Review"
                          >
                            Review
                          </button>
                        )}
                        {col.id !== 'completed' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'completed')}
                            className="text-emerald-600 hover:underline font-semibold"
                            title="Mark Completed"
                          >
                            Done ✓
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Assign Task</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="e.g. Conduct Stage Microphones Soundcheck"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Details and expected deliverables..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Event</label>
                  <select
                    value={newTask.event_id}
                    onChange={(e) => setNewTask({ ...newTask, event_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Assign Staff</label>
                  <select
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {staffList.map((st) => (
                      <option key={st.user_id} value={st.user_id}>{st.name} ({st.department})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-500 shadow-md shadow-brand-500/30"
                >
                  Create & Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

