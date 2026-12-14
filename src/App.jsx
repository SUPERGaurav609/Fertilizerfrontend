import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import SalesPanel from './modules/sales/SalesPanel';
import RmPanel from './modules/rm/RmPanel';
import AgmPanel from './modules/agm/AgmPanel';
import AccountantPanel from './modules/accountant/AccountantPanel';
import FactoryPanel from './modules/factory/FactoryPanel';
import AdminPanel from './modules/admin/AdminPanel';

function AppRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        Loading AgriFlow ERP...
      </div>
    );
  }

  if (!user) return <LoginPage />;

  switch (user.role) {
    case 'sales':
      return <SalesPanel />;
    case 'rm':
      return <RmPanel />;
    case 'agm':
      return <AgmPanel />;
    case 'accountant':
      return <AccountantPanel />;
    case 'factory':
      return <FactoryPanel />;
    case 'admin':
      return <AdminPanel />;
    default:
      return <LoginPage />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
