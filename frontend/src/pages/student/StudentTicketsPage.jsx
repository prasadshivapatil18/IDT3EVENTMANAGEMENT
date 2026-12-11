import React, { useState, useEffect } from 'react';
import { Ticket, Calendar, MapPin, Download, QrCode, Sparkles, Printer } from 'lucide-react';
import { registrationsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StudentTicketsPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toastError } = useToast();

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const res = await registrationsApi.getMy();
        setTickets(res.data?.filter((r) => r.status === 'confirmed') || []);
      } catch (err) {
        console.error(err);
        toastError('Failed to load tickets');
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            My Event Passes & QR Tickets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Present these passes at campus entry gates for automated QR check-in
          </p>
        </div>

        {tickets.length > 0 && (
          <button
            onClick={handlePrint}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="h-4 w-4" />
            <span>Print All Passes</span>
          </button>
        )}
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center dark:border-slate-800 dark:bg-slate-900">
          <Ticket className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-900 dark:text-white">No Tickets in Wallet</h3>
          <p className="text-xs text-slate-400 mt-1">Browse campus events and register to receive your QR badge.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-md overflow-hidden flex flex-col justify-between"
            >
              {/* Ticket Top Header */}
              <div className="bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 p-5 text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full">
                    Official Student Entry Pass
                  </span>
                  <h3 className="font-extrabold text-base mt-1.5 line-clamp-1">{t.event_name}</h3>
                </div>
                <div className="h-10 w-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold">
                  <Ticket className="h-5 w-5" />
                </div>
              </div>

              {/* Ticket Middle Body with QR Code */}
              <div className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 flex-1">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Participant</span>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{t.participant_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Student ID / Dept</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{t.student_id} • {t.department}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Date & Venue</span>
                    <p className="font-medium text-slate-700 dark:text-slate-300">{t.event_start_date} • {t.event_venue}</p>
                  </div>
                  <div className="pt-1">
                    <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 dark:bg-brand-950 px-2.5 py-1 rounded-lg">
                      {t.ticket_code}
                    </span>
                  </div>
                </div>

                {/* QR Code image */}
                <div className="flex-shrink-0 text-center">
                  <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-inner">
                    <img src={t.qr_code_base64} alt="QR Code Pass" className="w-32 h-32" />
                  </div>
                  <span className="text-[10px] font-medium text-slate-400 mt-1 block">Scan at Gate</span>
                </div>
              </div>

              {/* Ticket Bottom Actions */}
              <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                  ✓ Confirmed Registration
                </span>
                <a
                  href={t.qr_code_base64}
                  download={`Ticket_${t.ticket_code}.png`}
                  className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-500 transition-colors flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Pass</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

