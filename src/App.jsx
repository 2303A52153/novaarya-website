import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import ProtectedEmployeeRoute from './components/ProtectedEmployeeRoute';
import ScrollRevealObserver from './components/ScrollRevealObserver';
import ScrollToTop from './components/ScrollToTop';
import Welcome3DOverlay from './components/Welcome3DOverlay';
import AboutPage from './pages/AboutPage';
import ApplyPage from './pages/ApplyPage';
import CareersPage from './pages/CareersPage';
import ContactPage from './pages/ContactPage';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage';
import EmployeeLoginPage from './pages/EmployeeLoginPage';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ScrollRevealObserver />
      <Welcome3DOverlay />
      <div className="app-shell">
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/careers" element={<CareersPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/employee-login" element={<EmployeeLoginPage />} />
            <Route path="/partner-login" element={<EmployeeLoginPage defaultType="partner" />} />
            <Route path="/admin-login" element={<EmployeeLoginPage defaultType="admin" />} />
            <Route
              path="/employee-dashboard"
              element={
                <ProtectedEmployeeRoute>
                  <EmployeeDashboardPage />
                </ProtectedEmployeeRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
