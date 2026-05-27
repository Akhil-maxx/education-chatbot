import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore.js';
import { BookOpen, Users, Calendar, AlertCircle, FileText, Settings, Database, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const AdminDashboard = () => {
  const { token } = useAuthStore();
  const [stats, setStats] = useState({
    syllabusCount: 0,
    teacherCount: 0,
    subjectCount: 0,
    timetableCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const headers = { 'Authorization': `Bearer ${token}` };

        // Fetch subjects count
        const subRes = await fetch('http://localhost:5000/api/subjects', { headers });
        const subjects = await subRes.json();

        // Fetch teachers count
        const teachRes = await fetch('http://localhost:5000/api/teachers', { headers });
        const teachers = await teachRes.json();

        // Fetch syllabus count
        const sylRes = await fetch('http://localhost:5000/api/syllabus', { headers });
        const syllabus = await sylRes.json();

        // Fetch timetables count
        const timeRes = await fetch('http://localhost:5000/api/timetable', { headers });
        const timetables = await timeRes.json();

        setStats({
          syllabusCount: Array.isArray(syllabus) ? syllabus.length : 0,
          teacherCount: Array.isArray(teachers) ? teachers.length : 0,
          subjectCount: Array.isArray(subjects) ? subjects.length : 0,
          timetableCount: Array.isArray(timetables) ? timetables.length : 0,
        });
      } catch (err) {
        console.error(err);
        setError('Failed to load administrative analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [token]);

  const cards = [
    { title: 'Syllabus Timeline Units', count: stats.syllabusCount, icon: FileText, color: 'bg-blue-500/10 text-blue-500', link: '/upload-excel' },
    { title: 'Registered Teachers', count: stats.teacherCount, icon: Users, color: 'bg-green-500/10 text-green-500', link: '/subject-management' },
    { title: 'Configured Subjects', count: stats.subjectCount, icon: BookOpen, color: 'bg-amber-500/10 text-amber-500', link: '/subject-management' },
    { title: 'Timetable Schedules', count: stats.timetableCount, icon: Calendar, color: 'bg-purple-500/10 text-purple-500', link: '/timetable-management' },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto font-sans">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage school schedules, parse Excel sheets, and configure AI boundaries.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-950/15 border border-red-500/30 flex items-center gap-3 text-red-400 text-xs font-semibold">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Grid Cards Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={idx}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex items-center justify-between hover:shadow-md transition duration-200"
            >
              <div>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                  {c.title}
                </span>
                <span className="text-3xl font-bold text-slate-800 dark:text-white">
                  {loading ? '...' : c.count}
                </span>
              </div>
              <div className={`p-4 rounded-2xl ${c.color} shrink-0`}>
                <Icon size={24} />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Core Quick Management Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Quick Management Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link 
              to="/upload-excel"
              className="p-5 border border-slate-200 dark:border-slate-800 hover:border-green-500 rounded-2xl flex flex-col gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/20 group transition duration-200"
            >
              <span className="font-semibold text-slate-800 dark:text-white group-hover:text-green-500 transition">Upload Excel Syllabus</span>
              <span className="text-xs text-slate-400">Import grade-wise syllabus schedules, topics, content details, and teachers.</span>
            </Link>

            <Link 
              to="/timetable-management"
              className="p-5 border border-slate-200 dark:border-slate-800 hover:border-green-500 rounded-2xl flex flex-col gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/20 group transition duration-200"
            >
              <span className="font-semibold text-slate-800 dark:text-white group-hover:text-green-500 transition">Manage Timetables</span>
              <span className="text-xs text-slate-400">View timetable matrices, period counts, classrooms, and daily hours.</span>
            </Link>

            <Link 
              to="/subject-management"
              className="p-5 border border-slate-200 dark:border-slate-800 hover:border-green-500 rounded-2xl flex flex-col gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/20 group transition duration-200"
            >
              <span className="font-semibold text-slate-800 dark:text-white group-hover:text-green-500 transition">Manage Subjects & Teachers</span>
              <span className="text-xs text-slate-400">Add or edit courses, classroom divisions, and instructor allocations.</span>
            </Link>

            <Link 
              to="/chatbot"
              className="p-5 border border-slate-200 dark:border-slate-800 hover:border-green-500 rounded-2xl flex flex-col gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/20 group transition duration-200"
            >
              <span className="font-semibold text-slate-800 dark:text-white group-hover:text-green-500 transition">Test AI Chatbot</span>
              <span className="text-xs text-slate-400">Simulate questions to verify the strict database RAG lookup works offline or online.</span>
            </Link>
          </div>
        </div>

        {/* System Health Check Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Infrastructure Status</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/35 rounded-2xl">
              <div className="flex items-center gap-3">
                <Database size={18} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Database Connection</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 bg-green-500/10 text-green-500 rounded-md">Connected</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/35 rounded-2xl">
              <div className="flex items-center gap-3">
                <Cpu size={18} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">AI Service (GPT-4o-mini)</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 bg-green-500/10 text-green-500 rounded-md">Active</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/35 rounded-2xl">
              <div className="flex items-center gap-3">
                <Settings size={18} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">RAG Routing Policy</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded-md">Strict Mode</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;
