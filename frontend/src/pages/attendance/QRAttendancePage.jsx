import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  QrCode, Search, CheckCircle2, AlertCircle, Camera, 
  Users, Check, X, Download, Clock, UserCheck, RefreshCw 
} from 'lucide-react';
import { attendanceApi, eventsApi, reportsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function QRAttendancePage() {
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('event') || '';

  const { user, isStaff, isCoordinator, isSuperAdmin } = useAuth();
  const { toastSuccess, toastError, toastWarning } = useToast();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Manual ticket code input
  const [inputCode, setInputCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  // Camera scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef(null);

  // Search attendees table
  const [searchAttendee, setSearchAttendee] = useState('');

  // Load events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await eventsApi.list({ status: 'all' });
        const evs = res.data || [];
        setEvents(evs);
        if (!selectedEventId && evs.length > 0) {
          setSelectedEventId(evs[0].id);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchEvents();
  }, []);

  // Load attendance stats when event selected
  const fetchAttendanceStats = async () => {
    if (!selectedEventId) return;
    setLoading(true);
    try {
      const res = await attendanceApi.getEventStats(selectedEventId);
      setStats(res.data);
    } catch (err) {
      console.error(err);
      toastError('Could not load attendance records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceStats();
  }, [selectedEventId]);

  // Handle Camera Scanner initialization
  useEffect(() => {
    let scanner = null;
    if (cameraActive) {
      scanner = new Html5QrcodeScanner(
        'reader',
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );

      scanner.render(
        (decodedText) => {
          handleVerifyTicket(decodedText);
          setCameraActive(false);
          scanner.clear();
        },
        (error) => {
          // ignore frames without QR
        }
      );
      scannerRef.current = scanner;
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, [cameraActive, selectedEventId]);

  const handleVerifyTicket = async (ticketCode) => {
    if (!ticketCode || !ticketCode.trim()) return;
    setIsVerifying(true);
    try {
      const res = await attendanceApi.scanVerify(ticketCode.trim(), selectedEventId || undefined);
      setScanResult(res.data);
      if (res.data.success) {
        toastSuccess(res.data.message);
      } else {
        toastWarning(res.data.message);
      }
      setInputCode('');
      fetchAttendanceStats();
    } catch (err) {
      toastError(err.response?.data?.detail || 'Verification failed. Invalid or unrecognized ticket.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleManualToggle = async (registrationId, currentStatus) => {
    const newStatus = currentStatus === 'present' ? 'absent' : 'present';
    try {
      await attendanceApi.manualMark(registrationId, selectedEventId, newStatus);
      toastSuccess(`Marked attendee as ${newStatus}`);
      fetchAttendanceStats();
    } catch (err) {
      toastError('Failed to update attendance');
    }
  };

  const handleExportCsv = async () => {
    if (!selectedEventId) return;
    try {
      toastSuccess('Downloading attendance CSV...');
      const res = await reportsApi.downloadAttendanceCsv(selectedEventId);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance_report_${selectedEventId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toastError('Failed to download CSV');
    }
  };

  const filteredRecords = (stats?.records || []).filter((r) => {
    if (!searchAttendee.trim()) return true;
    const q = searchAttendee.toLowerCase();
    return (
      r.participant_name.toLowerCase().includes(q) ||
      r.student_id.toLowerCase().includes(q) ||
      r.ticket_code.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            QR Code Attendance & Check-in Desk
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Instant camera and code scanning with automated duplicate prevention and reporting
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

          <button
            onClick={handleExportCsv}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 flex items-center gap-1.5 shadow-sm"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Registrations</span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {stats?.total_registrations || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Present (Checked In)</span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {stats?.present_count || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Absent / Pending</span>
          <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
            {stats?.absent_count || 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Turnout Percentage</span>
          <p className="text-2xl font-extrabold text-brand-600 dark:text-brand-400 mt-1">
            {stats?.attendance_percentage || 0}%
          </p>
        </div>
      </div>

      {/* Scanner & Manual Verification Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Verification Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Verify Participant Entry</h3>
              <button
                onClick={() => setCameraActive(!cameraActive)}
                className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  cameraActive
                    ? 'bg-rose-50 border-rose-300 text-rose-700 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-300'
                    : 'bg-brand-50 border-brand-200 text-brand-700 dark:bg-brand-950 dark:border-brand-800 dark:text-brand-300'
                }`}
              >
                <Camera className="h-4 w-4" />
                <span>{cameraActive ? 'Close Camera' : 'Open Camera'}</span>
              </button>
            </div>

            {/* Video container for html5-qrcode */}
            {cameraActive && (
              <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="reader" className="w-full" />
              </div>
            )}

            {/* Manual Code Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerifyTicket(inputCode);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ticket Code or Scanned QR String
                </label>
                <input
                  type="text"
                  required
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="e.g. NX-HCK-9400B or paste QR string"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white hover:bg-brand-500 shadow-md shadow-brand-500/25 transition-all flex items-center justify-center gap-1.5"
              >
                <QrCode className="h-4 w-4" />
                <span>{isVerifying ? 'Verifying...' : 'Verify & Check In'}</span>
              </button>
            </form>
          </div>

          {/* Verification Result Feedback Card */}
          {scanResult && (
            <div className={`mt-5 p-4 rounded-2xl border text-xs animate-in zoom-in-95 duration-150 ${
              scanResult.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-100'
                : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100'
            }`}>
              <div className="flex items-center gap-2 mb-1.5 font-bold">
                {scanResult.success ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                )}
                <span>{scanResult.message}</span>
              </div>
              {scanResult.participant && (
                <div className="text-[11px] space-y-0.5 mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                  <p><span className="font-semibold">Name:</span> {scanResult.participant.name}</p>
                  <p><span className="font-semibold">ID:</span> {scanResult.participant.student_id}</p>
                  <p><span className="font-semibold">Department:</span> {scanResult.participant.department}</p>
                  <p><span className="font-semibold">Ticket:</span> {scanResult.participant.ticket_code}</p>
                  {scanResult.participant.check_in_time && (
                    <p><span className="font-semibold">Checked In:</span> {scanResult.participant.check_in_time}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Attendees Checklist Table */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Live Attendees Roster</h3>
              <p className="text-xs text-slate-400">Click toggle button to manually mark presence</p>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchAttendee}
                onChange={(e) => setSearchAttendee(e.target.value)}
                placeholder="Search attendee by name..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 sticky top-0">
                <tr>
                  <th className="p-3">Ticket</th>
                  <th className="p-3">Participant Name</th>
                  <th className="p-3">Student ID</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Check-in Time</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-bold text-brand-600">{rec.ticket_code}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{rec.participant_name}</td>
                    <td className="p-3">{rec.student_id}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        rec.status === 'present'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-slate-400">
                      {rec.check_in_time ? new Date(rec.check_in_time).toLocaleTimeString() : '—'}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleManualToggle(rec.registration_id, rec.status)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          rec.status === 'present'
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {rec.status === 'present' ? 'Undo' : 'Check In'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

