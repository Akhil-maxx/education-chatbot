import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore.js';
import { Calendar, Trash2, ShieldAlert, Plus, AlertCircle, Loader } from 'lucide-react';
import { motion } from 'framer-motion';

const TimetableManagement = () => {
  const { token, user } = useAuthStore();
  const [selectedGrade, setSelectedGrade] = useState('Grade VI');
  const [timetableData, setTimetableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const grades = ['Grade VI', 'Grade VII', 'Grade VIII', 'Grade IX', 'Grade X'];
  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const fetchTimetable = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5000/api/timetable/${selectedGrade}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setTimetableData(data);
      } else {
        throw new Error(data.message || 'Error fetching timetable');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, [selectedGrade, token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this day\'s schedule?')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/timetable/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        fetchTimetable();
      } else {
        const data = await response.json();
        alert(data.message || 'Delete failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Organize timetables by day mapping for easy lookup
  const getPeriodsForDay = (day) => {
    const dayData = timetableData.find((t) => t.day.toLowerCase() === day.toLowerCase());
    return dayData ? dayData.periods : [];
  };

  const getDayDocId = (day) => {
    const dayData = timetableData.find((t) => t.day.toLowerCase() === day.toLowerCase());
    return dayData ? dayData._id : null;
  };

  // Color mapping utility for cards
  const getSubjectColor = (subj) => {
    const s = subj.toLowerCase();
    if (s.includes('english')) return 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400';
    if (s.includes('math')) return 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400';
    if (s.includes('science')) return 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400';
    if (s.includes('social') || s.includes('history')) return 'bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400';
    if (s.includes('hindi') || s.includes('telugu')) return 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400';
    return 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-350';
  };

  return (
    <div className="p-8 max-w-6xl mx-auto font-sans">
      
      {/* Header Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Calendar className="text-green-500" size={28} />
            Class Schedule
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">View and audit daily lecture hours and assigned subject teachers.</p>
        </div>

        <div className="flex gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/50 dark:border-slate-800">
          {grades.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGrade(g)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                selectedGrade === g
                  ? 'bg-green-500 text-white shadow-md'
                  : 'text-slate-650 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader className="animate-spin text-green-500 mb-2" size={32} />
          <span className="text-xs font-semibold">Loading scheduling matrix...</span>
        </div>
      ) : timetableData.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <ShieldAlert className="mx-auto text-slate-300 dark:text-slate-700 mb-4" size={48} />
          <h3 className="font-bold text-slate-800 dark:text-white mb-1">No Timetable Uploaded</h3>
          <p className="text-xs text-slate-450 mb-6">There is no class schedule populated for {selectedGrade} yet.</p>
          {user?.role === 'admin' && (
            <Link
              to="/upload-excel"
              className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-2.5 px-5 rounded-xl text-xs shadow-md shadow-green-500/10 transition"
            >
              <Plus size={16} />
              Upload Timetable Spreadsheet
            </Link>
          )}
        </div>
      ) : (
        /* Timetable Layout */
        <div className="space-y-6">
          {weekDays.map((day) => {
            const periods = getPeriodsForDay(day);
            const docId = getDayDocId(day);
            
            return (
              <div 
                key={day}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-850 dark:text-slate-200">{day}</h3>
                  {user?.role === 'admin' && docId && (
                    <button
                      onClick={() => handleDelete(docId)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition"
                      title="Clear day timetable"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                {periods.length === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-400 italic">No periods assigned</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {periods.map((p, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border flex flex-col justify-between transition hover:shadow-sm ${getSubjectColor(p.subject)}`}
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                            Period {p.periodNumber}
                          </span>
                          <span className="font-bold text-sm block mt-1 tracking-tight leading-tight">
                            {p.subject}
                          </span>
                        </div>
                        <div className="mt-4 pt-2 border-t border-current/10">
                          <span className="text-[10px] font-semibold block opacity-80 truncate">
                            👨‍🏫 {p.teacherName}
                          </span>
                          <span className="text-[9px] font-medium block opacity-75 mt-0.5">
                            🕒 {p.startTime} - {p.endTime}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TimetableManagement;
