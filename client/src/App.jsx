import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import Layout from "./components/Layout.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ReportTypeSelect from "./pages/ReportTypeSelect.jsx";
import LabChemistryForm from "./pages/LabChemistryForm.jsx";
import PaymentPage from "./pages/PaymentPage.jsx";
import ReportPreview from "./pages/ReportPreview.jsx";
import ReportRedirect from "./pages/ReportRedirect.jsx";
import PaystackReturn from "./pages/PaystackReturn.jsx";
import LearnDashboard from "./pages/LearnDashboard.jsx";
import NewLessonPage from "./pages/NewLessonPage.jsx";
import LessonPaymentPage from "./pages/LessonPaymentPage.jsx";
import LessonPlayPage from "./pages/LessonPlayPage.jsx";
import LessonQuizPage from "./pages/LessonQuizPage.jsx";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/new"
            element={
              <RequireAuth>
                <ReportTypeSelect />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/new/lab-chemistry"
            element={
              <RequireAuth>
                <LabChemistryForm />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/payment/paystack/return"
            element={
              <RequireAuth>
                <PaystackReturn />
              </RequireAuth>
            }
          />
          <Route
            path="/learn/payment/paystack/return"
            element={
              <RequireAuth>
                <PaystackReturn />
              </RequireAuth>
            }
          />
          <Route
            path="/learn"
            element={
              <RequireAuth>
                <LearnDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/learn/new"
            element={
              <RequireAuth>
                <NewLessonPage />
              </RequireAuth>
            }
          />
          <Route
            path="/learn/:id/payment"
            element={
              <RequireAuth>
                <LessonPaymentPage />
              </RequireAuth>
            }
          />
          <Route
            path="/learn/:id/play"
            element={
              <RequireAuth>
                <LessonPlayPage />
              </RequireAuth>
            }
          />
          <Route
            path="/learn/:id/quiz"
            element={
              <RequireAuth>
                <LessonQuizPage />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/:id/payment"
            element={
              <RequireAuth>
                <PaymentPage />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/:id/preview"
            element={
              <RequireAuth>
                <ReportPreview />
              </RequireAuth>
            }
          />
          <Route
            path="/reports/:id"
            element={
              <RequireAuth>
                <ReportRedirect />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
