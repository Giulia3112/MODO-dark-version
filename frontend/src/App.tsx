import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { auth } from './api/client';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Ingest } from './pages/Ingest';
import { Login } from './pages/Login';

function Protected({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  if (!auth.token) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/ingest" element={<Protected><Ingest /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
