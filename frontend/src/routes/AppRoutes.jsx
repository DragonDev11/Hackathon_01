import { Routes, Route } from "react-router-dom";

<<<<<<< HEAD
// import Home from '../pages/home/homePage';
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
=======
import Home from '../pages/home/homePage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
>>>>>>> ab707ffca69823b1778598522c389142d73b73bd

export default function AppRoutes() {
  return (
    <Routes>
<<<<<<< HEAD
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      {/* <Route path="*" element={<Home />} /> */}
=======
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="*" element={<Home />} />
>>>>>>> ab707ffca69823b1778598522c389142d73b73bd
    </Routes>
  );
}
