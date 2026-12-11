import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, Calendar, Users, QrCode, Shield, CheckCircle2, 
  ArrowRight, Clock, MapPin, Award, ChevronRight, Star, 
  Phone, Mail, Globe, Zap, BarChart3, HelpCircle 
} from 'lucide-react';
import { eventsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const { isAuthenticated, user, demoLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPublicEvents = async () => {
      try {
        const res = await eventsApi.listPublic({ limit: 6 });
        setEvents(res.data || []);
      } catch (err) {
        console.error('Failed to load events for landing page', err);
      } finally {
        setLoadingEvents(false);
      }
    };
    fetchPublicEvents();
  }, []);

  const handleQuickDemo = async (role) => {
    try {
      await demoLogin(role);
      if (role === 'super_admin') navigate('/admin/dashboard');
      else if (role === 'coordinator') navigate('/coordinator/dashboard');
      else if (role === 'staff') navigate('/staff/dashboard');
      else navigate('/student/dashboard');
    } catch (err) {
      navigate('/login');
    }
  };

  const categories = [
    { name: 'Hackathons', desc: 'Intensive coding sprints & building sessions', icon: Zap, count: '3 Active' },
    { name: 'Technical Summits', desc: 'Quantum, AI & cloud keynote conferences', icon: Globe, count: '5 Scheduled' },
    { name: 'Cultural Fests', desc: 'Carnivals, concerts, music & theatrical arts', icon: Sparkles, count: '4 Upcoming' },
    { name: 'Athletics & Sports', desc: 'Tournaments, track & field championships', icon: Award, count: '2 Open' },
    { name: 'Workshops & Labs', desc: 'Hands-on robotics, microcontrollers & tools', icon: BarChart3, count: '6 Sessions' },
    { name: 'Career Expos', desc: 'Recruiting summits & top employer interviews', icon: Users, count: 'Annual' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-500 shadow-md shadow-brand-500/20 text-white flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
              Nex<span className="text-brand-600 dark:text-brand-400">Event</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#events" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">Events</a>
            <a href="#categories" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">Categories</a>
            <a href="#features" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">How It Works</a>
            <a href="#contact" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">Contact</a>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={
                  user?.role === 'super_admin' ? '/admin/dashboard' :
                  user?.role === 'coordinator' ? '/coordinator/dashboard' :
                  user?.role === 'staff' ? '/staff/dashboard' : '/student/dashboard'
                }
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-500 transition-all shadow-brand-500/25 flex items-center gap-1.5"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-500 transition-all shadow-brand-500/25"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.100),theme(colors.slate.50))] dark:bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.950/40),theme(colors.slate.950))] opacity-60" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300 mb-6 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Next-Generation Collegiate Event Management & Staffing</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-[1.15]">
            Simplify Campus Events. <br />
            <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-500 bg-clip-text text-transparent">
              Empower Every Role.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            The unified platform designed for universities to orchestrate institutional events, intelligently match staff responsibilities, track real-time budgets, and verify student attendance with instant QR ticketing.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-500 hover:shadow-brand-500/40 transition-all flex items-center gap-2"
            >
              <span>Explore Platform</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#demo-credentials"
              className="rounded-xl border border-slate-300 bg-white/80 px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              One-Click Role Demos
            </a>
          </div>

          {/* Key Metrics Counter Strip */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 backdrop-blur-sm">
              <p className="text-3xl font-extrabold text-brand-600 dark:text-brand-400">100%</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Python FastAPI Backend</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 backdrop-blur-sm">
              <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">4 Roles</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Dedicated Dashboards</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 backdrop-blur-sm">
              <p className="text-3xl font-extrabold text-violet-600 dark:text-violet-400">Instant</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">QR Code Check-in</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 backdrop-blur-sm">
              <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">0 Clashes</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Conflict Detection Engine</p>
            </div>
          </div>
        </div>
      </section>

      {/* One-Click Role Demos Section */}
      <section id="demo-credentials" className="py-12 bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Instant Academic Demonstration
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              Test Any Role with One Click
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              Select any role below to automatically authenticate and preview that role's specialized workspace:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => handleQuickDemo('super_admin')}
              className="group cursor-pointer rounded-2xl border border-rose-200 bg-rose-50/40 p-5 hover:bg-rose-50 hover:border-rose-300 dark:border-rose-900/40 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">👑</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 px-2 py-0.5 rounded-full">
                  Super Admin
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mt-3 group-hover:text-rose-600 transition-colors">
                Dr. Eleanor Vance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Full institutional control, approvals, analytics & PDF/CSV reporting.
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-rose-600 dark:text-rose-400 gap-1">
                <span>Launch Admin Console</span>
                <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            <div
              onClick={() => handleQuickDemo('coordinator')}
              className="group cursor-pointer rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 hover:bg-indigo-50 hover:border-indigo-300 dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">🎯</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                  Coordinator
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mt-3 group-hover:text-indigo-600 transition-colors">
                Prof. Marcus Thorne
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Create events, run AI staff recommendations, manage tasks & budgets.
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 gap-1">
                <span>Launch Coordinator Hub</span>
                <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            <div
              onClick={() => handleQuickDemo('staff')}
              className="group cursor-pointer rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 hover:bg-emerald-50 hover:border-emerald-300 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">⚡</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                  Staff / Volunteer
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mt-3 group-hover:text-emerald-600 transition-colors">
                David Miller
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Personalized shift timetables, QR scanner desk & Kanban progress.
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 gap-1">
                <span>Launch Staff Portal</span>
                <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            <div
              onClick={() => handleQuickDemo('student')}
              className="group cursor-pointer rounded-2xl border border-amber-200 bg-amber-50/40 p-5 hover:bg-amber-50 hover:border-amber-300 dark:border-amber-900/40 dark:bg-amber-950/20 dark:hover:bg-amber-950/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">🎓</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 px-2 py-0.5 rounded-full">
                  Student
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mt-3 group-hover:text-amber-600 transition-colors">
                Liam Anderson
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Discover campus happenings, 1-click register & download QR pass.
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-amber-600 dark:text-amber-400 gap-1">
                <span>Launch Student Portal</span>
                <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section id="events" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Happening Soon on Campus
              </span>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                Featured Upcoming Events
              </h2>
            </div>
            <Link
              to="/events"
              className="mt-4 sm:mt-0 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 flex items-center gap-1"
            >
              <span>View all events</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingEvents ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm hover:shadow-xl hover:border-brand-200 dark:border-slate-800 dark:bg-slate-900 transition-all duration-300"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={ev.banner_url}
                      alt={ev.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="rounded-full bg-slate-900/80 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-white uppercase tracking-wider">
                        {ev.category}
                      </span>
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <span className="rounded-lg bg-emerald-500/90 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-white">
                        {ev.available_seats} seats left
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-brand-600" />
                          {ev.start_date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-brand-600" />
                          {ev.start_time}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-600 transition-colors">
                        {ev.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                        {ev.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{ev.venue}</span>
                      </div>
                      <Link
                        to={`/events/${ev.id}`}
                        className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-brand-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-brand-600 transition-colors"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Categories Grid */}
      <section id="categories" className="py-20 bg-slate-100/60 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Broad Variety
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Event Categories
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              From high-octane 36-hour hackathons to annual arts carnivals and keynote scientific conferences.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:shadow-md dark:border-slate-800 dark:bg-slate-900 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-12 w-12 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-400">{cat.count}</span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-4">{cat.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{cat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features & Benefits */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Built for Scale
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Engineered with Precision
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-2xl border border-slate-200 p-8 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 flex items-center justify-center mb-6">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">Smart Staff Allocation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Python algorithms match required skills, department affinity, and existing assignments while flagging overburdened staff and preventing schedule clashes.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-8 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <div className="h-12 w-12 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400 flex items-center justify-center mb-6">
                <QrCode className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">QR Code Attendance</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Every confirmed student registration generates a verifiable QR pass. Volunteer staff can scan tickets with any device camera to check attendees in under a second.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-8 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center mb-6">
                <BarChart3 className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">Conflict Engine & Budgets</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Guarantees zero overlapping venue bookings, tracks line-item event expenses versus allocated funds, and exports comprehensive official PDF summaries.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-100/60 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Workflow
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              How NexEvent Operates
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 dark:text-slate-800">01</span>
              <h4 className="font-bold text-base text-slate-900 dark:text-white">Create & Schedule</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Coordinators draft events and select campus venues. Python conflict engine validates zero double-booking.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 dark:text-slate-800">02</span>
              <h4 className="font-bold text-base text-slate-900 dark:text-white">Allocate Staff</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Intelligent recommendation algorithm ranks available staff by skill matching and workload balance.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 dark:text-slate-800">03</span>
              <h4 className="font-bold text-base text-slate-900 dark:text-white">Register & QR Tickets</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Students discover upcoming events, check seat availability, and receive tamper-proof QR tickets.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <span className="absolute top-4 right-4 text-2xl font-black text-slate-200 dark:text-slate-800">04</span>
              <h4 className="font-bold text-base text-slate-900 dark:text-white">Execute & Analyze</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Staff scan check-in passes, coordinators track Kanban tasks, and Super Admins export official reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Feedback & Validation
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Endorsed by Faculty & Students
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex text-amber-400 gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
                "Scheduling our 36-hour hackathon used to cause immense headaches with lab bookings. The automated conflict detection saved us from booking overlapping workshops."
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=128&q=80" alt="Coord" className="h-9 w-9 rounded-full object-cover" />
                <div>
                  <h5 className="font-bold text-xs text-slate-900 dark:text-white">Prof. Marcus Thorne</h5>
                  <p className="text-[11px] text-slate-400">Event Coordinator, Dept of CSE</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex text-amber-400 gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
                "The personalized timetable on my phone made my shift responsibilities crystal clear. Scanning QR tickets at the auditorium entrance took under 2 seconds per student!"
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=128&q=80" alt="Staff" className="h-9 w-9 rounded-full object-cover" />
                <div>
                  <h5 className="font-bold text-xs text-slate-900 dark:text-white">David Miller</h5>
                  <p className="text-[11px] text-slate-400">Audio/Visual Staff Lead</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex text-amber-400 gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
                "Registered for HackApex in two clicks, and had my entry pass with QR code ready to show on my phone. Campus event discovery is finally modern."
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=LiamAnderson" alt="Student" className="h-9 w-9 rounded-full object-cover" />
                <div>
                  <h5 className="font-bold text-xs text-slate-900 dark:text-white">Liam Anderson</h5>
                  <p className="text-[11px] text-slate-400">Computer Science Student</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                Institutional Support
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
                Have questions regarding event approvals or staffing?
              </h2>
              <p className="text-sm text-slate-300 mt-4 leading-relaxed max-w-lg">
                Our Campus Event Administration Directorate assists coordinators with venue bookings, budget allocation requests, and technological equipment setup.
              </p>

              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <Mail className="h-5 w-5 text-brand-400" />
                  <span>events@apexinstitute.edu</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <Phone className="h-5 w-5 text-brand-400" />
                  <span>+1 (555) 234-5678 (Ext 401)</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <MapPin className="h-5 w-5 text-brand-400" />
                  <span>400 Campus Parkway, Tech Valley, CA 94025</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-800/80 p-8 border border-slate-700 shadow-xl">
              <h3 className="text-xl font-bold mb-4">Send an Inquiry to Campus Admin</h3>
              <form onSubmit={(e) => { e.preventDefault(); alert('Your message has been sent to the Campus Administration desk.'); }} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Morgan"
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">University Email</label>
                  <input
                    type="email"
                    required
                    placeholder="student@campus.edu"
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Message</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe your event coordination question..."
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-500 transition-colors"
                >
                  Submit Inquiry
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-10 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-xs">
              NX
            </div>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
              NexEvent • Institutional Event & Staffing SaaS Platform
            </span>
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Apex Institute of Technology & Science. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

