import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore.js';
import { BookOpen, Users, Plus, Trash2, Edit2, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';

const SubjectManagement = () => {
  const { token, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('subjects');
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Subject Form State
  const [subjectName, setSubjectName] = useState('');
  const [subjectGrade, setSubjectGrade] = useState('Grade VI');
  const [subjectDesc, setSubjectDesc] = useState('');

  // Teacher Form State
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherSubjects, setTeacherSubjects] = useState('');
  const [teacherGrades, setTeacherGrades] = useState('');

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const subRes = await fetch('http://localhost:5000/api/subjects', { headers });
      const teachersRes = await fetch('http://localhost:5000/api/teachers', { headers });

      if (subRes.ok && teachersRes.ok) {
        setSubjects(await subRes.json());
        setTeachers(await teachersRes.json());
      } else {
        throw new Error('Could not pull database collections');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [token]);

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjectName || !subjectGrade) return;

    try {
      const response = await fetch('http://localhost:5000/api/subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ name: subjectName, grade: subjectGrade, description: subjectDesc }),
      });
      const data = await response.json();
      if (response.ok) {
        setSubjectName('');
        setSubjectDesc('');
        fetchAllData();
      } else {
        throw new Error(data.message || 'Subject insert failed');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    if (!teacherName) return;

    const subjectsArr = teacherSubjects.split(',').map(s => s.trim()).filter(Boolean);
    const gradesArr = teacherGrades.split(',').map(g => g.trim()).filter(Boolean);

    try {
      const response = await fetch('http://localhost:5000/api/teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ name: teacherName, email: teacherEmail, subjects: subjectsArr, grades: gradesArr }),
      });
      const data = await response.json();
      if (response.ok) {
        setTeacherName('');
        setTeacherEmail('');
        setTeacherSubjects('');
        setTeacherGrades('');
        fetchAllData();
      } else {
        throw new Error(data.message || 'Teacher insert failed');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Delete subject? This action is permanent.')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/subjects/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTeacher = async (id) => {
    if (!window.confirm('Delete teacher? This action is permanent.')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/teachers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white">Curriculum Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Audit school subjects, course categories, and assigned teachers.</p>
      </div>

      {/* Tabs Selector */}
      <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800 mb-8">
        <button
          onClick={() => setActiveTab('subjects')}
          className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'subjects'
              ? 'border-green-500 text-green-500 font-bold'
              : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-850 dark:hover:text-slate-300'
          }`}
        >
          <BookOpen size={16} />
          Subjects List ({subjects.length})
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'teachers'
              ? 'border-green-500 text-green-500 font-bold'
              : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-850 dark:hover:text-slate-300'
          }`}
        >
          <Users size={16} />
          Teachers Roster ({teachers.length})
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-450">
          <Loader className="animate-spin text-green-500 mr-2" size={24} />
          <span>Refreshing variables...</span>
        </div>
      ) : error ? (
        <div className="mb-6 p-4 rounded-xl bg-red-950/15 border border-red-500/35 text-red-400 text-xs font-semibold">
          <AlertCircle size={16} />
          <span>Error loading data: {error}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main List Column */}
          <div className="lg:col-span-2 space-y-4">
            {activeTab === 'subjects' ? (
              subjects.length === 0 ? (
                <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs italic">No subjects added. Use the creator form to register one.</div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-850/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                        <th className="px-6 py-4">Subject Name</th>
                        <th className="px-6 py-4">Grade</th>
                        <th className="px-6 py-4">Description</th>
                        {user?.role === 'admin' && <th className="px-6 py-4 text-right">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                      {subjects.map((s) => (
                        <tr key={s._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 text-slate-700 dark:text-slate-350">
                          <td className="px-6 py-4 font-bold text-slate-850 dark:text-slate-200">{s.name}</td>
                          <td className="px-6 py-4 font-semibold text-slate-650 dark:text-slate-400">{s.grade}</td>
                          <td className="px-6 py-4 font-medium text-slate-450 dark:text-slate-500 truncate max-w-[150px]" title={s.description}>{s.description || 'N/A'}</td>
                          {user?.role === 'admin' && (
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => handleDeleteSubject(s._id)}
                                className="p-1.5 text-slate-400 hover:text-red-500 rounded transition"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
              teachers.length === 0 ? (
                <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs italic">No teachers rostered. Use the enrollment form to register one.</div>
              ) : (
                <div className="space-y-4">
                  {teachers.map((t) => (
                    <div 
                      key={t._id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex items-center justify-between"
                    >
                      <div>
                        <h3 className="font-bold text-sm text-slate-850 dark:text-slate-200 capitalize">{t.name}</h3>
                        <p className="text-[10px] text-slate-400 font-medium mb-3">{t.email || 'No email registered'}</p>
                        
                        <div className="flex flex-wrap gap-1.5 mb-1.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mr-1.5 mt-0.5">Classes:</span>
                          {t.grades.map(g => (
                            <span key={g} className="text-[9px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-md">{g}</span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mr-1.5 mt-0.5">Subjects:</span>
                          {t.subjects.map(s => (
                            <span key={s} className="text-[9px] font-bold px-2 py-0.5 bg-green-500/10 text-green-500 rounded-md">{s}</span>
                          ))}
                        </div>
                      </div>

                      {user?.role === 'admin' && (
                        <button
                          onClick={() => handleDeleteTeacher(t._id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>

          {/* Form Actions Column (Admin Only) */}
          <div className="space-y-6">
            {user?.role === 'admin' ? (
              activeTab === 'subjects' ? (
                /* Add Subject Form */
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                  <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Register New Subject</h2>
                  <form onSubmit={handleAddSubject} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Subject Name</label>
                      <input
                        type="text"
                        required
                        value={subjectName}
                        onChange={(e) => setSubjectName(e.target.value)}
                        placeholder="e.g. English, Science"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Grade Level</label>
                      <select
                        value={subjectGrade}
                        onChange={(e) => setSubjectGrade(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      >
                        <option value="Grade VI">Grade VI</option>
                        <option value="Grade VII">Grade VII</option>
                        <option value="Grade VIII">Grade VIII</option>
                        <option value="Grade IX">Grade IX</option>
                        <option value="Grade X">Grade X</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Description</label>
                      <textarea
                        value={subjectDesc}
                        onChange={(e) => setSubjectDesc(e.target.value)}
                        placeholder="Brief summary..."
                        rows={3}
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs p-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl text-xs shadow-md shadow-green-500/10 transition duration-200 flex items-center justify-center gap-2"
                    >
                      <Plus size={14} />
                      Save Subject
                    </button>
                  </form>
                </div>
              ) : (
                /* Add Teacher Form */
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                  <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Enroll New Teacher</h2>
                  <form onSubmit={handleAddTeacher} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Teacher Name</label>
                      <input
                        type="text"
                        required
                        value={teacherName}
                        onChange={(e) => setTeacherName(e.target.value)}
                        placeholder="e.g. Mrs. Smith"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Email Address</label>
                      <input
                        type="email"
                        value={teacherEmail}
                        onChange={(e) => setTeacherEmail(e.target.value)}
                        placeholder="teacher@school.com"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Subjects (comma-separated)</label>
                      <input
                        type="text"
                        value={teacherSubjects}
                        onChange={(e) => setTeacherSubjects(e.target.value)}
                        placeholder="e.g. English, Social Study"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-2">Grades (comma-separated)</label>
                      <input
                        type="text"
                        value={teacherGrades}
                        onChange={(e) => setTeacherGrades(e.target.value)}
                        placeholder="e.g. Grade VI, Grade VII"
                        className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs px-3 py-3 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl text-xs shadow-md shadow-green-500/10 transition duration-200 flex items-center justify-center gap-2"
                    >
                      <Plus size={14} />
                      Enroll Teacher
                    </button>
                  </form>
                </div>
              )
            ) : (
              <div className="bg-slate-50 dark:bg-slate-850/40 border border-slate-200 dark:border-slate-800 p-5 rounded-3xl text-center">
                <AlertCircle className="mx-auto text-slate-400 mb-3" size={24} />
                <h4 className="font-semibold text-xs text-slate-700 dark:text-slate-350">Administrative Locked</h4>
                <p className="text-[10px] text-slate-450 mt-1">Syllabus variable addition forms are only open to Admin role accounts.</p>
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default SubjectManagement;
