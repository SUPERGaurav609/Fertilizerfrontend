import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Truck,
  Package,
  PlusCircle,
  Eye,
  CheckCircle2,
  ClipboardCheck,
  Info,
  FileSpreadsheet,
  Calendar,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../api/client';
import { PANEL_THEMES, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';

const theme = PANEL_THEMES.factory;

export default function FactoryPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], products: [] });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [slipModalOrder, setSlipModalOrder] = useState(null);
  const [slipForm, setSlipForm] = useState({
    vehicleNumber: '',
    driverName: '',
    driverPhone: '',
    batchNumber: '',
    itemsSummary: '',
    dispatchedQty: '',
    remarks: '',
    markComplete: false,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [summaryDate, setSummaryDate] = useState(new Date().toISOString().split('T')[0]);

  const loadData = async () => {
    try {
      const res = await api.get('/factory/dashboard');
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

  const handleGenerateSlip = async (e) => {
    e.preventDefault();
    const res = await api.post(`/factory/orders/${slipModalOrder._id}/dispatch-slip`, slipForm);
    setSlipModalOrder(null);
    setSlipForm({
      vehicleNumber: '',
      driverName: '',
      driverPhone: '',
      batchNumber: '',
      itemsSummary: '',
      dispatchedQty: '',
      remarks: '',
      markComplete: false,
    });
    showToast(res.data.message);
    loadData();
  };

  const handleDownloadLoadingSlip = (ord) => {
    const latestSlip = ord.dispatchSlips?.[ord.dispatchSlips.length - 1];
    const rows = (ord.items || []).map((item, idx) => ({
      'S.No': idx + 1,
      'Order Number': ord.orderNumber,
      'Invoice Number': ord.invoiceNumber || 'Pending',
      'Dealer / Party': ord.dealer?.firmName || '',
      'Delivery Address': ord.deliveryAddress || ord.dealer?.address || '',
      'Product Name': item.productName,
      'SKU': item.sku || '',
      'Unit / Pack': item.unit || '',
      'Ordered Qty': item.quantity,
      'Vehicle Number': latestSlip?.vehicleNumber || 'To Be Assigned',
      'Driver Name': latestSlip?.driverName || '',
      'Batch Number': latestSlip?.batchNumber || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Loading Slip');
    XLSX.writeFile(wb, `Loading_Slip_${ord.orderNumber}.xlsx`);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders & Dispatch Slips', icon: Truck, badge: data.stats.readyToDispatch || 0 },
    { id: 'day_end', label: 'Day End Loading Summary', icon: Calendar },
    { id: 'materials', label: 'Product / Material Visibility', icon: Package },
  ];

  // Party-Wise Day End Loading Summary
  const partyLoadingSummary = (() => {
    const map = new Map();
    for (const ord of data.orders || []) {
      const slipsForDate = (ord.dispatchSlips || []).filter((s) => {
        const d = s.dispatchedAt ? new Date(s.dispatchedAt).toISOString().split('T')[0] : '';
        return !summaryDate || d === summaryDate;
      });
      if (slipsForDate.length === 0) continue;

      const key = ord.dealer?._id || ord.dealer?.firmName || ord._id;
      if (!map.has(key)) {
        map.set(key, {
          _id: key,
          partyName: ord.dealer?.firmName || 'Unknown Party',
          region: ord.dealer?.region || ord.region || '',
          orderNumbers: new Set(),
          invoiceNumbers: new Set(),
          vehicles: new Set(),
          slipsCount: 0,
          totalQtyLoaded: 0,
          itemsList: [],
        });
      }
      const entry = map.get(key);
      entry.orderNumbers.add(ord.orderNumber);
      if (ord.invoiceNumber) entry.invoiceNumbers.add(ord.invoiceNumber);
      for (const s of slipsForDate) {
        entry.slipsCount += 1;
        entry.totalQtyLoaded += Number(s.dispatchedQty || 0);
        if (s.vehicleNumber) entry.vehicles.add(s.vehicleNumber);
        if (s.itemsSummary) entry.itemsList.push(s.itemsSummary);
      }
    }
    return Array.from(map.values()).map((e) => ({
      ...e,
      orderNumbersText: Array.from(e.orderNumbers).join(', '),
      invoiceNumbersText: Array.from(e.invoiceNumbers).join(', ') || '—',
      vehiclesText: Array.from(e.vehicles).join(', ') || '—',
      itemsText: e.itemsList.join(' | '),
    }));
  })();

  const orderColumns = [
    {
      header: 'Order / Invoice',
      render: (ord) => (
        <div>
          <p className="font-bold text-slate-800">{ord.orderNumber}</p>
          <p className="text-[11px] font-semibold text-teal-700">{ord.invoiceNumber}</p>
        </div>
      ),
      exportValue: (ord) => `${ord.orderNumber} / ${ord.invoiceNumber}`,
    },
    { header: 'Dealer', render: (ord) => <span className="font-medium">{ord.dealer?.firmName}</span>, exportValue: (ord) => ord.dealer?.firmName || '' },
    {
      header: 'Dispatched / Total Qty',
      render: (ord) => {
        const totalQty = ord.items.reduce((s, i) => s + i.quantity, 0);
        const dispQty = (ord.dispatchSlips || []).reduce((s, d) => s + d.dispatchedQty, 0);
        return <span className="font-semibold">{dispQty} / {totalQty} Bags</span>;
      },
      exportValue: (ord) => {
        const totalQty = ord.items.reduce((s, i) => s + i.quantity, 0);
        const dispQty = (ord.dispatchSlips || []).reduce((s, d) => s + d.dispatchedQty, 0);
        return `${dispQty} / ${totalQty}`;
      },
    },
    {
      header: 'Slips Issued',
      render: (ord) => (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${theme.softBadge}`}>
          {ord.dispatchSlips?.length || 0} Slip(s)
        </span>
      ),
      exportValue: (ord) => ord.dispatchSlips?.length || 0,
    },
    { header: 'Status', render: (ord) => <StatusBadge status={ord.status} />, exportValue: (ord) => ORDER_STATUS_META[ord.status]?.label || ord.status },
    {
      header: 'Actions',
      align: 'right',
      exportable: false,
      render: (ord) => {
        const totalQty = ord.items.reduce((s, i) => s + i.quantity, 0);
        const dispQty = (ord.dispatchSlips || []).reduce((s, d) => s + d.dispatchedQty, 0);
        return (
          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
            <button
              onClick={() => handleDownloadLoadingSlip(ord)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold cursor-pointer"
              title="Download Excel Loading Slip"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Loading Slip
            </button>
            <button
              onClick={() => setSelectedOrder(ord)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> View
            </button>
            <button
              onClick={() => {
                setSlipModalOrder(ord);
                setSlipForm({
                  vehicleNumber: '',
                  driverName: '',
                  driverPhone: '',
                  batchNumber: '',
                  itemsSummary: ord.items.map((i) => `${i.productName} (${i.quantity})`).join(', '),
                  dispatchedQty: Math.max(1, totalQty - dispQty),
                  remarks: '',
                  markComplete: false,
                });
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
            >
              <PlusCircle className="w-3.5 h-3.5" /> + Dispatch Slip
            </button>
          </div>
        );
      },
    },
  ];

  const materialColumns = [
    {
      header: 'Product / SKU',
      render: (p) => (
        <div>
          <p className="font-bold text-slate-800">{p.name}</p>
          <p className="text-[11px] text-slate-400">{p.sku}</p>
        </div>
      ),
      exportValue: (p) => `${p.name} (${p.sku})`,
    },
    { header: 'Category', render: (p) => p.category?.name || '—', exportValue: (p) => p.category?.name || '' },
    { header: 'Unit', accessor: 'unit' },
    {
      header: 'Availability',
      render: (p) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
            p.availabilityStatus === 'Available'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : p.availabilityStatus === 'Low Stock'
              ? 'bg-amber-100 text-amber-800 border-amber-200'
              : 'bg-red-100 text-red-800 border-red-200'
          }`}
        >
          {p.availabilityStatus}
        </span>
      ),
      exportValue: (p) => p.availabilityStatus,
    },
    { header: 'Plant / Bay Note', render: (p) => p.materialNote || 'Standard plant bay', exportValue: (p) => p.materialNote || 'Standard plant bay' },
  ];

  return (
    <PanelLayout theme={theme} navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {toast && (
        <div className="mb-4 p-3 rounded-xl bg-teal-600 text-white text-xs font-bold shadow-md">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading Factory Portal...</div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Ready to Dispatch" value={data.stats.readyToDispatch || 0} icon={ClipboardCheck} theme={theme} alert={data.stats.readyToDispatch > 0} />
              <StatCard label="Partially Dispatched" value={data.stats.partiallyDispatched || 0} icon={Truck} theme={theme} />
              <StatCard label="Fully Dispatched" value={data.stats.fullyDispatched || 0} icon={CheckCircle2} theme={theme} />
              <StatCard label="Total Slips Issued" value={data.stats.totalDispatchSlips || 0} icon={Package} theme={theme} />
            </div>
          )}

          {(activeTab === 'dashboard' || activeTab === 'orders') && (
            <DataTable
              title="Accepted Orders — Generate Dispatch Slips"
              subtitle="Generate multiple dispatch slips (e.g., 2–3 slips per order) as vehicles are loaded."
              columns={orderColumns}
              data={data.orders}
              theme={theme}
              exportFileName="Factory_Dispatch_Orders"
              searchPlaceholder="Search order #, invoice #, dealer..."
            />
          )}

          {activeTab === 'day_end' && (
            <DataTable
              title={`Day End Loading Summary (Party-Wise) — ${summaryDate || 'All Dates'}`}
              subtitle="Party-wise consolidated dispatch & loading summary for the selected date"
              data={partyLoadingSummary}
              theme={theme}
              exportFileName={`Factory_Day_End_Loading_${summaryDate || 'All'}`}
              searchPlaceholder="Search party name, order #, vehicle #..."
              emptyMessage="No dispatches recorded for the selected date."
              headerActions={
                <div className="flex items-center gap-2 text-xs">
                  <label className="font-semibold text-slate-600">Date:</label>
                  <input
                    type="date"
                    value={summaryDate}
                    onChange={(e) => setSummaryDate(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  />
                  {summaryDate && (
                    <button
                      type="button"
                      onClick={() => setSummaryDate('')}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
                    >
                      All Dates
                    </button>
                  )}
                </div>
              }
              columns={[
                {
                  header: 'Party / Distributor',
                  render: (r) => (
                    <div>
                      <p className="font-bold text-slate-800">{r.partyName}</p>
                      <p className="text-[11px] text-slate-400">{r.region}</p>
                    </div>
                  ),
                  exportValue: (r) => `${r.partyName} (${r.region})`,
                },
                { header: 'Order #(s)', accessor: 'orderNumbersText' },
                { header: 'Invoice #(s)', accessor: 'invoiceNumbersText' },
                { header: 'Vehicle #(s)', accessor: 'vehiclesText' },
                { header: 'Slips', accessor: 'slipsCount' },
                { header: 'Total Qty Loaded', render: (r) => <span className="font-extrabold text-amber-800">{r.totalQtyLoaded} Units</span>, exportValue: (r) => r.totalQtyLoaded },
                { header: 'Loaded Material', render: (r) => <span className="text-slate-600 line-clamp-2 max-w-xs">{r.itemsText}</span>, exportValue: (r) => r.itemsText },
              ]}
            />
          )}

          {activeTab === 'materials' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-2.5 text-xs text-teal-900">
                <Info className="w-4 h-4 text-teal-600 shrink-0" />
                <span>
                  <strong>Phase 1 Scope:</strong> Basic product & material visibility is shown below. Full warehouse inventory & raw-material tracking is scoped for Phase 2.
                </span>
              </div>

              <DataTable
                title="Product & Material Visibility (Phase 1)"
                subtitle="Live availability & plant bay notes for dispatch planning."
                columns={materialColumns}
                data={data.products}
                theme={theme}
                exportFileName="Factory_Material_Visibility"
                searchPlaceholder="Search product, SKU, bay..."
              />
            </div>
          )}
        </div>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          userRole="factory"
          theme={theme}
        />
      )}

      <FormModal
        open={!!slipModalOrder}
        onClose={() => setSlipModalOrder(null)}
        title={`Generate Dispatch Slip — ${slipModalOrder?.orderNumber || ''}`}
        subtitle="Issue vehicle & driver dispatch slip"
        theme={theme}
      >
        <form onSubmit={handleGenerateSlip} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Vehicle Number *</label>
              <input type="text" required value={slipForm.vehicleNumber} onChange={(e) => setSlipForm({ ...slipForm, vehicleNumber: e.target.value })} placeholder="UP32-AB-1234" className="w-full rounded-xl border border-slate-300 px-3 py-2 uppercase" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Batch Number</label>
              <input type="text" value={slipForm.batchNumber} onChange={(e) => setSlipForm({ ...slipForm, batchNumber: e.target.value })} placeholder="BATCH-DEC-14" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Driver Name *</label>
              <input type="text" required value={slipForm.driverName} onChange={(e) => setSlipForm({ ...slipForm, driverName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Dispatched Qty (Units) *</label>
              <input type="number" required min="1" value={slipForm.dispatchedQty} onChange={(e) => setSlipForm({ ...slipForm, dispatchedQty: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Items Summary *</label>
            <input type="text" required value={slipForm.itemsSummary} onChange={(e) => setSlipForm({ ...slipForm, itemsSummary: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={slipForm.markComplete} onChange={(e) => setSlipForm({ ...slipForm, markComplete: e.target.checked })} className="rounded" />
            Mark entire order as Fully Dispatched after this slip
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSlipModalOrder(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Issue Dispatch Slip</button>
          </div>
        </form>
      </FormModal>
    </PanelLayout>
  );
}
