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
  CalendarCheck,
  Plus,
  Trash2,
  Package,
} from 'lucide-react';
import api from '../../api/client';
import { PANEL_THEMES, formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';
import SearchableSelect from '../../components/SearchableSelect';

const theme = PANEL_THEMES.agm;

export default function AgmPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], products: [], dealers: [], allDealers: [], rms: [], salesTeam: [] });
  const [teamAttendance, setTeamAttendance] = useState([]);
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [dealerId, setDealerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 10 }]);
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadData = async () => {
    try {
      const [res, attRes, leaveRes] = await Promise.all([
        api.get('/agm/dashboard'),
        api.get('/agm/team-attendance'),
        api.get('/agm/team-leaves'),
      ]);
      setData(res.data);
      setTeamAttendance(attRes.data.records || []);
      setTeamLeaves(leaveRes.data.leaves || []);
      if (res.data.dealers?.length && !dealerId) setDealerId(res.data.dealers[0]._id);
      if (res.data.products?.length && !orderItems[0].productId) setOrderItems([{ productId: res.data.products[0]._id, quantity: 10 }]);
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

  const handleCreateAgmOrder = async (e) => {
    e.preventDefault();
    const res = await api.post('/agm/orders', { dealerId, items: orderItems, notes: orderNotes });
    setOrderModalOpen(false);
    setOrderNotes('');
    showToast(res.data.message);
    loadData();
  };

  const handleReviewLeave = async (id, status) => {
    const res = await api.post(`/agm/team-leaves/${id}/review`, { status });
    showToast(res.data.message);
    loadData();
  };

  const awaitingOrders = data.orders.filter((o) => o.status === 'forwarded_agm');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'team', label: 'RMs & Sales Team', icon: Users, badge: data.salesTeam?.length || 0 },
    { id: 'catalog', label: 'Products & Distributors', icon: Package },
    { id: 'attendance', label: 'RM Attendance & Leaves', icon: CalendarCheck, badge: teamLeaves.filter((l) => l.status === 'Pending').length },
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

          {activeTab === 'catalog' && (
            <div className="space-y-6">
              <DataTable
                title={`All Distributors Under AGM (${(data.allDealers || []).length})`}
                subtitle="Search any distributor across all 7 regions"
                data={data.allDealers || []}
                theme={theme}
                exportFileName="AGM_All_Distributors"
                searchPlaceholder="Search firm, owner, sales person, region..."
                columns={[
                  { header: 'Firm Name', render: (d) => <span className="font-bold text-slate-800">{d.firmName}</span>, exportValue: (d) => d.firmName },
                  { header: 'Owner / Phone', render: (d) => `${d.name} • ${d.phone}`, exportValue: (d) => `${d.name} (${d.phone})` },
                  { header: 'Assigned To', render: (d) => d.assignedSalesPerson?.name || '—', exportValue: (d) => d.assignedSalesPerson?.name || '' },
                  { header: 'Region', accessor: 'region' },
                  { header: 'Credit Limit', render: (d) => formatINR(d.creditLimit), exportValue: (d) => d.creditLimit || 0 },
                  { header: 'Pending Dues', render: (d) => formatINR(d.pendingDues), exportValue: (d) => d.pendingDues || 0 },
                ]}
              />
              <DataTable
                title={`Product Price List (${(data.products || []).length})`}
                subtitle="Search any PK Navratana product"
                data={data.products || []}
                theme={theme}
                exportFileName="AGM_Product_List"
                searchPlaceholder="Search product name, pack, rate..."
                columns={[
                  { header: 'SR. No.', render: (p) => p.srNo || '—', exportValue: (p) => p.srNo || '' },
                  { header: 'Product Name', render: (p) => <span className="font-bold">{p.name}</span>, exportValue: (p) => p.name },
                  { header: 'Pack', accessor: 'packType' },
                  { header: 'Outer Bag', accessor: 'outerBag' },
                  { header: 'Without GST', render: (p) => `₹${Number(p.unitPrice).toFixed(2)}`, exportValue: (p) => p.unitPrice },
                  { header: 'Include GST', accessor: 'includeGst' },
                  { header: 'MRP', accessor: 'mrp' },
                ]}
              />
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-5">
              <DataTable
                title="RM & Direct Team Attendance"
                data={teamAttendance}
                theme={theme}
                exportFileName="AGM_Team_Attendance"
                searchPlaceholder="Search RM, region, date..."
                columns={[
                  { header: 'Date', render: (a) => <span className="font-bold">{a.date}</span>, exportValue: (a) => a.date },
                  { header: 'Member', render: (a) => `${a.user?.name || '—'} (${a.user?.role?.toUpperCase() || ''})`, exportValue: (a) => a.user?.name || '' },
                  { header: 'Region', render: (a) => a.user?.region || '—', exportValue: (a) => a.user?.region || '' },
                  { header: 'Status', accessor: 'status' },
                  { header: 'Location', accessor: 'location' },
                ]}
              />

              <DataTable
                title="RM & Direct Team Leave Requests"
                data={teamLeaves}
                theme={theme}
                exportFileName="AGM_Team_Leaves"
                searchPlaceholder="Search RM, reason..."
                columns={[
                  { header: 'Member', render: (l) => l.user?.name || '—', exportValue: (l) => l.user?.name || '' },
                  { header: 'Type', accessor: 'leaveType' },
                  { header: 'Dates', render: (l) => `${l.fromDate} → ${l.toDate} (${l.totalDays}d)`, exportValue: (l) => `${l.fromDate} to ${l.toDate}` },
                  { header: 'Reason', accessor: 'reason' },
                  { header: 'Status', accessor: 'status' },
                  {
                    header: 'Action',
                    align: 'right',
                    exportable: false,
                    render: (l) =>
                      l.status === 'Pending' ? (
                        <div className="inline-flex gap-1.5">
                          <button onClick={() => handleReviewLeave(l._id, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">Approve</button>
                          <button onClick={() => handleReviewLeave(l._id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold cursor-pointer">Reject</button>
                        </div>
                      ) : (
                        <span className="text-slate-400">Reviewed</span>
                      ),
                  },
                ]}
              />
            </div>
          )}

          {activeTab !== 'team' && activeTab !== 'attendance' && activeTab !== 'catalog' && (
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
                <div className="flex flex-wrap items-center gap-2">
                  {data.dealers?.length > 0 && (
                    <button
                      onClick={() => setOrderModalOpen(true)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                    >
                      <Plus className="w-4 h-4" /> + Add Self-Approved Order
                    </button>
                  )}
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${theme.softBadge}`}>
                    Edit Rights Enabled
                  </span>
                </div>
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

      <FormModal open={orderModalOpen} onClose={() => setOrderModalOpen(false)} title="Add Self-Approved Order (AGM)" subtitle="Sent directly to Account Team for credit check & billing" theme={theme} maxWidth="max-w-2xl">
        <form onSubmit={handleCreateAgmOrder} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Select Party / Dealer</label>
            <SearchableSelect
              value={dealerId}
              onChange={setDealerId}
              placeholder="Select Party / Dealer"
              searchPlaceholder="Search firm..."
              options={(data.dealers || []).map((d) => ({ value: d._id, label: `${d.firmName} (${d.region})`, sublabel: d.name }))}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700">Order Products</label>
              <button type="button" onClick={() => setOrderItems([...orderItems, { productId: data.products[0]?._id || '', quantity: 10 }])} className={`inline-flex items-center gap-1 font-bold ${theme.accentText} cursor-pointer`}>
                <Plus className="w-4 h-4" /> Add Row
              </button>
            </div>
            {orderItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200/80">
                <SearchableSelect
                  className="col-span-8"
                  value={item.productId}
                  onChange={(val) => {
                    const next = [...orderItems];
                    next[idx].productId = val;
                    setOrderItems(next);
                  }}
                  options={(data.products || []).map((p) => ({ value: p._id, label: `${p.name} (${p.packType || ''} ${p.outerBag || p.unit}) — ₹${p.unitPrice}` }))}
                />
                <input type="number" min="1" required value={item.quantity} onChange={(e) => { const next = [...orderItems]; next[idx].quantity = Number(e.target.value); setOrderItems(next); }} className="col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-2" />
                <button type="button" disabled={orderItems.length === 1} onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))} className="col-span-1 text-red-500 flex justify-center cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
          <textarea rows="2" value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} placeholder="Order notes..." className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOrderModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} cursor-pointer`}>Self-Approve & Send to Accounts</button>
          </div>
        </form>
      </FormModal>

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
