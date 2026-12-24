import { Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "../pages/home/LandingPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";

import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/AppLayout";

import DashboardPage from "../pages/dashboard/DashboardPage";
import ImportExportPage from "../pages/dashboard/ImportExportPage";
import GradebookPage from "../pages/dashboard/GradebookPage";
import SemestersSettingsPage from "../pages/dashboard/SemestersSettingsPage";
import StudentProfilePage from "../pages/dashboard/StudentProfilePage";
import ChatAIPage from "../pages/dashboard/ChatAIPage";
import ProfilePage from "../pages/dashboard/ProfilePage";
import NotFoundPage from "../pages/NotFoundPage";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public & Auth Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/welcome" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      {/* Protected Teacher Workspace */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/gradebook" element={<GradebookPage />} />
        <Route path="/semesters" element={<SemestersSettingsPage />} />
        <Route path="/import-export" element={<ImportExportPage />} />
        <Route path="/import" element={<Navigate to="/import-export" replace />} />
        <Route path="/students/:id" element={<StudentProfilePage />} />
        <Route path="/chatai" element={<ChatAIPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
