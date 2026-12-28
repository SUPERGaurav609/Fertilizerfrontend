import { useState, useMemo } from 'react';
import {
  ChevronRight,
  ArrowLeft,
  Users,
  Building2,
  Package,
  ClipboardList,
  CalendarCheck,
  Eye,
  Wallet,
} from 'lucide-react';
import { formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';

export default function AdminReportsDrilldown({ data, theme, onInspectOrder }) {
  const [reportView, setReportView] = useState('pipeline'); // 'pipeline' | 'sales_exec' | 'dealer' | 'product' | 'attendance'
  const [statusFilter, setStatusFilter] = useState('all');

  // Drill-down selections: { type: 'sales_exec' | 'dealer' | 'product', item: object }
  const [drillTarget, setDrillTarget] = useState(null);

  const switchView = (view) => {
    setReportView(view);
    setDrillTarget(null);
    setStatusFilter('all');
  };

  // Pipeline stage breakdown
  const stageCounts = useMemo(() => {
    const map = {};
    Object.keys(ORDER_STATUS_META).forEach((k) => (map[k] = 0));
    data.orders.forEach((o) => {
      map[o.status] = (map[o.status] || 0) + 1;
    });
    return map;
  }, [data.orders]);

  const filteredPipelineOrders = useMemo(() => {
    if (statusFilter === 'all') return data.orders;
    return data.orders.filter((o) => o.status === statusFilter);
  }, [data.orders, statusFilter]);

  // Sales Executive summary aggregation
  const salesExecSummary = useMemo(() => {
    const salesUsers = data.users.filter((u) => u.role === 'sales');
    return salesUsers.map((u) => {
      const userOrders = data.orders.filter((o) => (o.salesPerson?._id || o.salesPerson) === u._id);
      const userAtt = data.attendance.filter((a) => (a.user?._id || a.user) === u._id);
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        region: u.region,
        totalOrders: userOrders.length,
        invoicedOrDispatched: userOrders.filter((o) => ['accepted_invoiced', 'partially_dispatched', 'dispatched'].includes(o.status)).length,
        duesHold: userOrders.filter((o) => o.status === 'dues_hold').length,
        rejected: userOrders.filter((o) => o.status === 'rejected').length,
        totalValue: userOrders.filter((o) => o.status !== 'rejected').reduce((s, o) => s + (o.totalAmount || 0), 0),
        attendanceDays: userAtt.length,
        orders: userOrders,
        attendance: userAtt,
      };
    });
  }, [data.users, data.orders, data.attendance]);

  // Dealer summary aggregation
  const dealerSummary = useMemo(() => {
    return data.dealers.map((d) => {
      const dOrders = data.orders.filter((o) => (o.dealer?._id || o.dealer) === d._id);
      return {
        ...d,
        totalOrders: dOrders.length,
        totalBusiness: dOrders.filter((o) => o.status !== 'rejected').reduce((s, o) => s + (o.totalAmount || 0), 0),
        duesHoldCount: dOrders.filter((o) => o.status === 'dues_hold').length,
        orders: dOrders,
      };
    });
  }, [data.dealers, data.orders]);

  // Product summary aggregation
  const productSummary = useMemo(() => {
    return data.products.map((p) => {
      let qtyOrdered = 0;
      let revenue = 0;
      const matchingOrders = [];
      data.orders.forEach((o) => {
        if (o.status === 'rejected') return;
        const matchedItems = (o.items || []).filter((i) => (i.product?._id || i.product) === p._id);
        if (matchedItems.length > 0) {
          matchedItems.forEach((mi) => {
            qtyOrdered += mi.quantity;
            revenue += mi.lineTotal || 0;
          });
          matchingOrders.push(o);
        }
      });
      return {
        ...p,
        qtyOrdered,
        revenue,
        orderCount: matchingOrders.length,
        orders: matchingOrders,
      };
    });
  }, [data.products, data.orders]);

  const orderColumns = [
    { header: 'Order #', render: (o) => <span className="font-bold text-slate-800">{o.orderNumber}</span>, exportValue: (o) => o.orderNumber },
    { header: 'Date', render: (o) => new Date(o.createdAt).toLocaleDateString(), exportValue: (o) => new Date(o.createdAt).toLocaleDateString() },
    { header: 'Sales Exec', render: (o) => o.salesPerson?.name || '—', exportValue: (o) => o.salesPerson?.name || '' },
    { header: 'Dealer', render: (o) => <span className="font-medium">{o.dealer?.firmName}</span>, exportValue: (o) => o.dealer?.firmName || '' },
    { header: 'Amount (INR)', render: (o) => <span className="font-bold">{formatINR(o.totalAmount)}</span>, exportValue: (o) => o.totalAmount },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} />, exportValue: (o) => ORDER_STATUS_META[o.status]?.label || o.status },
    {
      header: 'Drill-Down',
      align: 'right',
      exportable: false,
      render: (o) => (
        <button
          onClick={() => onInspectOrder(o)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> Inspect Order
        </button>
      ),
    },
  ];

  const attendanceColumns = [
    { header: 'Date', render: (a) => <span className="font-bold">{a.date}</span>, exportValue: (a) => a.date },
    { header: 'Executive', render: (a) => a.user?.name || '—', exportValue: (a) => a.user?.name || '' },
    { header: 'Status', accessor: 'status' },
    {
      header: 'Start / End Meter',
      render: (a) => `${a.startMeterReading ?? '—'} / ${a.endMeterReading ?? '—'} km`,
      exportValue: (a) => `Start: ${a.startMeterReading ?? '-'} | End: ${a.endMeterReading ?? '-'}`,
    },
    {
      header: 'Distance',
      render: (a) => (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
          {a.distanceKm || 0} km
        </span>
      ),
      exportValue: (a) => `${a.distanceKm || 0} km`,
    },
    { header: 'Location', accessor: 'location' },
    { header: 'Check-In', render: (a) => new Date(a.checkInTime).toLocaleTimeString(), exportValue: (a) => new Date(a.checkInTime).toLocaleTimeString() },
    { header: 'Notes', render: (a) => <span className="text-slate-500">{a.notes || '—'}</span>, exportValue: (a) => a.notes || '' },
  ];

  const reportTabs = [
    { id: 'pipeline', label: 'Order Stage Drill-Down', icon: ClipboardList },
    { id: 'collection', label: 'Collection Plans Report', icon: Wallet },
    { id: 'sales_exec', label: 'Sales Executive Performance', icon: Users },
    { id: 'dealer', label: 'Dealer & Dues Breakdown', icon: Building2 },
    { id: 'product', label: 'Product Sales Breakdown', icon: Package },
    { id: 'attendance', label: 'Attendance Logs', icon: CalendarCheck },
  ];

  return (
    <div className="space-y-5">
      {/* Report Category Selector */}
      <div className={`bg-white/95 rounded-2xl border p-3 flex flex-wrap items-center gap-2 ${theme.cardBorder}`}>
        {reportTabs.map((t) => {
          const Icon = t.icon;
          const active = reportView === t.id;
          return (
            <button
              key={t.id}
              onClick={() => switchView(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active ? theme.activeNav : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Breadcrumb when drilled down */}
      {drillTarget && (
        <div className={`bg-white/95 rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${theme.cardBorder}`}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <button
              onClick={() => setDrillTarget(null)}
              className={`inline-flex items-center gap-1 font-bold ${theme.accentText} hover:underline cursor-pointer`}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Summary
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">
              {drillTarget.type === 'sales_exec'
                ? 'Sales Executive'
                : drillTarget.type === 'dealer'
                ? 'Dealer'
                : 'Product'}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-slate-900">
              {drillTarget.item.firmName || drillTarget.item.name}
            </span>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${theme.softBadge}`}>
            Drill-Down View
          </span>
        </div>
      )}

      {/* VIEW 1: Order Pipeline Stage Drill-Down */}
      {reportView === 'pipeline' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
            <button
              onClick={() => setStatusFilter('all')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                statusFilter === 'all' ? `${theme.activeNav} border-transparent` : 'bg-white border-slate-200 hover:border-rose-300'
              }`}
            >
              <p className={`text-[11px] font-semibold ${statusFilter === 'all' ? 'text-white/80' : 'text-slate-500'}`}>All Orders</p>
              <p className="text-xl font-extrabold mt-0.5">{data.orders.length}</p>
            </button>
            {Object.entries(ORDER_STATUS_META).map(([key, meta]) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active ? `${theme.activeNav} border-transparent` : 'bg-white border-slate-200 hover:border-rose-300'
                  }`}
                >
                  <p className={`text-[11px] font-semibold truncate ${active ? 'text-white/80' : 'text-slate-500'}`}>{meta.label}</p>
                  <p className="text-xl font-extrabold mt-0.5">{stageCounts[key] || 0}</p>
                </button>
              );
            })}
          </div>

          <DataTable
            title={`Orders Report — ${statusFilter === 'all' ? 'All Stages' : ORDER_STATUS_META[statusFilter]?.label}`}
            subtitle="Click 'Inspect Order' on any row to drill down into items, edit history, invoice, and dispatch slips."
            columns={orderColumns}
            data={filteredPipelineOrders}
            theme={theme}
            exportFileName={`Orders_Report_${statusFilter}`}
            searchPlaceholder="Search order #, dealer, sales exec..."
          />
        </div>
      )}

      {/* VIEW 2: Sales Executive Performance Drill-Down */}
      {reportView === 'sales_exec' && !drillTarget && (
        <DataTable
          title="Sales Executive Performance Summary"
          subtitle="Click 'Drill Down' on any executive to inspect their orders and attendance logs."
          data={salesExecSummary}
          theme={theme}
          exportFileName="Sales_Executive_Performance"
          searchPlaceholder="Search executive, region..."
          columns={[
            {
              header: 'Sales Executive',
              render: (u) => (
                <div>
                  <p className="font-bold text-slate-800">{u.name}</p>
                  <p className="text-[11px] text-slate-400">{u.region} • {u.email}</p>
                </div>
              ),
              exportValue: (u) => `${u.name} (${u.region})`,
            },
            { header: 'Total Orders', accessor: 'totalOrders' },
            { header: 'Invoiced / Dispatched', accessor: 'invoicedOrDispatched' },
            { header: 'Dues Hold', accessor: 'duesHold' },
            { header: 'Attendance Days', accessor: 'attendanceDays' },
            { header: 'Total Value (INR)', render: (u) => <span className="font-bold">{formatINR(u.totalValue)}</span>, exportValue: (u) => u.totalValue },
            {
              header: 'Drill-Down',
              align: 'right',
              exportable: false,
              render: (u) => (
                <button
                  onClick={() => setDrillTarget({ type: 'sales_exec', item: u })}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  Drill Down <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {reportView === 'sales_exec' && drillTarget?.type === 'sales_exec' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Orders by {drillTarget.item.name}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{drillTarget.item.totalOrders}</p>
            </div>
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Total Business Value</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatINR(drillTarget.item.totalValue)}</p>
            </div>
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Attendance Records</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{drillTarget.item.attendanceDays} Days</p>
            </div>
          </div>

          <DataTable
            title={`Orders — ${drillTarget.item.name}`}
            columns={orderColumns}
            data={drillTarget.item.orders}
            theme={theme}
            exportFileName={`Orders_${drillTarget.item.name}`}
          />
          <DataTable
            title={`Attendance Logs — ${drillTarget.item.name}`}
            columns={attendanceColumns}
            data={drillTarget.item.attendance}
            theme={theme}
            exportFileName={`Attendance_${drillTarget.item.name}`}
          />
        </div>
      )}

      {/* VIEW 3: Dealer & Dues Drill-Down */}
      {reportView === 'dealer' && !drillTarget && (
        <DataTable
          title="Dealer-Wise Business & Dues Report"
          subtitle="Click 'Drill Down' on any dealer to inspect their orders and payment history."
          data={dealerSummary}
          theme={theme}
          exportFileName="Dealer_Business_Dues_Report"
          searchPlaceholder="Search firm, owner, region..."
          columns={[
            {
              header: 'Dealer / Firm',
              render: (d) => (
                <div>
                  <p className="font-bold text-slate-800">{d.firmName}</p>
                  <p className="text-[11px] text-slate-400">{d.name} • {d.region}</p>
                </div>
              ),
              exportValue: (d) => `${d.firmName} (${d.region})`,
            },
            { header: 'Orders', accessor: 'totalOrders' },
            { header: 'Dues Holds', accessor: 'duesHoldCount' },
            { header: 'Total Business (INR)', render: (d) => <span className="font-bold">{formatINR(d.totalBusiness)}</span>, exportValue: (d) => d.totalBusiness },
            {
              header: 'Pending Dues (INR)',
              render: (d) => (
                <span className={`font-extrabold ${d.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatINR(d.pendingDues)}
                </span>
              ),
              exportValue: (d) => d.pendingDues || 0,
            },
            {
              header: 'Drill-Down',
              align: 'right',
              exportable: false,
              render: (d) => (
                <button
                  onClick={() => setDrillTarget({ type: 'dealer', item: d })}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  Drill Down <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {reportView === 'dealer' && drillTarget?.type === 'dealer' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Total Orders</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{drillTarget.item.totalOrders}</p>
            </div>
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Total Business</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatINR(drillTarget.item.totalBusiness)}</p>
            </div>
            <div className={`bg-white rounded-2xl border p-4 ${theme.cardBorder}`}>
              <p className="text-xs text-slate-500 font-semibold">Current Pending Dues</p>
              <p className={`text-2xl font-extrabold mt-1 ${drillTarget.item.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                {formatINR(drillTarget.item.pendingDues)}
              </p>
            </div>
          </div>

          <DataTable
            title={`Orders — ${drillTarget.item.firmName}`}
            columns={orderColumns}
            data={drillTarget.item.orders}
            theme={theme}
            exportFileName={`Dealer_Orders_${drillTarget.item.firmName}`}
          />

          <DataTable
            title={`Payment History — ${drillTarget.item.firmName}`}
            data={drillTarget.item.paymentHistory || []}
            theme={theme}
            exportFileName={`Dealer_Payments_${drillTarget.item.firmName}`}
            emptyMessage="No payments recorded yet for this dealer."
            columns={[
              { header: 'Date', render: (p) => new Date(p.recordedAt).toLocaleString(), exportValue: (p) => new Date(p.recordedAt).toLocaleString() },
              { header: 'Amount (INR)', render: (p) => <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>, exportValue: (p) => p.amount },
              { header: 'Mode', accessor: 'mode' },
              { header: 'Reference', render: (p) => p.reference || '—', exportValue: (p) => p.reference || '' },
              { header: 'Note', render: (p) => p.note || '—', exportValue: (p) => p.note || '' },
            ]}
          />
        </div>
      )}

      {/* VIEW 4: Product Sales Breakdown Drill-Down */}
      {reportView === 'product' && !drillTarget && (
        <DataTable
          title="Product-Wise Sales Breakdown"
          subtitle="Click 'Drill Down' on any fertilizer product to view all orders containing it."
          data={productSummary}
          theme={theme}
          exportFileName="Product_Sales_Breakdown"
          searchPlaceholder="Search product name, SKU..."
          columns={[
            {
              header: 'Product',
              render: (p) => (
                <div>
                  <p className="font-bold text-slate-800">{p.name}</p>
                  <p className="text-[11px] text-slate-400">{p.sku} • {p.category?.name}</p>
                </div>
              ),
              exportValue: (p) => `${p.name} (${p.sku})`,
            },
            { header: 'Unit Rate (INR)', render: (p) => formatINR(p.unitPrice), exportValue: (p) => p.unitPrice },
            { header: 'Orders Count', accessor: 'orderCount' },
            { header: 'Qty Ordered', accessor: 'qtyOrdered' },
            { header: 'Total Revenue (INR)', render: (p) => <span className="font-bold">{formatINR(p.revenue)}</span>, exportValue: (p) => p.revenue },
            {
              header: 'Drill-Down',
              align: 'right',
              exportable: false,
              render: (p) => (
                <button
                  onClick={() => setDrillTarget({ type: 'product', item: p })}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  Drill Down <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {reportView === 'product' && drillTarget?.type === 'product' && (
        <DataTable
          title={`Orders Containing ${drillTarget.item.name}`}
          subtitle={`Total Quantity Ordered: ${drillTarget.item.qtyOrdered} • Revenue: ${formatINR(drillTarget.item.revenue)}`}
          columns={orderColumns}
          data={drillTarget.item.orders}
          theme={theme}
          exportFileName={`Product_Orders_${drillTarget.item.sku}`}
        />
      )}

      {/* VIEW 5: Attendance Logs */}
      {reportView === 'attendance' && (
        <DataTable
          title="Sales Executive Attendance Logs"
          subtitle="Daily field check-in, route, and visit notes."
          columns={attendanceColumns}
          data={data.attendance}
          theme={theme}
          exportFileName="Admin_Attendance_Report"
          searchPlaceholder="Search executive, location, date..."
        />
      )}

      {/* VIEW 6: Collection Plans Report */}
      {reportView === 'collection' && (
        <DataTable
          title={`All Daily Collection Plans (${(data.collectionPlans || []).length})`}
          subtitle="Download Excel / PDF of all Sales & RM collection plans at any point in time"
          data={data.collectionPlans || []}
          theme={theme}
          exportFileName="Admin_Collection_Plans_Report"
          searchPlaceholder="Search sales person, dealer, date, status..."
          columns={[
            { header: 'Plan Date', render: (p) => <span className="font-bold">{p.planDate}</span>, exportValue: (p) => p.planDate },
            { header: 'Sales / RM', render: (p) => p.salesPerson?.name || '—', exportValue: (p) => p.salesPerson?.name || '' },
            { header: 'Dealer', render: (p) => p.dealer?.firmName || '—', exportValue: (p) => p.dealer?.firmName || '' },
            { header: 'Planned (INR)', render: (p) => <span className="font-bold">{formatINR(p.plannedAmount)}</span>, exportValue: (p) => p.plannedAmount },
            { header: 'Collected (INR)', render: (p) => <span className="font-extrabold text-emerald-700">{formatINR(p.actualCollectedAmount)}</span>, exportValue: (p) => p.actualCollectedAmount || 0 },
            { header: 'Mode', accessor: 'expectedMode' },
            { header: 'Status', accessor: 'status' },
            { header: 'RM Remarks', render: (p) => p.rmRemarks || '—', exportValue: (p) => p.rmRemarks || '' },
          ]}
        />
      )}
    </div>
  );
}
