import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Edit3,
  Clock,
  ArrowRightCircle,
  Users,
} from 'lucide-react';
import api from '../../api/client';
import { PANEL_THEMES, formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';

const theme = PANEL_THEMES.agm;

export default function AgmPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], products: [], rms: [], salesTeam: [] });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadData = async () => {
    try {
      const res = await api.get('/agm/dashboard');
      setData(res.data);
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

  const handleApprove = async (id) => {
    const res = await api.post(`/agm/orders/${id}/approve`, {
      remarks: 'Approved by AGM & forwarded to Account Team',
    });
    showToast(res.data.message);
    loadData();
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    const res = await api.post(`/agm/orders/${rejectModal._id}/reject`, {
      reason: rejectReason,
    });
    setRejectModal(null);
    setRejectReason('');
    showToast(res.data.message);
    loadData();
  };

  const handleSaveEdit = async (orderId, payload) => {
    const res = await api.put(`/agm/orders/${orderId}`, payload);
    setSelectedOrder(res.data.order);
    showToast('Order updated by AGM');
    loadData();
  };

  const awaitingOrders = data.orders.filter((o) => o.status === 'forwarded_agm');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'team', label: 'RMs & Sales Team', icon: Users, badge: data.salesTeam?.length || 0 },
    { id: 'orders', label: 'Manage Forwarded Orders', icon: ShieldCheck, badge: awaitingOrders.length },
  ];

  const columns = [
    { header: 'Order #', render: (o) => <span className="font-bold text-slate-800">{o.orderNumber}</span>, exportValue: (o) => o.orderNumber },
    {
      header: 'Dealer',
      render: (o) => (
        <div>
          <p className="font-semibold text-slate-800">{o.dealer?.firmName}</p>
          <p className="text-[11px] text-slate-400">Sales: {o.salesPerson?.name}</p>
        </div>
      ),
      exportValue: (o) => `${o.dealer?.firmName || ''} (Sales: ${o.salesPerson?.name || ''})`,
    },
    { header: 'RM Verified By', render: (o) => o.rmReviewedBy?.name || '—', exportValue: (o) => o.rmReviewedBy?.name || '' },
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
          {ord.status === 'forwarded_agm' && (
            <>
              <button
                onClick={() => handleApprove(ord._id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve to Accounts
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
        <div className="mb-4 p-3 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading AGM Portal...</div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Awaiting AGM Approval" value={data.stats.awaitingAgm || 0} icon={Clock} theme={theme} alert={data.stats.awaitingAgm > 0} />
              <StatCard label="Sent to Accountant" value={data.stats.sentToAccountant || 0} icon={ArrowRightCircle} theme={theme} />
              <StatCard label="Regional Managers" value={data.rms?.length || 0} icon={Users} theme={theme} />
              <StatCard label="Sales Team Members" value={data.salesTeam?.length || 0} icon={CheckCircle2} theme={theme} />
            </div>
          )}

          {(activeTab === 'dashboard' || activeTab === 'team') && (
            <div className="space-y-5">
              {data.rms?.length > 0 && (
                <DataTable
                  title={`Regional Managers Under AGM (${data.rms.length})`}
                  subtitle="Region heads reporting directly to AGM"
                  data={data.rms}
                  theme={theme}
                  exportFileName="AGM_Regional_Managers"
                  searchPlaceholder="Search RM name, region..."
                  columns={[
                    {
                      header: 'Regional Manager',
                      render: (r) => (
                        <div>
                          <p className="font-bold text-slate-800">{r.name}</p>
                          <p className="text-[11px] text-slate-400">{r.email}</p>
                        </div>
                      ),
                      exportValue: (r) => `${r.name} (${r.email})`,
                    },
                    { header: 'Designation', accessor: 'designation' },
                    { header: 'Region', accessor: 'region' },
                    { header: 'Sales Team Size', render: (r) => <span className="font-bold text-amber-800">{r.teamCount}</span>, exportValue: (r) => r.teamCount },
                    { header: 'Own Distributors', accessor: 'ownDistributorCount' },
                  ]}
                />
              )}

              <DataTable
                title={`All Sales Persons Under AGM (${data.salesTeam?.length || 0})`}
                subtitle="Region-wise Sales Team sequence (Direct under AGM & via Regional Managers) with assigned distributor counts"
                data={data.salesTeam || []}
                theme={theme}
                exportFileName="AGM_Sales_Team_Hierarchy"
                searchPlaceholder="Search sales person, region, manager, designation..."
                columns={[
                  {
                    header: 'Sales Person',
                    render: (s) => (
                      <div>
                        <p className="font-bold text-slate-800">{s.name}</p>
                        <p className="text-[11px] text-slate-400">{s.email}</p>
                      </div>
                    ),
                    exportValue: (s) => `${s.name} (${s.email})`,
                  },
                  { header: 'Designation', accessor: 'designation' },
                  { header: 'Region', accessor: 'region' },
                  {
                    header: 'Reports To',
                    render: (s) => (
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${s.managerRole === 'AGM' ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {s.managerName}
                      </span>
                    ),
                    exportValue: (s) => s.managerName,
                  },
                  { header: 'Distributors', render: (s) => <span className="font-extrabold text-amber-800">{s.distributorCount}</span>, exportValue: (s) => s.distributorCount },
                ]}
              />
            </div>
          )}

          {activeTab !== 'team' && (
            <DataTable
              title={activeTab === 'dashboard' ? 'Orders Awaiting AGM Approval' : 'All Forwarded Orders'}
              subtitle="AGM has full editing rights before passing orders to the Account Team."
              columns={columns}
              data={activeTab === 'dashboard' ? awaitingOrders : data.orders}
              theme={theme}
              exportFileName="AGM_Forwarded_Orders"
              searchPlaceholder="Search order #, dealer, RM..."
              emptyMessage="No orders awaiting AGM action."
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
          userRole="agm"
          products={data.products}
          onSaveEdit={handleSaveEdit}
          theme={theme}
        />
      )}

      <FormModal open={!!rejectModal} onClose={() => setRejectModal(null)} title={`Reject Order ${rejectModal?.orderNumber || ''}`} subtitle="Provide a reason for rejecting this order" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleReject} className="space-y-4 text-xs">
          <textarea
            required
            rows="3"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3"
            placeholder="Enter reason for rejection..."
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
