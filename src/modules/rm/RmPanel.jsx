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
  Plus,
  Trash2,
  Users,
  CalendarCheck,
  Package,
  MapPin,
  Camera,
  Upload,
  Gauge,
  RefreshCw,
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
import { getCurrentLocationWithAddress, compressImageToDataUrl } from '../../utils/imageAndGeo';

const theme = PANEL_THEMES.rm;

export default function RmPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], products: [], dealers: [], teamDealers: [], salesTeam: [] });
  const [collectionPlans, setCollectionPlans] = useState([]);
  const [teamAttendance, setTeamAttendance] = useState([]);
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [myAttendance, setMyAttendance] = useState([]);
  const [attEditModal, setAttEditModal] = useState(null);
  const [attEditForm, setAttEditForm] = useState({ status: 'Present', notes: '' });
  const [rmPunchModal, setRmPunchModal] = useState(false);
  const [rmPunchForm, setRmPunchForm] = useState({ location: '', lat: undefined, lng: undefined, meterReading: '', meterPhoto: '', notes: '', status: 'Present' });
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [rmPunchError, setRmPunchError] = useState('');
  const [verifyModal, setVerifyModal] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ actualCollectedAmount: '', status: 'Verified', rmRemarks: '' });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [dealerId, setDealerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 10 }]);
  const [orderNotes, setOrderNotes] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadData = async () => {
    try {
      const [res, planRes, attRes, leaveRes, myAttRes] = await Promise.all([
        api.get('/rm/dashboard'),
        api.get('/rm/collection-plans'),
        api.get('/rm/team-attendance'),
        api.get('/rm/team-leaves'),
        api.get('/rm/my-attendance'),
      ]);
      setData(res.data);
      setCollectionPlans(planRes.data.plans || []);
      setTeamAttendance(attRes.data.records || []);
      setTeamLeaves(leaveRes.data.leaves || []);
      setMyAttendance(myAttRes.data.records || []);
      if (res.data.dealers?.length && !dealerId) {
        setDealerId(res.data.dealers[0]._id);
        setDeliveryAddress(res.data.dealers[0].address || '');
      }
      if (res.data.products?.length && !orderItems[0].productId) {
        setOrderItems([{ productId: res.data.products[0]._id, quantity: 10 }]);
      }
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

  const handleCreateRmOrder = async (e) => {
    e.preventDefault();
    const res = await api.post('/rm/orders', {
      dealerId,
      items: orderItems,
      notes: orderNotes,
      deliveryAddress,
    });
    setOrderModalOpen(false);
    setOrderNotes('');
    showToast(res.data.message);
    loadData();
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayRmAtt = myAttendance.find((a) => a.date === todayStr);

  const detectRmLocation = async () => {
    setGeoLoading(true);
    setGeoError('');
    try {
      const { lat, lng, address } = await getCurrentLocationWithAddress();
      setRmPunchForm((prev) => ({ ...prev, lat, lng, location: address }));
    } catch (err) {
      setGeoError(err.message || 'Unable to fetch GPS location');
    } finally {
      setGeoLoading(false);
    }
  };

  const openRmPunchModal = () => {
    setRmPunchError('');
    setRmPunchForm({ location: '', lat: undefined, lng: undefined, meterReading: '', meterPhoto: '', notes: '', status: 'Present' });
    setRmPunchModal(true);
    detectRmLocation();
  };

  const handleRmPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    setRmPunchForm((prev) => ({ ...prev, meterPhoto: dataUrl }));
  };

  const handleRmPunch = async (e) => {
    e.preventDefault();
    setRmPunchError('');
    try {
      const res = await api.post('/rm/my-attendance', rmPunchForm);
      setRmPunchModal(false);
      showToast(res.data.message);
      loadData();
    } catch (err) {
      setRmPunchError(err.response?.data?.message || 'Failed to mark RM attendance');
    }
  };

  const handleUpdateTeamAttendance = async (e) => {
    e.preventDefault();
    const res = await api.put(`/rm/team-attendance/${attEditModal._id}`, attEditForm);
    setAttEditModal(null);
    showToast(res.data.message);
    loadData();
  };

  const handleReviewTeamLeave = async (id, status) => {
    const res = await api.post(`/rm/team-leaves/${id}/review`, { status });
    showToast(res.data.message);
    loadData();
  };

  const pendingOrders = data.orders.filter((o) => o.status === 'pending_rm');
  const pendingPlansCount = collectionPlans.filter((p) => p.status === 'Pending Verification').length;
  const pendingLeavesCount = teamLeaves.filter((l) => l.status === 'Pending').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Manage Sales Orders', icon: ClipboardCheck, badge: pendingOrders.length },
    { id: 'team', label: 'My Sales Team', icon: Users, badge: data.salesTeam?.length || 0 },
    { id: 'catalog', label: 'Products & Distributors', icon: Package },
    { id: 'attendance', label: 'Team Attendance & Leaves', icon: CalendarCheck, badge: pendingLeavesCount },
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

          {activeTab === 'attendance' ? (
            <div className="space-y-6">
              <div className={`bg-white/95 rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.cardBorder}`}>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">RM Attendance (Reported to AGM)</h3>
                  <p className="text-xs text-slate-500">
                    {todayRmAtt
                      ? todayRmAtt.checkOutTime
                        ? `Checked Out • Distance: ${todayRmAtt.distanceKm || 0} km`
                        : `Punched In (Start Meter: ${todayRmAtt.startMeterReading ?? '—'} km)`
                      : 'Today Punch-In Pending'}
                  </p>
                </div>
                <button
                  onClick={openRmPunchModal}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  {todayRmAtt ? 'Check-Out (Closing Meter & GPS)' : 'Punch-In (Start Meter & GPS)'}
                </button>
              </div>

              <DataTable
                title="Sales Team Attendance (Modifiable by RM)"
                data={teamAttendance}
                theme={theme}
                exportFileName="RM_Team_Attendance"
                searchPlaceholder="Search sales person, date, location..."
                columns={[
                  { header: 'Date', render: (a) => <span className="font-bold">{a.date}</span>, exportValue: (a) => a.date },
                  { header: 'Sales Person', render: (a) => a.user?.name || '—', exportValue: (a) => a.user?.name || '' },
                  { header: 'Status', accessor: 'status' },
                  { header: 'Distance', render: (a) => `${a.distanceKm || 0} km`, exportValue: (a) => `${a.distanceKm || 0} km` },
                  { header: 'Location', accessor: 'location' },
                  {
                    header: 'Action',
                    align: 'right',
                    exportable: false,
                    render: (a) => (
                      <button
                        onClick={() => {
                          setAttEditModal(a);
                          setAttEditForm({ status: a.status, notes: a.notes || '' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                      >
                        Modify
                      </button>
                    ),
                  },
                ]}
              />

              <DataTable
                title="Sales Team Leave Requests"
                data={teamLeaves}
                theme={theme}
                exportFileName="RM_Team_Leaves"
                searchPlaceholder="Search sales person, reason..."
                columns={[
                  { header: 'Sales Person', render: (l) => l.user?.name || '—', exportValue: (l) => l.user?.name || '' },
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
                          <button onClick={() => handleReviewTeamLeave(l._id, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">Approve</button>
                          <button onClick={() => handleReviewTeamLeave(l._id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold cursor-pointer">Reject</button>
                        </div>
                      ) : (
                        <span className="text-slate-400">Reviewed</span>
                      ),
                  },
                ]}
              />
            </div>
          ) : activeTab === 'catalog' ? (
            <div className="space-y-6">
              <DataTable
                title={`Region Distributors (${(data.teamDealers || []).length})`}
                subtitle="Search distributors mapped to you and your Sales Team"
                data={data.teamDealers || []}
                theme={theme}
                exportFileName="RM_Region_Distributors"
                searchPlaceholder="Search firm, owner, sales person, phone..."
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
                subtitle="Search any PK Navratana product by name, pack, or rate"
                data={data.products || []}
                theme={theme}
                exportFileName="RM_Product_List"
                searchPlaceholder="Search product name, category, pack..."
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
          ) : activeTab === 'team' ? (
            <DataTable
              title={`My Sales Team (${data.salesTeam?.length || 0})`}
              subtitle="Sales Officers / ASMs / Trainees reporting to you and their assigned distributor counts"
              data={data.salesTeam || []}
              theme={theme}
              exportFileName="RM_Sales_Team"
              searchPlaceholder="Search name, designation, email..."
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
                { header: 'Assigned Distributors', render: (s) => <span className="font-bold text-amber-800">{s.distributorCount}</span>, exportValue: (s) => s.distributorCount },
                { header: 'Party Dues (INR)', render: (s) => formatINR(s.pendingDues), exportValue: (s) => s.pendingDues || 0 },
              ]}
            />
          ) : activeTab === 'collection' ? (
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
                <div className="flex flex-wrap items-center gap-2">
                  {data.dealers?.length > 0 && (
                    <button
                      onClick={() => setOrderModalOpen(true)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                    >
                      <Plus className="w-4 h-4" /> Add My Order ({data.dealers.length} Distributors)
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

      <FormModal
        open={rmPunchModal}
        onClose={() => setRmPunchModal(false)}
        title={todayRmAtt ? 'RM Check-Out — Closing Meter & GPS' : 'RM Punch-In — Start Meter & GPS'}
        subtitle={todayRmAtt ? `Start Meter: ${todayRmAtt.startMeterReading ?? 0} km` : 'Auto-captures GPS + Meter Reading & Photo'}
        theme={theme}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRmPunch} className="space-y-3.5 text-xs">
          {rmPunchError && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">{rmPunchError}</div>}
          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-amber-600" /> Live GPS Location</span>
              <button type="button" onClick={detectRmLocation} disabled={geoLoading} className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline cursor-pointer">
                <RefreshCw className={`w-3 h-3 ${geoLoading ? 'animate-spin' : ''}`} /> {geoLoading ? 'Detecting...' : 'Refresh GPS'}
              </button>
            </div>
            {geoError && <p className="text-[11px] text-red-600">{geoError}</p>}
            <input type="text" required value={rmPunchForm.location} onChange={(e) => setRmPunchForm({ ...rmPunchForm, location: e.target.value })} className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs" placeholder={geoLoading ? 'Fetching GPS address...' : 'Detected location'} />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-amber-600" /> {todayRmAtt ? 'Closing Meter Reading (km) *' : 'Start Meter Reading (km) *'}
            </label>
            <input type="number" step="0.1" min={todayRmAtt?.startMeterReading || 0} required value={rmPunchForm.meterReading} onChange={(e) => setRmPunchForm({ ...rmPunchForm, meterReading: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
          </div>
          <div className="space-y-2">
            <label className="block font-semibold text-slate-600">Meter Photo (Camera or Upload) *</label>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer">
                <Camera className="w-4 h-4" /> Click Camera Photo
                <input type="file" accept="image/*" capture="environment" onChange={handleRmPhotoChange} className="hidden" />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer">
                <Upload className="w-4 h-4" /> Upload Photo
                <input type="file" accept="image/*" onChange={handleRmPhotoChange} className="hidden" />
              </label>
            </div>
            {rmPunchForm.meterPhoto && <img src={rmPunchForm.meterPhoto} alt="Meter" className="w-full h-36 object-contain rounded-xl border border-slate-200 bg-slate-50" />}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRmPunchModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} cursor-pointer`}>{todayRmAtt ? 'Confirm Check-Out' : 'Confirm Punch-In'}</button>
          </div>
        </form>
      </FormModal>

      <FormModal open={!!attEditModal} onClose={() => setAttEditModal(null)} title={`Modify Attendance — ${attEditModal?.user?.name || ''}`} theme={theme} maxWidth="max-w-sm">
        <form onSubmit={handleUpdateTeamAttendance} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Status</label>
            <select value={attEditForm.status} onChange={(e) => setAttEditForm({ ...attEditForm, status: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
              <option value="Present">Present</option>
              <option value="Field Tour">Field Tour</option>
              <option value="Half Day">Half Day</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Remarks</label>
            <textarea rows="2" value={attEditForm.notes} onChange={(e) => setAttEditForm({ ...attEditForm, notes: e.target.value })} className="w-full rounded-xl border border-slate-300 p-2.5" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAttEditModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-white font-bold ${theme.accentBg} cursor-pointer`}>Save</button>
          </div>
        </form>
      </FormModal>

      <FormModal open={orderModalOpen} onClose={() => setOrderModalOpen(false)} title="Add Order (My Distributors)" subtitle="Submitted orders go directly to AGM for approval" theme={theme} maxWidth="max-w-2xl">
        <form onSubmit={handleCreateRmOrder} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Select Party / Dealer</label>
              <SearchableSelect
                value={dealerId}
                onChange={(val) => {
                  setDealerId(val);
                  const d = (data.dealers || []).find((dl) => dl._id === val);
                  if (d) setDeliveryAddress(d.address || '');
                }}
                placeholder="Select Party / Dealer"
                searchPlaceholder="Search firm, region..."
                options={(data.dealers || []).map((d) => ({
                  value: d._id,
                  label: `${d.firmName} (${d.region})`,
                  sublabel: d.name,
                }))}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Delivery Address</label>
              <input type="text" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700">Order Products</label>
              <button
                type="button"
                onClick={() => setOrderItems([...orderItems, { productId: data.products[0]?._id || '', quantity: 10 }])}
                className={`inline-flex items-center gap-1 font-bold ${theme.accentText} cursor-pointer`}
              >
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
                  placeholder="Select Product"
                  searchPlaceholder="Search product name..."
                  options={(data.products || []).map((p) => ({
                    value: p._id,
                    label: `${p.name} (${p.packType || ''} ${p.outerBag || p.unit}) — ₹${p.unitPrice}`,
                    sublabel: p.category?.name || p.sku,
                  }))}
                />
                <input
                  type="number"
                  min="1"
                  required
                  value={item.quantity}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx].quantity = Number(e.target.value);
                    setOrderItems(next);
                  }}
                  className="col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                  placeholder="Qty"
                />
                <button
                  type="button"
                  disabled={orderItems.length === 1}
                  onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))}
                  className="col-span-1 text-red-500 hover:text-red-700 disabled:opacity-30 flex justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Remarks</label>
            <textarea rows="2" value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOrderModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Submit Order to AGM</button>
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
