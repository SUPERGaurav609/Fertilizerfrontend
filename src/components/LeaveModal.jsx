import { useState, useEffect } from 'react';
import { CalendarOff, Plus, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '../api/client';
import FormModal from './FormModal';

export default function LeaveModal({ open, onClose, theme }) {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState({
    leaveType: 'Casual Leave',
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    reason: '',
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await api.get('/leaves/my');
      setLeaves(res.data.leaves || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setFeedback({ type: '', text: '' });
      fetchLeaves();
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.post('/leaves', form);
      setFeedback({ type: 'success', text: res.data.message });
      setForm({ ...form, reason: '' });
      await fetchLeaves();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to apply leave' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      onClose={onClose}
      title="Leave Apply & My Leave History"
      subtitle="Submit a leave request and track approval status"
      theme={theme}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            <CalendarOff className="w-4 h-4 text-amber-600" />
            <span>{showForm ? 'New Leave Application' : 'My Leave Applications'}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold border ${theme.softBadge} cursor-pointer`}
          >
            <Plus className="w-3.5 h-3.5" />
            {showForm ? 'View History Only' : 'Apply New Leave'}
          </button>
        </div>

        {feedback.text && (
          <div
            className={`p-3 rounded-xl font-semibold border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Leave Type</label>
                <select
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Emergency Leave">Emergency Leave</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">From Date *</label>
                <input
                  type="date"
                  required
                  value={form.fromDate}
                  onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">To Date *</label>
                <input
                  type="date"
                  required
                  value={form.toDate}
                  onChange={(e) => setForm({ ...form, toDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Reason *</label>
              <textarea
                rows="2"
                required
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Enter reason for leave..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer disabled:opacity-60`}
              >
                {submitting ? 'Submitting...' : 'Submit Leave Request'}
              </button>
            </div>
          </form>
        )}

        {/* History List */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
            My Leave History ({leaves.length})
          </div>
          {loading ? (
            <div className="p-6 text-center text-slate-400">Loading...</div>
          ) : leaves.length === 0 ? (
            <div className="p-6 text-center text-slate-400">No leave applications yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {leaves.map((lv) => (
                <div key={lv._id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{lv.leaveType}</span>
                      <span className="text-[11px] text-slate-500">
                        {lv.fromDate} → {lv.toDate} ({lv.totalDays} day{lv.totalDays > 1 ? 's' : ''})
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{lv.reason}</p>
                    {lv.reviewRemarks && (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Admin Note: <strong>{lv.reviewRemarks}</strong>
                      </p>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 w-fit ${
                      lv.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : lv.status === 'Rejected'
                        ? 'bg-red-100 text-red-800 border-red-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                  >
                    {lv.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                    {lv.status === 'Rejected' && <XCircle className="w-3 h-3" />}
                    {lv.status === 'Pending' && <Clock className="w-3 h-3" />}
                    {lv.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </FormModal>
  );
}
