import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore.js';
import { Upload, FileText, AlertCircle, CheckCircle, RefreshCw, Info } from 'lucide-react';
import { motion } from 'framer-motion';

const UploadExcel = () => {
  const { token } = useAuthStore();
  const [syllabusFile, setSyllabusFile] = useState(null);
  const [timetableFile, setTimetableFile] = useState(null);
  const [grade, setGrade] = useState('Grade VI');
  
  const [uploadingSyllabus, setUploadingSyllabus] = useState(false);
  const [uploadingTimetable, setUploadingTimetable] = useState(false);
  const [syllabusResult, setSyllabusResult] = useState(null);
  const [timetableResult, setTimetableResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSyllabusSubmit = async (e) => {
    e.preventDefault();
    if (!syllabusFile) return;

    setUploadingSyllabus(true);
    setSyllabusResult(null);
    setError(null);

    const formData = new FormData();
    formData.append('file', syllabusFile);

    try {
      const response = await fetch('http://localhost:5000/api/syllabus/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to upload syllabus');

      setSyllabusResult(data);
      setSyllabusFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingSyllabus(false);
    }
  };

  const handleTimetableSubmit = async (e) => {
    e.preventDefault();
    if (!timetableFile || !grade) return;

    setUploadingTimetable(true);
    setTimetableResult(null);
    setError(null);

    const formData = new FormData();
    formData.append('file', timetableFile);
    formData.append('grade', grade);

    try {
      const response = await fetch('http://localhost:5000/api/timetable/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to upload timetable');

      setTimetableResult(data);
      setTimetableFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingTimetable(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white">Excel Upload Portal</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Import school databases and schedules using Excel sheets (.xlsx, .xls)</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-950/15 border border-red-500/30 flex items-center gap-3 text-red-400 text-xs font-semibold">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Upload Syllabus Form */}
        <motion.div 
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
              <FileText className="text-green-500" size={20} />
              Syllabus Import
            </h2>
            <p className="text-xs text-slate-400 mb-6">Import Grade-wise Day plans, lessons, topics, activities, and teachers.</p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl mb-6">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <Info size={14} className="text-blue-500" />
                Required Columns:
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                Grade, Subject, Lesson, Topic, Content, Activity, Time Split, Teacher, Day-wise planning
              </p>
            </div>

            <form onSubmit={handleSyllabusSubmit} className="space-y-4">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-green-500 hover:bg-slate-50 dark:hover:bg-slate-850/20 transition duration-200 flex flex-col items-center justify-center cursor-pointer relative">
                <input
                  type="file"
                  required
                  accept=".xlsx, .xls"
                  onChange={(e) => setSyllabusFile(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="text-slate-400 mb-2" size={24} />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {syllabusFile ? syllabusFile.name : 'Select Syllabus Spreadsheet'}
                </span>
                <span className="text-[10px] text-slate-450 mt-1">xls, xlsx files up to 10MB</span>
              </div>

              <button
                type="submit"
                disabled={uploadingSyllabus || !syllabusFile}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl text-sm transition duration-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                {uploadingSyllabus ? <RefreshCw className="animate-spin" size={16} /> : 'Process Import'}
              </button>
            </form>
          </div>

          {syllabusResult && (
            <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 rounded-2xl flex items-start gap-3">
              <CheckCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold">Import Complete!</p>
                <p className="text-[10px] font-medium mt-0.5">Parsed and saved {syllabusResult.totalImported} syllabus rows into the database.</p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Upload Timetable Form */}
        <motion.div 
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
              <Upload className="text-purple-500" size={20} />
              Timetable Import
            </h2>
            <p className="text-xs text-slate-400 mb-6">Configure class schedules and period times for a target grade level.</p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl mb-6">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <Info size={14} className="text-blue-500" />
                Required Columns:
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                Day, PeriodNumber, StartTime, EndTime, Subject, Teacher, Classroom
              </p>
            </div>

            <form onSubmit={handleTimetableSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Target Grade / Class</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="Grade VI">Grade VI</option>
                  <option value="Grade VII">Grade VII</option>
                  <option value="Grade VIII">Grade VIII</option>
                  <option value="Grade IX">Grade IX</option>
                  <option value="Grade X">Grade X</option>
                </select>
              </div>

              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-green-500 hover:bg-slate-50 dark:hover:bg-slate-850/20 transition duration-200 flex flex-col items-center justify-center cursor-pointer relative">
                <input
                  type="file"
                  required
                  accept=".xlsx, .xls"
                  onChange={(e) => setTimetableFile(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="text-slate-400 mb-2" size={24} />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {timetableFile ? timetableFile.name : 'Select Timetable Spreadsheet'}
                </span>
                <span className="text-[10px] text-slate-450 mt-1">xls, xlsx files up to 10MB</span>
              </div>

              <button
                type="submit"
                disabled={uploadingTimetable || !timetableFile}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl text-sm transition duration-200 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                {uploadingTimetable ? <RefreshCw className="animate-spin" size={16} /> : 'Process Import'}
              </button>
            </form>
          </div>

          {timetableResult && (
            <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 rounded-2xl flex items-start gap-3">
              <CheckCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold">Import Complete!</p>
                <p className="text-[10px] font-medium mt-0.5">Parsed and saved timetable configurations for {timetableResult.totalDaysConfigured} days.</p>
              </div>
            </div>
          )}
        </motion.div>

      </div>
    </div>
  );
};

export default UploadExcel;
