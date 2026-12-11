import React, { useState, useEffect } from 'react';
import { 
  DollarSign, Plus, Trash2, TrendingUp, PieChart as PieIcon, 
  Calendar, CheckCircle2, AlertTriangle, ArrowUpRight, X 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, Tooltip, Legend 
} from 'recharts';
import { budgetApi, eventsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function BudgetManagementPage() {
  const { user, isCoordinator, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError } = useToast();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // New Expense Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: 'Logistics',
    description: '',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
  });

  const fetchEvents = async () => {
    try {
      const res = await eventsApi.list({ status: 'all' });
      const evs = res.data || [];
      setEvents(evs);
      if (evs.length > 0 && !selectedEventId) {
        setSelectedEventId(evs[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBudgetSummary = async () => {
    if (!selectedEventId) return;
    setLoading(true);
    try {
      const res = await budgetApi.getSummary(selectedEventId);
      setSummary(res.data);
    } catch (err) {
      console.error(err);
      toastError('Could not load budget data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchBudgetSummary();
  }, [selectedEventId]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await budgetApi.addExpense({
        event_id: selectedEventId,
        title: newExpense.title,
        category: newExpense.category,
        description: newExpense.description,
        amount: parseFloat(newExpense.amount),
        expense_date: newExpense.expense_date,
      });
      toastSuccess('Expense added to ledger');
      setShowAddModal(false);
      setNewExpense({
        title: '',
        category: 'Logistics',
        description: '',
        amount: '',
        expense_date: new Date().toISOString().split('T')[0],
      });
      fetchBudgetSummary();
    } catch (err) {
      toastError('Failed to record expense');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense entry?')) return;
    try {
      await budgetApi.deleteExpense(id);
      toastSuccess('Expense entry removed');
      fetchBudgetSummary();
    } catch (err) {
      toastError('Could not delete expense');
    }
  };

  const categoryColors = ['#4f46e5', '#7c3aed', '#ec4899', '#10b981', '#f59e0b', '#06b6d4'];

  const categories = ['Logistics', 'Marketing', 'Catering', 'Equipment', 'Prizes', 'Honorarium', 'Miscellaneous'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Event Budget & Financial Ledger
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor allocated event funds, track actual line-item expenses and category distributions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 font-semibold shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>

          {(isCoordinator || isSuperAdmin) && (
            <button
              onClick={() => setShowAddModal(true)}
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Record Expense</span>
            </button>
          )}
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Allocated Budget</span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            ${(summary?.estimated_budget || 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Approved ceiling</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Actual Expenses</span>
          <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
            ${(summary?.actual_expenses || 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Recorded in ledger</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Remaining Balance</span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            ${(summary?.remaining_budget || 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Uncommitted funds</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Budget Utilization</span>
          <p className="text-2xl font-extrabold text-brand-600 dark:text-brand-400 mt-1">
            {summary?.utilization_percentage || 0}%
          </p>
          <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full ${
                (summary?.utilization_percentage || 0) > 90 ? 'bg-rose-500' : 'bg-brand-500'
              }`}
              style={{ width: `${Math.min(100, summary?.utilization_percentage || 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Visual Charts & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Chart */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">Expenses by Category</h3>
          <p className="text-xs text-slate-400 mb-4">Financial distribution breakdown</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.category_breakdown || []}>
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="spent" name="Spent ($)" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line-item Expenses Table */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Line-Item Expenses</h3>
              <span className="text-xs text-slate-400">{summary?.expenses?.length || 0} entries</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {(summary?.expenses || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No expenses recorded for this event yet.</p>
              ) : (
                summary?.expenses?.map((exp) => (
                  <div key={exp.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300">
                          {exp.category}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-white">{exp.title}</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{exp.expense_date} {exp.description && `• ${exp.description}`}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-900 dark:text-white">${exp.amount.toLocaleString()}</span>
                      {(isCoordinator || isSuperAdmin) && (
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Record Line-Item Expense</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  placeholder="e.g. Stage Sound Rig Rental"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Amount ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    placeholder="e.g. 1500.00"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={newExpense.expense_date}
                  onChange={(e) => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description / Vendor Notes</label>
                <textarea
                  rows={2}
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  placeholder="Receipt number, vendor details..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-500 shadow-md shadow-brand-500/30"
                >
                  Commit Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

