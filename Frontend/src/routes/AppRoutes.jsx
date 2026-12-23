import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/AppLayout";

const LegacyApp = lazy(() => import("../LegacyApp"));
const Home = lazy(() => import("../pages/home/homePage"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("../pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("../pages/auth/ResetPasswordPage"));
const Dashboard = lazy(() => import("../pages/dashboard/DashboardPage"));
const ImportExportPage = lazy(() => import("../pages/dashboard/ImportExportPage"));
const GradebookPage = lazy(() => import("../pages/dashboard/GradebookPage"));
const ChatAIPage = lazy(() => import("../pages/dashboard/ChatAIPage"));
// import ProfilePage from "../pages/dashboard/ProfilePage";
// import NotFoundPage from "../pages/NotFoundPage";

export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="p-page-margin">Loading workspace...</div>}>
      <Routes>
        {/* Public & Auth Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Protected Workspace Routes sharing AppLayout */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/import-export" element={<ImportExportPage />} />
          <Route path="/gradebook" element={<GradebookPage />} />
          <Route path="/ai" element={<ChatAIPage />} />
        </Route>

        {/* Keep the existing student-management workspace available during migration. */}
        <Route path="/student-management/*" element={<LegacyApp />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}