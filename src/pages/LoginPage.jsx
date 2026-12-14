import { useState } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  Users,
  ShieldCheck,
  Briefcase,
  Calculator,
  Factory,
  Crown,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PANEL_THEMES } from '../config/panelThemes';

const ROLE_ICONS = {
  sales: Users,
  rm: Briefcase,
  agm: ShieldCheck,
  accountant: Calculator,
  factory: Factory,
  admin: Crown,
};

export default function LoginPage() {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState('sales');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const theme = PANEL_THEMES[selectedRole];

  const handleRoleSelect = (roleKey) => {
    setSelectedRole(roleKey);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, selectedRole);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 transition-colors duration-300 ${theme.panelBg}`}>
      <div className="w-full max-w-4xl bg-white/95 backdrop-blur-md rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Role Portal Selector */}
        <div className={`lg:col-span-5 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r ${theme.cardBorder} ${theme.sidebarBg}`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-11 rounded-xl bg-amber-50 border border-amber-200/80 p-0.5 flex items-center justify-center shadow-xs overflow-hidden shrink-0">
              <img
                src="/navratana-logo.jpg"
                alt="PK Navratana"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 leading-tight">PK Navratana</h1>
              <p className="text-xs text-slate-500">Fertilizer Sales & Dispatch Portal</p>
            </div>
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Select Department Panel
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {Object.values(PANEL_THEMES).map((p) => {
              const Icon = ROLE_ICONS[p.key];
              const active = selectedRole === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => handleRoleSelect(p.key)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                    active
                      ? `${p.activeNav} border-transparent`
                      : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{p.shortTitle}</p>
                    <p className={`text-[10px] truncate ${active ? 'text-white/80' : 'text-slate-400'}`}>
                      {p.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Login Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${theme.softBadge}`}>
              <Sparkles className="w-3.5 h-3.5" /> {theme.title}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900">Sign in to continue</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your department email and password to access your portal.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-4 ${theme.ringFocus}`}
                  placeholder="name@fertilizer.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-4 ${theme.ringFocus}`}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition-all cursor-pointer ${theme.accentBg} ${theme.accentBgHover} disabled:opacity-60`}
            >
              {loading ? 'Signing in...' : `Enter ${theme.shortTitle} Panel`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
