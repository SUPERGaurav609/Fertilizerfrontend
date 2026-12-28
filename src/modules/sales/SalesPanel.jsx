import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  PlusCircle,
  ClipboardList,
  Plus,
  Trash2,
  Eye,
  Clock,
  AlertTriangle,
  IndianRupee,
  MapPin,
  Camera,
  Upload,
  Gauge,
  RefreshCw,
  Wallet,
  Building2,
  Truck,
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

const theme = PANEL_THEMES.sales;

export default function SalesPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, todayAttendance: null, dealers: [], products: [], recentOrders: [] });
  const [orders, setOrders] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [collectionPlans, setCollectionPlans] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Modal states
  const [openModal, setOpenModal] = useState(null); // 'attendance' | 'order' | 'collection' | 'dealer'

  // Attendance form (Punch-In / Punch-Out with GPS & Meter Reading)
  const [attForm, setAttForm] = useState({
    location: '',
    lat: undefined,
    lng: undefined,
    meterReading: '',
    meterPhoto: '',
    notes: '',
    status: 'Present',
  });
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [attError, setAttError] = useState('');
  const [photoPreviewModal, setPhotoPreviewModal] = useState(null);

  // Add Dealer form
  const [dealerForm, setDealerForm] = useState({
    firmName: '',
    name: '',
    phone: '',
    gstNumber: '',
    region: '',
    address: '',
  });
  const [returnToOrder, setReturnToOrder] = useState(false);

  // Collection Plan form
  const [planForm, setPlanForm] = useState({
    planDate: new Date().toISOString().split('T')[0],
    dealerId: '',
    plannedAmount: '',
    expectedMode: 'NEFT/RTGS',
    salesRemarks: '',
  });
  // Add Order form
  const [dealerId, setDealerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 10 }]);
  const [notes, setNotes] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    try {
      const [dashRes, ordRes, attRes, planRes] = await Promise.all([
        api.get('/sales/dashboard'),
        api.get('/sales/orders'),
        api.get('/sales/attendance'),
        api.get('/sales/collection-plans'),
      ]);
      setData(dashRes.data);
      setOrders(ordRes.data.orders);
      setAttendance(attRes.data.records);
      setCollectionPlans(planRes.data.plans || []);
      if (dashRes.data.dealers.length && !dealerId) {
        setDealerId(dashRes.data.dealers[0]._id);
        setDeliveryAddress(dashRes.data.dealers[0].address || '');
        setPlanForm((p) => ({ ...p, dealerId: dashRes.data.dealers[0]._id }));
      }
      if (dashRes.data.products.length && !orderItems[0].productId) {
        setOrderItems([{ productId: dashRes.data.products[0]._id, quantity: 20 }]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const detectLocation = async () => {
    setGeoLoading(true);
    setGeoError('');
    try {
      const { lat, lng, address } = await getCurrentLocationWithAddress();
      setAttForm((prev) => ({ ...prev, lat, lng, location: address }));
    } catch (err) {
      setGeoError(err.message || 'Unable to fetch GPS location. You can enter route manually.');
    } finally {
      setGeoLoading(false);
    }
  };

  const openAttendanceModal = () => {
    setAttError('');
    setAttForm({
      location: '',
      lat: undefined,
      lng: undefined,
      meterReading: '',
      meterPhoto: '',
      notes: '',
      status: 'Present',
    });
    setOpenModal('attendance');
    detectLocation();
  };

  const handleMeterPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setAttForm((prev) => ({ ...prev, meterPhoto: dataUrl }));
      setAttError('');
    } catch {
      setAttError('Could not process image. Please try another photo.');
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setAttError('');
    try {
      const res = await api.post('/sales/attendance', attForm);
      setOpenModal(null);
      showToast(res.data.message);
      loadAll();
    } catch (err) {
      setAttError(err.response?.data?.message || 'Failed to mark attendance');
    }
  };

  const handleCreateCollectionPlan = async (e) => {
    e.preventDefault();
    const res = await api.post('/sales/collection-plans', planForm);
    setPlanForm({ ...planForm, plannedAmount: '', salesRemarks: '' });
    setOpenModal(null);
    showToast(res.data.message);
    loadAll();
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/sales/orders', {
        dealerId,
        items: orderItems,
        notes,
        deliveryAddress,
      });
      setNotes('');
      setOpenModal(null);
      showToast(`${res.data.order.orderNumber} submitted to Regional Manager!`);
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedTotal = orderItems.reduce((sum, item) => {
    const p = data.products.find((pr) => pr._id === item.productId);
    if (!p) return sum;
    const base = p.unitPrice * (Number(item.quantity) || 0);
    return sum + base + (base * (p.gstPercent || 5)) / 100;
  }, 0);

  // Dispatched orders for Flash Report
  const dispatchedOrders = orders.filter((o) => ['partially_dispatched', 'dispatched'].includes(o.status));
  const selectedDealerObj = (data.dealers || []).find((d) => d._id === dealerId);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'distributors', label: 'My Distributors', icon: Building2, badge: data.dealers?.length || 0 },
    { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck },
    { id: 'collection', label: 'Collection Plan', icon: Wallet, badge: collectionPlans.length },
    { id: 'orders', label: 'My Orders', icon: ClipboardList, badge: orders.length },
  ];

  const dealerColumns = [
    {
      header: 'Distributor / Firm',
      render: (d) => (
        <div>
          <p className="font-bold text-slate-800">{d.firmName}</p>
          <p className="text-[11px] text-slate-400">{d.name}</p>
        </div>
      ),
      exportValue: (d) => `${d.firmName} (${d.name})`,
    },
    { header: 'Mobile', accessor: 'phone' },
    { header: 'Region', accessor: 'region' },
    { header: 'Address', render: (d) => <span className="text-slate-600 line-clamp-2 max-w-xs">{d.address || '—'}</span>, exportValue: (d) => d.address || '' },
    {
      header: 'Pending Dues (INR)',
      align: 'right',
      render: (d) => (
        <span className={`font-extrabold ${d.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
          {formatINR(d.pendingDues)}
        </span>
      ),
      exportValue: (d) => d.pendingDues || 0,
    },
  ];

  const orderColumns = [
    { header: 'Order #', render: (o) => <span className="font-bold text-slate-800">{o.orderNumber}</span>, exportValue: (o) => o.orderNumber },
    { header: 'Date', render: (o) => new Date(o.createdAt).toLocaleDateString(), exportValue: (o) => new Date(o.createdAt).toLocaleDateString() },
    { header: 'Dealer', render: (o) => <span className="font-medium">{o.dealer?.firmName}</span>, exportValue: (o) => o.dealer?.firmName || '' },
    { header: 'Total (INR)', render: (o) => <span className="font-bold">{formatINR(o.totalAmount)}</span>, exportValue: (o) => o.totalAmount },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} />, exportValue: (o) => ORDER_STATUS_META[o.status]?.label || o.status },
    {
      header: 'Invoice / Slips',
      render: (o) => (
        <span className="text-slate-600">
          {o.invoiceNumber ? `${o.invoiceNumber} • ` : ''}
          {o.dispatchSlips?.length ? `${o.dispatchSlips.length} Slip(s)` : '—'}
        </span>
      ),
      exportValue: (o) => `${o.invoiceNumber || ''} ${o.dispatchSlips?.length ? `(${o.dispatchSlips.length} Slips)` : ''}`.trim(),
    },
    {
      header: 'Action',
      align: 'right',
      exportable: false,
      render: (o) => (
        <button
          onClick={() => setSelectedOrder(o)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> Track
        </button>
      ),
    },
  ];

  const attendanceColumns = [
    { header: 'Date', render: (r) => <span className="font-bold">{r.date}</span>, exportValue: (r) => r.date },
    {
      header: 'Status',
      render: (r) => <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${theme.softBadge}`}>{r.status}</span>,
      exportValue: (r) => r.status,
    },
    {
      header: 'Start / End Meter',
      render: (r) => (
        <div className="text-[11px]">
          <p>Start: <strong>{r.startMeterReading ?? '—'} km</strong></p>
          <p>End: <strong>{r.endMeterReading ?? '—'} km</strong></p>
        </div>
      ),
      exportValue: (r) => `Start: ${r.startMeterReading ?? '-'} km | End: ${r.endMeterReading ?? '-'} km`,
    },
    {
      header: 'Distance',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
          {r.distanceKm || 0} km
        </span>
      ),
      exportValue: (r) => `${r.distanceKm || 0} km`,
    },
    {
      header: 'Location (GPS)',
      render: (r) => (
        <div className="max-w-[200px]">
          <p className="truncate text-slate-700" title={r.location}>{r.location}</p>
          {r.checkInLat && r.checkInLng && (
            <a
              href={`https://maps.google.com/?q=${r.checkInLat},${r.checkInLng}`}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-bold text-amber-700 hover:underline inline-flex items-center gap-0.5"
            >
              <MapPin className="w-3 h-3" /> Map Pin
            </a>
          )}
        </div>
      ),
      exportValue: (r) => r.location || '',
    },
    {
      header: 'Meter Photos',
      exportable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.startMeterPhoto && (
            <button
              type="button"
              onClick={() => setPhotoPreviewModal({ title: `Start Meter (${r.startMeterReading} km)`, src: r.startMeterPhoto })}
              className="w-9 h-9 rounded-lg border border-slate-200 overflow-hidden hover:ring-2 hover:ring-amber-400 cursor-pointer"
              title="View Start Meter Photo"
            >
              <img src={r.startMeterPhoto} alt="Start Meter" className="w-full h-full object-cover" />
            </button>
          )}
          {r.endMeterPhoto && (
            <button
              type="button"
              onClick={() => setPhotoPreviewModal({ title: `End Meter (${r.endMeterReading} km)`, src: r.endMeterPhoto })}
              className="w-9 h-9 rounded-lg border border-slate-200 overflow-hidden hover:ring-2 hover:ring-amber-400 cursor-pointer"
              title="View End Meter Photo"
            >
              <img src={r.endMeterPhoto} alt="End Meter" className="w-full h-full object-cover" />
            </button>
          )}
          {!r.startMeterPhoto && !r.endMeterPhoto && <span className="text-slate-400">—</span>}
        </div>
      ),
    },
    { header: 'Check-In / Out', render: (r) => `${new Date(r.checkInTime).toLocaleTimeString()} / ${r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '—'}`, exportValue: (r) => `${new Date(r.checkInTime).toLocaleTimeString()} / ${r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '-'}` },
  ];

  return (
    <PanelLayout theme={theme} navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {toast && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading Sales Executive Portal...</div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Today's Orders" value={data.stats.todayOrdersCount || 0} icon={PlusCircle} theme={theme} />
                <StatCard label="In Approval Chain" value={data.stats.pendingReview || 0} icon={Clock} theme={theme} />
                <StatCard label="Dues Hold Alerts" value={data.stats.duesHold || 0} icon={AlertTriangle} theme={theme} alert={data.stats.duesHold > 0} />
                <StatCard label="Total Order Value" value={formatINR(data.stats.totalValue)} icon={IndianRupee} theme={theme} />
              </div>

              <div className={`bg-white/95 rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.cardBorder}`}>
                <div className="flex items-center gap-3.5">
                  <div className={`p-3 rounded-xl border ${theme.softBadge}`}>
                    <CalendarCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {data.todayAttendance
                        ? data.todayAttendance.checkOutTime
                          ? `Punched Out Today • Distance: ${data.todayAttendance.distanceKm || 0} km`
                          : `Punched In (Start Meter: ${data.todayAttendance.startMeterReading ?? '—'} km)`
                        : 'Daily Punch-In Pending'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {data.todayAttendance
                        ? `Checked in at ${new Date(data.todayAttendance.checkInTime).toLocaleTimeString()} • ${data.todayAttendance.location}`
                        : 'Punch in with your live GPS location, meter reading & meter photo.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={openAttendanceModal}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                  >
                    {data.todayAttendance ? 'Punch Out (End Meter)' : 'Punch In (Start Meter)'}
                  </button>
                  <button
                    onClick={() => setOpenModal('order')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" /> Add Today Order
                  </button>
                </div>
              </div>

              {/* Dispatch Flash Report */}
              {dispatchedOrders.length > 0 && (
                <div className="bg-teal-50/90 rounded-2xl border border-teal-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-teal-700" /> Flash Report — Dispatched Orders ({dispatchedOrders.length})
                    </h3>
                    <span className="text-[11px] font-semibold text-teal-700">Live from Factory</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {dispatchedOrders.slice(0, 4).map((o) => {
                      const latestSlip = o.dispatchSlips?.[o.dispatchSlips.length - 1];
                      return (
                        <div key={o._id} className="bg-white rounded-xl border border-teal-200/80 p-3 text-xs flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{o.orderNumber} • {o.dealer?.firmName}</p>
                            <p className="text-[11px] text-teal-800 mt-0.5">
                              {latestSlip ? `Vehicle: ${latestSlip.vehicleNumber} • Driver: ${latestSlip.driverName} • ${latestSlip.dispatchedQty} Units` : o.status}
                            </p>
                          </div>
                          <button
                            onClick={() => setSelectedOrder(o)}
                            className="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-800 font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            View
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <DataTable
                title={`My Assigned Distributors (${data.dealers?.length || 0})`}
                subtitle="Distributors mapped to your login by Admin for order booking and payment collection"
                columns={dealerColumns}
                data={data.dealers || []}
                theme={theme}
                exportFileName="My_Assigned_Distributors"
                searchPlaceholder="Search firm, owner, mobile, address..."
              />

              <DataTable
                title="My Orders & Status Updates"
                subtitle="Track approval, dues hold, invoicing, and factory dispatch slips"
                columns={orderColumns}
                data={orders}
                theme={theme}
                exportFileName="Sales_My_Orders"
                searchPlaceholder="Search order #, dealer, status..."
                headerActions={
                  <button
                    onClick={() => setOpenModal('order')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" /> Add Today Order
                  </button>
                }
              />
            </>
          )}

          {activeTab === 'distributors' && (
            <DataTable
              title={`My Assigned Distributors (${data.dealers?.length || 0})`}
              subtitle="Only distributors assigned to you by Admin are visible here"
              columns={dealerColumns}
              data={data.dealers || []}
              theme={theme}
              exportFileName="My_Assigned_Distributors"
              searchPlaceholder="Search firm, owner, mobile, address..."
            />
          )}

          {activeTab === 'attendance' && (
            <DataTable
              title="Attendance History"
              subtitle="Daily field check-in and check-out logs"
              columns={attendanceColumns}
              data={attendance}
              theme={theme}
              exportFileName="Sales_Attendance_History"
              searchPlaceholder="Search date, location, status..."
              headerActions={
                <button
                  onClick={openAttendanceModal}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  <CalendarCheck className="w-4 h-4" /> {data.todayAttendance ? 'Punch Out (End Meter)' : 'Punch In (Start Meter)'}
                </button>
              }
            />
          )}

          {activeTab === 'collection' && (
            <DataTable
              title="Daily Collection Plans"
              subtitle="Plan how much payment you will collect today; Regional Manager verifies & records actual collection."
              data={collectionPlans}
              theme={theme}
              exportFileName="Sales_Collection_Plans"
              searchPlaceholder="Search date, dealer, status..."
              headerActions={
                <button
                  onClick={() => setOpenModal('collection')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  <Plus className="w-4 h-4" /> Add Collection Plan
                </button>
              }
              columns={[
                { header: 'Plan Date', render: (p) => <span className="font-bold">{p.planDate}</span>, exportValue: (p) => p.planDate },
                { header: 'Dealer / Party', render: (p) => <span className="font-semibold">{p.dealer?.firmName}</span>, exportValue: (p) => p.dealer?.firmName || '' },
                { header: 'Planned (INR)', render: (p) => <span className="font-bold">{formatINR(p.plannedAmount)}</span>, exportValue: (p) => p.plannedAmount },
                { header: 'Actual Collected (INR)', render: (p) => <span className="font-extrabold text-emerald-700">{formatINR(p.actualCollectedAmount)}</span>, exportValue: (p) => p.actualCollectedAmount || 0 },
                { header: 'Mode', accessor: 'expectedMode' },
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
                { header: 'RM Remarks', render: (p) => p.rmRemarks || '—', exportValue: (p) => p.rmRemarks || '' },
              ]}
            />
          )}

          {activeTab === 'orders' && (
            <DataTable
              title="Previous Order Updates (Read-Only)"
              subtitle="Track approval, dues hold, invoicing, and factory dispatch slips"
              columns={orderColumns}
              data={orders}
              theme={theme}
              exportFileName="Sales_Previous_Orders"
              searchPlaceholder="Search order #, dealer, status..."
              headerActions={
                <button
                  onClick={() => setOpenModal('order')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  <Plus className="w-4 h-4" /> Add Today Order
                </button>
              }
            />
          )}
        </div>
      )}

      {/* Modal: Punch-In / Punch-Out with GPS & Meter Reading */}
      <FormModal
        open={openModal === 'attendance'}
        onClose={() => setOpenModal(null)}
        title={data.todayAttendance ? 'Punch Out — End Meter & Location' : 'Punch In — Start Meter & Location'}
        subtitle={
          data.todayAttendance
            ? `Start Meter Reading: ${data.todayAttendance.startMeterReading ?? 0} km`
            : 'Auto-captures GPS location + requires Meter Reading & Photo'
        }
        theme={theme}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleMarkAttendance} className="space-y-3.5 text-xs">
          {attError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
              {attError}
            </div>
          )}

          {/* Live GPS Location */}
          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" /> Live GPS Location
              </span>
              <button
                type="button"
                onClick={detectLocation}
                disabled={geoLoading}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${geoLoading ? 'animate-spin' : ''}`} />
                {geoLoading ? 'Detecting...' : 'Refresh GPS'}
              </button>
            </div>
            {geoError && <p className="text-[11px] text-red-600">{geoError}</p>}
            <input
              type="text"
              required
              value={attForm.location}
              onChange={(e) => setAttForm({ ...attForm, location: e.target.value })}
              className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
              placeholder={geoLoading ? 'Fetching GPS address...' : 'Detected location / route'}
            />
            {attForm.lat && attForm.lng && (
              <p className="text-[10px] text-slate-500">
                Coordinates: {attForm.lat}, {attForm.lng}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-amber-600" />
                {data.todayAttendance ? 'End Meter Reading (km) *' : 'Start Meter Reading (km) *'}
              </label>
              <input
                type="number"
                step="0.1"
                min={data.todayAttendance?.startMeterReading || 0}
                required
                value={attForm.meterReading}
                onChange={(e) => setAttForm({ ...attForm, meterReading: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                placeholder="e.g., 45210"
              />
              {data.todayAttendance && attForm.meterReading !== '' && (
                <p className="mt-1 text-[11px] font-bold text-emerald-700">
                  Today's Distance: {Math.max(0, Math.round((Number(attForm.meterReading) - (data.todayAttendance.startMeterReading || 0)) * 10) / 10)} km
                </p>
              )}
            </div>

            {!data.todayAttendance && (
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Work Status</label>
                <select value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                  <option value="Present">Present (Field Visit)</option>
                  <option value="Field Tour">Outstation Field Tour</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>
            )}
          </div>

          {/* Camera Click OR Upload Meter Photo */}
          {selectedDealerObj && (
            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <div>
                <p className="text-[11px] text-slate-500">Credit Limit (Accounts)</p>
                <p className="font-extrabold text-slate-900">{formatINR(selectedDealerObj.creditLimit || 0)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Pending Dues</p>
                <p className={`font-extrabold ${selectedDealerObj.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatINR(selectedDealerObj.pendingDues || 0)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Available Credit</p>
                <p className="font-extrabold text-amber-800">
                  {formatINR(Math.max(0, (selectedDealerObj.creditLimit || 0) - (selectedDealerObj.pendingDues || 0)))}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block font-semibold text-slate-600">
              {data.todayAttendance ? 'End Meter Photo (Camera or Upload) *' : 'Start Meter Photo (Camera or Upload) *'}
            </label>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer">
                <Camera className="w-4 h-4" /> Click Camera Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleMeterPhotoChange}
                  className="hidden"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer">
                <Upload className="w-4 h-4" /> Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleMeterPhotoChange}
                  className="hidden"
                />
              </label>
            </div>
            {attForm.meterPhoto && (
              <div className="mt-2 relative w-full h-40 rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                <img src={attForm.meterPhoto} alt="Meter Preview" className="w-full h-full object-contain" />
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Visit Notes</label>
            <textarea rows="2" value={attForm.notes} onChange={(e) => setAttForm({ ...attForm, notes: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Dealers visited or route summary" />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {data.todayAttendance ? 'Confirm Punch Out' : 'Confirm Punch In'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Meter Photo Lightbox Modal */}
      <FormModal
        open={!!photoPreviewModal}
        onClose={() => setPhotoPreviewModal(null)}
        title={photoPreviewModal?.title || 'Meter Photo'}
        theme={theme}
        maxWidth="max-w-lg"
      >
        {photoPreviewModal && (
          <img src={photoPreviewModal.src} alt={photoPreviewModal.title} className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200" />
        )}
      </FormModal>

      {/* Modal: Add Daily Collection Plan */}
      <FormModal open={openModal === 'collection'} onClose={() => setOpenModal(null)} title="Add Daily Collection Plan" subtitle="Set today's collection target for Regional Manager verification" theme={theme}>
        <form onSubmit={handleCreateCollectionPlan} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Plan Date *</label>
              <input type="date" required value={planForm.planDate} onChange={(e) => setPlanForm({ ...planForm, planDate: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Expected Payment Mode</label>
              <select value={planForm.expectedMode} onChange={(e) => setPlanForm({ ...planForm, expectedMode: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                <option value="NEFT/RTGS">NEFT/RTGS</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Party / Dealer *</label>
            <SearchableSelect
              value={planForm.dealerId}
              onChange={(val) => setPlanForm({ ...planForm, dealerId: val })}
              placeholder="Select Party / Dealer"
              searchPlaceholder="Search firm, region..."
              options={data.dealers.map((d) => ({
                value: d._id,
                label: `${d.firmName} (${d.region})`,
                sublabel: d.pendingDues > 0 ? `Pending Dues: ${formatINR(d.pendingDues)}` : d.name,
              }))}
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Planned Collection Amount (₹) *</label>
            <input type="number" required min="1" value={planForm.plannedAmount} onChange={(e) => setPlanForm({ ...planForm, plannedAmount: e.target.value })} placeholder="e.g., 25000" className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Notes / Remarks</label>
            <textarea rows="2" value={planForm.salesRemarks} onChange={(e) => setPlanForm({ ...planForm, salesRemarks: e.target.value })} placeholder="Expected visit time or promise note..." className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Submit Collection Plan</button>
          </div>
        </form>
      </FormModal>

      {/* Modal: Add Today Order */}
      <FormModal open={openModal === 'order'} onClose={() => setOpenModal(null)} title="Add Today Order" subtitle="Submitted orders go directly to Regional Manager (RM) for review" theme={theme} maxWidth="max-w-2xl">
        <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Select Party / Dealer</label>
              <SearchableSelect
                value={dealerId}
                onChange={(val) => {
                  setDealerId(val);
                  const d = data.dealers.find((dl) => dl._id === val);
                  if (d) setDeliveryAddress(d.address || '');
                }}
                placeholder="Select Party / Dealer"
                searchPlaceholder="Search firm, region..."
                options={data.dealers.map((d) => ({
                  value: d._id,
                  label: `${d.firmName} (${d.region})`,
                  sublabel: d.pendingDues > 0 ? `Pending Dues: ${formatINR(d.pendingDues)}` : d.name,
                }))}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Delivery Address</label>
              <input type="text" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>

          {selectedDealerObj && (
            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <div>
                <p className="text-[11px] text-slate-500">Credit Limit (Accounts)</p>
                <p className="font-extrabold text-slate-900">{formatINR(selectedDealerObj.creditLimit || 0)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Pending Dues</p>
                <p className={`font-extrabold ${selectedDealerObj.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatINR(selectedDealerObj.pendingDues || 0)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Available Credit</p>
                <p className="font-extrabold text-amber-800">
                  {formatINR(Math.max(0, (selectedDealerObj.creditLimit || 0) - (selectedDealerObj.pendingDues || 0)))}
                </p>
              </div>
            </div>
          )}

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
                  searchPlaceholder="Search product name, pack, rate..."
                  options={data.products.map((p) => ({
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
            <label className="block font-semibold text-slate-600 mb-1">Remarks / Instructions</label>
            <textarea rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Urgency, transport preference..." />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div>
              <p className="text-slate-500">Estimated Total (incl. GST)</p>
              <p className="text-lg font-extrabold text-slate-900">{formatINR(estimatedTotal)}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
                {submitting ? 'Submitting...' : 'Submit Order'}
              </button>
            </div>
          </div>
        </form>
      </FormModal>

      {/* Modal: Add Party / Dealer */}
      <FormModal open={openModal === 'dealer'} onClose={() => { setOpenModal(returnToOrder ? 'order' : null); setReturnToOrder(false); }} title="Add New Party / Dealer" subtitle="Onboard a new dealer directly from the Sales Executive panel" theme={theme}>
        <form onSubmit={handleAddDealer} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Firm / Shop Name *</label>
            <input type="text" required value={dealerForm.firmName} onChange={(e) => setDealerForm({ ...dealerForm, firmName: e.target.value })} placeholder="e.g., Kisan Agro Center" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Owner Name *</label>
              <input type="text" required value={dealerForm.name} onChange={(e) => setDealerForm({ ...dealerForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Phone *</label>
              <input type="text" required value={dealerForm.phone} onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">GST Number</label>
              <input type="text" value={dealerForm.gstNumber} onChange={(e) => setDealerForm({ ...dealerForm, gstNumber: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Region / Area</label>
              <input type="text" value={dealerForm.region} onChange={(e) => setDealerForm({ ...dealerForm, region: e.target.value })} placeholder="e.g., Lucknow North" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Delivery Address</label>
            <input type="text" value={dealerForm.address} onChange={(e) => setDealerForm({ ...dealerForm, address: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setOpenModal(returnToOrder ? 'order' : null); setReturnToOrder(false); }} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Save Party / Dealer</button>
          </div>
        </form>
      </FormModal>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          userRole="sales"
          theme={theme}
        />
      )}
    </PanelLayout>
  );
}
