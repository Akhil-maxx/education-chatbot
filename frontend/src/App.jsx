import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore.js';

// Page Imports
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Chatbot from './pages/Chatbot.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import UploadExcel from './pages/UploadExcel.jsx';
import TimetableManagement from './pages/TimetableManagement.jsx';
import SubjectManagement from './pages/SubjectManagement.jsx';

// Shared Components
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

function App() {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Dashboard/App Routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Default Route redirects to Chatbot */}
          <Route index element={<Navigate to="/chatbot" replace />} />
          <Route path="chatbot" element={<Chatbot />} />
          <Route path="timetable-management" element={<TimetableManagement />} />
          <Route path="subject-management" element={<SubjectManagement />} />

          {/* Admin Protected Routes */}
          <Route 
            path="admin-dashboard" 
            element={
              <ProtectedRoute adminOnly={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="upload-excel" 
            element={
              <ProtectedRoute adminOnly={true}>
                <UploadExcel />
              </ProtectedRoute>
            } 
          />
        </Route>

        {/* Fallback Redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
