import React, { useState, useEffect } from 'react';
import { 
  Settings, Building, Users, ShieldCheck, MapPin, 
  Save, Plus, Check, X, ShieldAlert, Sparkles 
} from 'lucide-react';
import { settingsApi, usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function SettingsPage() {
  const { user, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError, toastWarning } = useToast();

  const [activeTab, setActiveTab] = useState('institution'); // 'institution' | 'users' | 'venues'

  // Institution config
  const [instSettings, setInstSettings] = useState({
    institution_name: 'Apex Institute of Technology & Science',
    tagline: 'Excellence in Innovation & Campus Life',
    contact_email: 'events@apexinstitute.edu',
    contact_phone: '+1 (555) 234-5678',
    website: 'https://apexinstitute.edu',
    address: '400 Campus Parkway, Tech Valley',
    default_currency: 'USD',
    timezone: 'UTC',
  });

  // User management
  const [userList, setUserList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  // Venues management
  const [venues, setVenues] = useState([]);
  const [newVenue, setNewVenue] = useState({
    name: '',
    capacity: 200,
    location: '',
    amenities: 'Projector, AC, Wi-Fi',
  });

  const [loading, setLoading] = useState(true);

  const fetchSettingsData = async () => {
    try {
      const [instRes, venuesRes] = await Promise.all([
        settingsApi.get(),
        settingsApi.getVenues()
      ]);
      if (instRes.data) setInstSettings(instRes.data);
      if (venuesRes.data) setVenues(venuesRes.data);

      if (isSuperAdmin) {
        const usersRes = await usersApi.list();
        setUserList(usersRes.data || []);
      }
    } catch (err) {
      console.error(err);
      toastError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, []);

  const handleSaveInstitution = async (e) => {
    e.preventDefault();
    try {
      await settingsApi.update(instSettings);
      toastSuccess('Institution settings saved successfully');
    } catch (err) {
      toastError('Failed to update institution settings');
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    try {
      await usersApi.toggleStatus(userId, !currentStatus);
      toastSuccess(`Account ${!currentStatus ? 'activated' : 'deactivated'}`);
      const usersRes = await usersApi.list();
      setUserList(usersRes.data || []);
    } catch (err) {
      toastError(err.response?.data?.detail || 'Could not update user status');
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      await usersApi.updateRole(userId, newRole);
      toastSuccess(`Role changed to ${newRole}`);
      const usersRes = await usersApi.list();
      setUserList(usersRes.data || []);
    } catch (err) {
      toastError('Failed to update user role');
    }
  };

  const handleAddVenue = async (e) => {
    e.preventDefault();
    try {
      await settingsApi.addVenue({
        ...newVenue,
        capacity: parseInt(newVenue.capacity, 10),
        amenities: newVenue.amenities ? newVenue.amenities.split(',').map((s) => s.trim()) : [],
      });
      toastSuccess('New institutional venue added');
      setNewVenue({ name: '', capacity: 200, location: '', amenities: 'Projector, AC, Wi-Fi' });
      const venuesRes = await settingsApi.getVenues();
      setVenues(venuesRes.data || []);
    } catch (err) {
      toastError('Failed to add venue');
    }
  };

  const filteredUsers = userList.filter((u) => {
    const matchesSearch =
      !userSearch.trim() ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Platform Configuration & Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure institutional metadata, campus venues, user permissions, and access controls
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('institution')}
          className={`px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'institution'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          Institution Details
        </button>

        {isSuperAdmin && (
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'users'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            User Accounts & Roles ({userList.length})
          </button>
        )}

        <button
          onClick={() => setActiveTab('venues')}
          className={`px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'venues'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          Campus Venues ({venues.length})
        </button>
      </div>

      {/* Tab 1: Institution Details */}
      {activeTab === 'institution' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 shadow-sm max-w-2xl">
          <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">
            University / Institution Profile
          </h3>
          <p className="text-xs text-slate-400 mb-6">
            Appears on official event passes, QR badges, and generated PDF reports
          </p>

          <form onSubmit={handleSaveInstitution} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Institution Name</label>
              <input
                type="text"
                required
                disabled={!isSuperAdmin}
                value={instSettings.institution_name}
                onChange={(e) => setInstSettings({ ...instSettings, institution_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Motto / Tagline</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={instSettings.tagline}
                onChange={(e) => setInstSettings({ ...instSettings, tagline: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Email</label>
                <input
                  type="email"
                  disabled={!isSuperAdmin}
                  value={instSettings.contact_email}
                  onChange={(e) => setInstSettings({ ...instSettings, contact_email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={instSettings.contact_phone}
                  onChange={(e) => setInstSettings({ ...instSettings, contact_phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Campus Address</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={instSettings.address}
                onChange={(e) => setInstSettings({ ...instSettings, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {isSuperAdmin && (
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand-500/30 hover:bg-brand-500 transition-all flex items-center gap-1.5"
                >
                  <Save className="h-4 w-4" />
                  <span>Save Configuration</span>
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tab 2: Users & Roles */}
      {activeTab === 'users' && isSuperAdmin && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">User Accounts & Roles</h3>
              <p className="text-xs text-slate-400">Super Admin role control and account activation toggle</p>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user..."
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="coordinator">Coordinator</option>
                <option value="staff">Staff</option>
                <option value="student">Student</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-500">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <img src={u.avatar} alt={u.name} className="h-7 w-7 rounded-lg object-cover" />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{u.name}</p>
                          <span className="text-[10px] text-slate-400">{u.student_or_staff_id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="student">Student</option>
                        <option value="staff">Staff</option>
                        <option value="coordinator">Coordinator</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    </td>
                    <td className="p-3 text-slate-500">{u.department || 'General'}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        u.is_active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                          u.is_active
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Venues */}
      {activeTab === 'venues' && (
        <div className="space-y-6">
          {isSuperAdmin && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm max-w-xl">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Add Campus Venue</h3>
              <form onSubmit={handleAddVenue} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Venue Name</label>
                  <input
                    type="text"
                    required
                    value={newVenue.name}
                    onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })}
                    placeholder="e.g. Science Complex Lecture Theatre 3"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Capacity</label>
                    <input
                      type="number"
                      required
                      min="10"
                      value={newVenue.capacity}
                      onChange={(e) => setNewVenue({ ...newVenue, capacity: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Campus Location</label>
                    <input
                      type="text"
                      required
                      value={newVenue.location}
                      onChange={(e) => setNewVenue({ ...newVenue, location: e.target.value })}
                      placeholder="Block C 3rd Floor"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Amenities (Comma separated)</label>
                  <input
                    type="text"
                    value={newVenue.amenities}
                    onChange={(e) => setNewVenue({ ...newVenue, amenities: e.target.value })}
                    placeholder="Audio Rig, Dual Screens, Wi-Fi"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
                >
                  Register Venue
                </button>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {venues.map((v) => (
              <div key={v.id} className="p-5 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{v.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">{v.location}</p>
                  <p className="text-xs font-semibold text-brand-600 mt-2">Capacity: {v.capacity} persons</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(v.amenities || []).map((am, i) => (
                      <span key={i} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                        {am}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

