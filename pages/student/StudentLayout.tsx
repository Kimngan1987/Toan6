
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import StudentDashboard from './StudentDashboard';
import MyAssignments from './MyAssignments';
import ViewLessons from './ViewLessons';
import SubmitAssignment from './SubmitAssignment';
import StudentProfile from './StudentProfile';
import StudyPage from './StudyPage';

const StudentLayout: React.FC = () => {
  return (
    <Routes>
      {/* Trang học tập (StudyPage) có layout riêng (fullscreen) */}
      <Route path="lessons/:lessonId" element={<StudyPage />} />

      {/* Các trang sử dụng Layout chính */}
      <Route path="*" element={
        <MainLayout allowedRole="student">
          <Routes>
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="assignments/:assignmentId" element={<SubmitAssignment />} />
            <Route path="assignments" element={<MyAssignments />} />
            <Route path="lessons" element={<ViewLessons />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="/" element={<Navigate to="dashboard" replace />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </MainLayout>
      } />
    </Routes>
  );
};

export default StudentLayout;
