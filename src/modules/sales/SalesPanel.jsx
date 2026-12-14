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

const theme = PANEL_THEMES.sales;

export default function SalesPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, todayAttendance: null, dealers: [], products: [], recentOrders: [] });
  const [orders, setOrders] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Modal states
  const [openModal, setOpenModal] = useState(null); // 'attendance' | 'order' | 'dealer'

  // Attendance form
  const [attForm, setAttForm] = useState({ location: 'Field Visit', notes: '', status: 'Present' });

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

  // Add Order form
  const [dealerId, setDealerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 10 }]);
  const [notes, setNotes] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    try {
      const [dashRes, ordRes, attRes] = await Promise.all([
        api.get('/sales/dashboard'),
        api.get('/sales/orders'),
        api.get('/sales/attendance'),
      ]);
      setData(dashRes.data);
      setOrders(ordRes.data.orders);
      setAttendance(attRes.data.records);
      if (dashRes.data.dealers.length && !dealerId) {
        setDealerId(dashRes.data.dealers[0]._id);
        setDeliveryAddress(dashRes.data.dealers[0].address || '');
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

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    const res = await api.post('/sales/attendance', attForm);
    setOpenModal(null);
    showToast(res.data.message);
    loadAll();
  };

  const handleAddDealer = async (e) => {
    e.preventDefault();
    const res = await api.post('/sales/dealers', dealerForm);
    const created = res.data.dealer;
    setDealerForm({ firmName: '', name: '', phone: '', gstNumber: '', region: '', address: '' });
    await loadAll();
    setDealerId(created._id);
    setDeliveryAddress(created.address || '');
    showToast(res.data.message);
    setOpenModal(returnToOrder ? 'order' : null);
    setReturnToOrder(false);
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

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck },
    { id: 'orders', label: 'My Orders', icon: ClipboardList, badge: orders.length },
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
    { header: 'Location', accessor: 'location' },
    { header: 'Check-In', render: (r) => new Date(r.checkInTime).toLocaleTimeString(), exportValue: (r) => new Date(r.checkInTime).toLocaleTimeString() },
    { header: 'Check-Out', render: (r) => (r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '—'), exportValue: (r) => (r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '—') },
    { header: 'Notes', render: (r) => r.notes || '—', exportValue: (r) => r.notes || '' },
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
                      {data.todayAttendance ? 'Attendance Marked for Today' : 'Daily Attendance Pending'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {data.todayAttendance
                        ? `Checked in at ${new Date(data.todayAttendance.checkInTime).toLocaleTimeString()} • ${data.todayAttendance.location}`
                        : 'Mark your field attendance before submitting today’s dealer orders.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setOpenModal('attendance')}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                  >
                    {data.todayAttendance ? 'Update / Check-Out' : 'Mark Attendance'}
                  </button>
                  <button
                    onClick={() => {
                      setReturnToOrder(false);
                      setOpenModal('dealer');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Party / Dealer
                  </button>
                  <button
                    onClick={() => setOpenModal('order')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" /> Add Today Order
                  </button>
                </div>
              </div>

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
                  onClick={() => setOpenModal('attendance')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  <CalendarCheck className="w-4 h-4" /> {data.todayAttendance ? 'Update / Check-Out' : 'Mark Attendance'}
                </button>
              }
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

      {/* Modal: Mark Attendance */}
      <FormModal open={openModal === 'attendance'} onClose={() => setOpenModal(null)} title="Mark Daily Attendance" subtitle="Record your field check-in or check-out" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleMarkAttendance} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Work Status</label>
            <select value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
              <option value="Present">Present (Field Visit)</option>
              <option value="Field Tour">Outstation Field Tour</option>
              <option value="Half Day">Half Day</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Route / Location</label>
            <input type="text" required value={attForm.location} onChange={(e) => setAttForm({ ...attForm, location: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="e.g., Sitapur Mandi Route" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Visit Notes</label>
            <textarea rows="3" value={attForm.notes} onChange={(e) => setAttForm({ ...attForm, notes: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Dealers visited or follow-up summary" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {data.todayAttendance ? 'Update / Check-Out' : 'Mark Check-In'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal: Add Today Order */}
      <FormModal open={openModal === 'order'} onClose={() => setOpenModal(null)} title="Add Today Order" subtitle="Submitted orders go directly to Regional Manager (RM) for review" theme={theme} maxWidth="max-w-2xl">
        <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-600">Select Party / Dealer</label>
                <button
                  type="button"
                  onClick={() => {
                    setReturnToOrder(true);
                    setOpenModal('dealer');
                  }}
                  className={`text-[11px] font-bold ${theme.accentText} hover:underline cursor-pointer`}
                >
                  + New Party
                </button>
              </div>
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
