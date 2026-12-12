import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GuestGate } from './components/GuestGate';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { QuizPage } from './pages/QuizPage';
import { SavedPhotosPage } from './pages/SavedPhotosPage';
import { UploadPage } from './pages/UploadPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';

function GuestProtectedLayout() {
  const { loadingBootstrap, guestUnlocked } = useAuth();

  if (loadingBootstrap) {
    return (
      <div className="min-h-screen bg-[#27151A] flex items-center justify-center text-[#E7CF94] font-serif-royal text-2xl">
        Preparing Royal Wedding Album...
      </div>
    );
  }

  if (!guestUnlocked) {
    return <GuestGate />;
  }

  return <Layout />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          <Route element={<GuestProtectedLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/saved" element={<SavedPhotosPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
