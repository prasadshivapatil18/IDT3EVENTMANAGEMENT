import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle session expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token only if on a protected route
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register' && currentPath !== '/') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);

// ----------------- Auth API -----------------
export const authApi = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  getMe: () => api.get('/api/auth/me'),
  updateProfile: (profileData) => api.put('/api/auth/me', profileData),
  changePassword: (passwords) => api.post('/api/auth/change-password', passwords),
  forgotPassword: (email) => api.post('/api/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/api/auth/reset-password', payload),
};

// ----------------- Events API -----------------
export const eventsApi = {
  list: (params) => api.get('/api/events', { params }),
  listPublic: (params) => api.get('/api/events/published', { params }),
  get: (id) => api.get(`/api/events/${id}`),
  create: (eventData) => api.post('/api/events', eventData),
  update: (id, eventData) => api.put(`/api/events/${id}`, eventData),
  updateStatus: (id, status, rejectionReason) =>
    api.patch(`/api/events/${id}/status`, { status, rejection_reason: rejectionReason }),
  duplicate: (id) => api.post(`/api/events/${id}/duplicate`),
  delete: (id) => api.delete(`/api/events/${id}`),
};

// ----------------- Staff API -----------------
export const staffApi = {
  list: (params) => api.get('/api/staff', { params }),
  get: (userId) => api.get(`/api/staff/${userId}`),
  recommend: (payload) => api.post('/api/staff/recommend', payload),
  allocate: (allocationData) => api.post('/api/staff/allocate', allocationData),
  removeAllocation: (allocationId) => api.delete(`/api/staff/allocate/${allocationId}`),
  getMyTimetable: () => api.get('/api/staff/my/timetable'),
};

// ----------------- Tasks API -----------------
export const tasksApi = {
  list: (params) => api.get('/api/tasks', { params }),
  create: (taskData) => api.post('/api/tasks', taskData),
  update: (id, taskData) => api.put(`/api/tasks/${id}`, taskData),
  updateStatus: (id, status, percentage) =>
    api.patch(`/api/tasks/${id}/status`, { status, completion_percentage: percentage }),
  delete: (id) => api.delete(`/api/tasks/${id}`),
};

// ----------------- Registrations API -----------------
export const registrationsApi = {
  register: (regData) => api.post('/api/registrations', regData),
  getMy: () => api.get('/api/registrations/my'),
  get: (id) => api.get(`/api/registrations/${id}`),
  cancel: (id) => api.post(`/api/registrations/${id}/cancel`),
  getEventRegistrations: (eventId) => api.get(`/api/registrations/event/${eventId}`),
};

// ----------------- Attendance API -----------------
export const attendanceApi = {
  scanVerify: (ticketCode, eventId) =>
    api.post('/api/attendance/scan-verify', { ticket_code: ticketCode, event_id: eventId }),
  manualMark: (registrationId, eventId, status) =>
    api.post('/api/attendance/manual', { registration_id: registrationId, event_id: eventId, status }),
  getEventStats: (eventId) => api.get(`/api/attendance/event/${eventId}`),
};

// ----------------- Budget API -----------------
export const budgetApi = {
  getSummary: (eventId) => api.get(`/api/budget/event/${eventId}`),
  addExpense: (expenseData) => api.post('/api/budget/expenses', expenseData),
  deleteExpense: (id) => api.delete(`/api/budget/expenses/${id}`),
};

// ----------------- Scheduling & Calendar API -----------------
export const schedulingApi = {
  getCalendarEvents: (params) => api.get('/api/scheduling/calendar-events', { params }),
  checkConflict: (payload) => api.post('/api/scheduling/check-conflict', payload),
};

// ----------------- Notifications API -----------------
export const notificationsApi = {
  list: () => api.get('/api/notifications'),
  getUnreadCount: () => api.get('/api/notifications/unread-count'),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`),
  markAllRead: () => api.post('/api/notifications/read-all'),
};

// ----------------- Communications API -----------------
export const communicationsApi = {
  getEventAnnouncements: (eventId) => api.get(`/api/communications/event/${eventId}`),
  createAnnouncement: (data) => api.post('/api/communications', data),
  addComment: (data) => api.post('/api/communications/comment', data),
};

// ----------------- Feedback API -----------------
export const feedbackApi = {
  submit: (data) => api.post('/api/feedback', data),
  getEventStats: (eventId) => api.get(`/api/feedback/event/${eventId}`),
};

// ----------------- Analytics & Reports API -----------------
export const analyticsApi = {
  getDashboardStats: () => api.get('/api/analytics/dashboard-stats'),
};

export const reportsApi = {
  getEventsCsvUrl: () => `${API_BASE_URL}/api/reports/events/csv`,
  getEventsPdfUrl: () => `${API_BASE_URL}/api/reports/events/pdf`,
  getAttendanceCsvUrl: (eventId) => `${API_BASE_URL}/api/reports/attendance/${eventId}/csv`,
  downloadEventsCsv: () => api.get('/api/reports/events/csv', { responseType: 'blob' }),
  downloadEventsPdf: () => api.get('/api/reports/events/pdf', { responseType: 'blob' }),
  downloadAttendanceCsv: (eventId) => api.get(`/api/reports/attendance/${eventId}/csv`, { responseType: 'blob' }),
};

// ----------------- User & Settings API -----------------
export const usersApi = {
  list: (params) => api.get('/api/users', { params }),
  toggleStatus: (userId, isActive) => api.patch(`/api/users/${userId}/status?is_active=${isActive}`),
  updateRole: (userId, role) => api.patch(`/api/users/${userId}/role?role=${role}`),
};

export const settingsApi = {
  get: () => api.get('/api/settings'),
  update: (data) => api.put('/api/settings', data),
  getVenues: () => api.get('/api/settings/venues'),
  addVenue: (data) => api.post('/api/settings/venues', data),
  getDepartments: () => api.get('/api/settings/departments'),
};

export default api;

