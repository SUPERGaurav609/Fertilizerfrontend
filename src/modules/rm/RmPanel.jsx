import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Edit3,
  Clock,
  Send,
  Wallet,
} from 'lucide-react';
import api from '../../api/client';
import { PANEL_THEMES, formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';

const theme = PANEL_THEMES.rm;

export default function RmPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], products: [] });
  const [collectionPlans, setCollectionPlans] = useState([]);
  const [verifyModal, setVerifyModal] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ actualCollectedAmount: '', status: 'Verified', rmRemarks: '' });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadData = async () => {
    try {
      const [res, planRes] = await Promise.all([
        api.get('/rm/dashboard'),
        api.get('/rm/collection-plans'),
      ]);
      setData(res.data);
      setCollectionPlans(planRes.data.plans || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleForward = async (id) => {
    const res = await api.post(`/rm/orders/${id}/forward`, {
      remarks: 'Verified & forwarded by Regional Manager',
    });
    showToast(res.data.message);
    loadData();
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    const res = await api.post(`/rm/orders/${rejectModal._id}/reject`, {
      reason: rejectReason,
    });
    setRejectModal(null);
    setRejectReason('');
    showToast(res.data.message);
    loadData();
  };

  const handleSaveEdit = async (orderId, payload) => {
    const res = await api.put(`/rm/orders/${orderId}`, payload);
    setSelectedOrder(res.data.order);
    showToast('Order updated by RM');
    loadData();
  };

  const handleVerifyCollection = async (e) => {
    e.preventDefault();
    const res = await api.post(`/rm/collection-plans/${verifyModal._id}/verify`, verifyForm);
    setVerifyModal(null);
    showToast(res.data.message);
    loadData();
  };

  const pendingOrders = data.orders.filter((o) => o.status === 'pending_rm');
  const pendingPlansCount = collectionPlans.filter((p) => p.status === 'Pending Verification').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Manage Sales Orders', icon: ClipboardCheck, badge: pendingOrders.length },
    { id: 'collection', label: 'Verify Collection Plans', icon: Wallet, badge: pendingPlansCount },
  ];

  const columns = [
    { header: 'Order #', render: (o) => <span className="font-bold text-slate-800">{o.orderNumber}</span>, exportValue: (o) => o.orderNumber },
    { header: 'Sales Executive', render: (o) => o.salesPerson?.name || '—', exportValue: (o) => o.salesPerson?.name || '' },
    {
      header: 'Dealer',
      render: (o) => (
        <div>
          <p className="font-semibold text-slate-800">{o.dealer?.firmName}</p>
          <p className="text-[11px] text-slate-400">{o.region}</p>
        </div>
      ),
      exportValue: (o) => `${o.dealer?.firmName || ''} (${o.region || ''})`,
    },
    { header: 'Amount (INR)', render: (o) => <span className="font-bold">{formatINR(o.totalAmount)}</span>, exportValue: (o) => o.totalAmount },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} />, exportValue: (o) => ORDER_STATUS_META[o.status]?.label || o.status },
    {
      header: 'Actions',
      align: 'right',
      exportable: false,
      render: (ord) => (
        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
          <button
            onClick={() => setSelectedOrder(ord)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> View / Edit
          </button>
          {ord.status === 'pending_rm' && (
            <>
              <button
                onClick={() => handleForward(ord._id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
              >
                <Send className="w-3.5 h-3.5" /> Forward to AGM
              </button>
              <button
                onClick={() => setRejectModal(ord)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <PanelLayout theme={theme} navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {toast && (
        <div className="mb-4 p-3 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading RM Portal...</div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Pending RM Review" value={data.stats.pendingReview || 0} icon={Clock} theme={theme} alert={data.stats.pendingReview > 0} />
              <StatCard label="Forwarded to AGM" value={data.stats.forwardedToAgm || 0} icon={Send} theme={theme} />
              <StatCard label="Rejected by RM" value={data.stats.rejectedByRm || 0} icon={XCircle} theme={theme} />
              <StatCard label="Total Orders" value={data.stats.totalOrders || 0} icon={CheckCircle2} theme={theme} />
            </div>
          )}

          {activeTab === 'collection' ? (
            <DataTable
              title="Verify Sales Executive Collection Plans"
              subtitle="Verify daily collection targets and enter the actual amount collected."
              data={collectionPlans}
              theme={theme}
              exportFileName="RM_Collection_Plans"
              searchPlaceholder="Search sales executive, dealer, date..."
              columns={[
                { header: 'Plan Date', render: (p) => <span className="font-bold">{p.planDate}</span>, exportValue: (p) => p.planDate },
                { header: 'Sales Executive', render: (p) => p.salesPerson?.name || '—', exportValue: (p) => p.salesPerson?.name || '' },
                { header: 'Dealer', render: (p) => <span className="font-semibold">{p.dealer?.firmName}</span>, exportValue: (p) => p.dealer?.firmName || '' },
                { header: 'Planned (INR)', render: (p) => <span className="font-bold">{formatINR(p.plannedAmount)}</span>, exportValue: (p) => p.plannedAmount },
                { header: 'Actual Collected (INR)', render: (p) => <span className="font-extrabold text-emerald-700">{formatINR(p.actualCollectedAmount)}</span>, exportValue: (p) => p.actualCollectedAmount || 0 },
                {
                  header: 'Status',
                  render: (p) => (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        p.status === 'Verified'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : p.status === 'Partial Collected'
                          ? 'bg-amber-100 text-amber-800 border-amber-200'
                          : p.status === 'Not Collected'
                          ? 'bg-red-100 text-red-800 border-red-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {p.status}
                    </span>
                  ),
                  exportValue: (p) => p.status,
                },
                {
                  header: 'Action',
                  align: 'right',
                  exportable: false,
                  render: (p) => (
                    <button
                      onClick={() => {
                        setVerifyModal(p);
                        setVerifyForm({
                          actualCollectedAmount: p.actualCollectedAmount || p.plannedAmount,
                          status: p.status === 'Pending Verification' ? 'Verified' : p.status,
                          rmRemarks: p.rmRemarks || '',
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify / Enter Collected
                    </button>
                  ),
                },
              ]}
            />
          ) : (
            <DataTable
              title={activeTab === 'dashboard' ? 'Orders Awaiting RM Review' : 'All Sales Executive Orders'}
              subtitle="RM has editing rights. Pass valid orders forward to AGM or reject with a reason."
              columns={columns}
              data={activeTab === 'dashboard' ? pendingOrders : data.orders}
              theme={theme}
              exportFileName="RM_Sales_Orders"
              searchPlaceholder="Search order #, dealer, sales exec..."
              emptyMessage="No orders in this queue."
              headerActions={
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${theme.softBadge}`}>
                  Edit Rights Enabled
                </span>
              }
            />
          )}
        </div>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          userRole="rm"
          products={data.products}
          onSaveEdit={handleSaveEdit}
          theme={theme}
        />
      )}

      <FormModal
        open={!!verifyModal}
        onClose={() => setVerifyModal(null)}
        title={`Verify Collection — ${verifyModal?.dealer?.firmName || ''}`}
        subtitle={`Sales Exec: ${verifyModal?.salesPerson?.name || ''} • Planned: ${formatINR(verifyModal?.plannedAmount || 0)}`}
        theme={theme}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleVerifyCollection} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Actual Collected Amount (₹) *</label>
            <input
              type="number"
              required
              min="0"
              value={verifyForm.actualCollectedAmount}
              onChange={(e) => setVerifyForm({ ...verifyForm, actualCollectedAmount: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Verification Status</label>
            <select
              value={verifyForm.status}
              onChange={(e) => setVerifyForm({ ...verifyForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="Verified">Verified (Full Collected)</option>
              <option value="Partial Collected">Partial Collected</option>
              <option value="Not Collected">Not Collected</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">RM Remarks</label>
            <textarea
              rows="2"
              value={verifyForm.rmRemarks}
              onChange={(e) => setVerifyForm({ ...verifyForm, rmRemarks: e.target.value })}
              placeholder="Verification notes or payment reference..."
              className="w-full rounded-xl border border-slate-300 p-3"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setVerifyModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Save Verification</button>
          </div>
        </form>
      </FormModal>

      <FormModal open={!!rejectModal} onClose={() => setRejectModal(null)} title={`Reject Order ${rejectModal?.orderNumber || ''}`} subtitle="Provide a clear reason for rejecting this order" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleReject} className="space-y-4 text-xs">
          <textarea
            required
            rows="3"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3"
            placeholder="e.g., Incorrect rate or dealer credit limit exceeded..."
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer">Confirm Reject</button>
          </div>
        </form>
      </FormModal>
    </PanelLayout>
  );
}
