import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth, usePermissions } from './lib/auth';
import Account from './pages/Account';
import Campaign from './pages/Campaign';
import DashboardPage from './pages/Dashboard';
import Donations from './pages/Donations';
import Images from './pages/Images';
import Login from './pages/Login';
import Pledges from './pages/Pledges';
import Users from './pages/Users';

export default function App() {
  const { user, checking } = useAuth();
  const { canManageUsers } = usePermissions();

  if (checking) {
    return (
      <div className="grid min-h-dvh place-items-center bg-navy text-paper">
        <img src="/manage/logo/logo-vertical-inverse.svg" alt="Egba Odeda Central Mosque" className="w-40 animate-pulse" />
      </div>
    );
  }
  if (!user) return <Login />;
  if (user.mustChangePassword) return <Account forced />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/campaign" element={<Campaign />} />
        <Route path="/donations" element={<Donations />} />
        <Route path="/pledges" element={<Pledges />} />
        <Route path="/images" element={<Images />} />
        <Route path="/users" element={canManageUsers ? <Users /> : <Navigate to="/" replace />} />
        <Route path="/account" element={<Account />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
