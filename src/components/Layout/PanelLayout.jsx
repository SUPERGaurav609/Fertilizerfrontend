import { useState } from 'react';
import {
  Menu,
  X,
  LogOut,
  UserCircle,
  KeyRound,
  ChevronRight,
  CalendarOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import LeaveModal from '../LeaveModal';

export default function PanelLayout({
  theme,
  navItems,
  activeTab,
  onTabChange,
  children,
}) {
  const { user, logout, updateUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalType, setModalType] = useState(null); // 'profile' | 'password'
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    region: user?.region || '',
  });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '' });
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.put('/auth/profile', profileForm);
      updateUser(res.data.user);
      setFeedback({ type: 'success', text: 'Profile updated successfully' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.put('/auth/change-password', passForm);
      setPassForm({ currentPassword: '', newPassword: '' });
      setFeedback({ type: 'success', text: 'Password changed successfully' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to change password' });
    } finally {
      setSaving(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-4 py-3.5 border-b border-amber-200/70">
        <div className="w-full h-20 rounded-2xl bg-black border-2 border-amber-500 ring-4 ring-amber-200/60 p-1.5 flex items-center justify-center shadow-sm overflow-hidden">
          <img
            src="/navratana-logo.jpg"
            alt="PK Navratana"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                active ? theme.activeNav : theme.idleNav
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    active ? 'bg-white/25 text-white' : theme.softBadge
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Actions */}
      <div className="p-3 border-t border-slate-200/70 space-y-1">
        <button
          onClick={() => {
            setLeaveOpen(true);
            setMobileOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${theme.softBadge} cursor-pointer mb-1`}
        >
          <CalendarOff className="w-4 h-4" /> Apply Leave
        </button>
        <button
          onClick={() => {
            setFeedback({ type: '', text: '' });
            setModalType('profile');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <UserCircle className="w-4 h-4" /> Profile ({user?.name})
        </button>
        <button
          onClick={() => {
            setFeedback({ type: '', text: '' });
            setModalType('password');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" /> Change Password
        </button>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${theme.panelBg}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r ${theme.cardBorder} ${theme.sidebarBg}`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className={`relative w-72 max-w-[82vw] h-full border-r ${theme.cardBorder} ${theme.sidebarBg} z-10`}>
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 sm:px-6 py-3.5 ${theme.headerBg}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {theme.title}
                  </h2>
                  <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                  <span className={`hidden sm:inline-block text-xs font-semibold ${theme.accentText}`}>
                    {navItems.find((n) => n.id === activeTab)?.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">{theme.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setLeaveOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${theme.softBadge} cursor-pointer`}
              >
                <CalendarOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Apply Leave</span>
              </button>
              <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${theme.softBadge}`}>
                <span>{user?.employeeCode || user?.role?.toUpperCase()}</span>
                <span>•</span>
                <span>{user?.region}</span>
              </div>
              <button
                onClick={() => {
                  setFeedback({ type: '', text: '' });
                  setModalType('profile');
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <div className={`w-6 h-6 rounded-full ${theme.accentBg} text-white flex items-center justify-center text-[11px] font-bold`}>
                  {user?.name?.[0] || 'U'}
                </div>
                <span className="hidden md:inline">{user?.name}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Leave Apply Modal (Available in Every Panel) */}
      <LeaveModal open={leaveOpen} onClose={() => setLeaveOpen(false)} theme={theme} />

      {/* Profile / Change Password Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {modalType === 'profile' ? 'My Profile' : 'Change Password'}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedback.text && (
              <div
                className={`mt-3 p-2.5 rounded-xl text-xs font-medium border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {modalType === 'profile' ? (
              <form onSubmit={handleProfileSave} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Region / Zone</label>
                  <input
                    type="text"
                    value={profileForm.region}
                    onChange={(e) => setProfileForm({ ...profileForm, region: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`px-4 py-2 rounded-xl text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordSave} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passForm.currentPassword}
                    onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    New Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`px-4 py-2 rounded-xl text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    {saving ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
