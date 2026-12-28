import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  FileText,
  IndianRupee,
  Eye,
  BellRing,
} from 'lucide-react';
import api from '../../api/client';
import { PANEL_THEMES, formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';

const theme = PANEL_THEMES.accountant;

export default function AccountantPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({ stats: {}, orders: [], dealers: [] });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', mode: 'NEFT/RTGS', reference: '', note: '' });
  const [limitModal, setLimitModal] = useState(null);
  const [limitValue, setLimitValue] = useState('');
  const [stopModal, setStopModal] = useState(null);
  const [stopReason, setStopReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ type: '', text: '' });

  const loadData = async () => {
    try {
      const res = await api.get('/accountant/dashboard');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const handleRaiseDuesPrompt = async (ord) => {
    try {
      const res = await api.post(`/accountant/orders/${ord._id}/raise-dues-prompt`, {});
      showToast(res.data.message);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error raising prompt', 'error');
    }
  };

  const handleAcceptInvoice = async (ord) => {
    try {
      const res = await api.post(`/accountant/orders/${ord._id}/accept-invoice`);
      showToast(res.data.message);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot accept order', 'error');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/accountant/dealers/${payModal._id}/payment`, payForm);
      showToast(res.data.message);
      setPayModal(null);
      setPayForm({ amount: '', mode: 'NEFT/RTGS', reference: '', note: '' });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const handleUpdateCreditLimit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/accountant/dealers/${limitModal._id}/credit-limit`, { creditLimit: limitValue });
      showToast(res.data.message);
      setLimitModal(null);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update credit limit', 'error');
    }
  };

  const handleStopOrder = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/accountant/orders/${stopModal._id}/stop-order`, { reason: stopReason });
      showToast(res.data.message);
      setStopModal(null);
      setStopReason('');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to stop order', 'error');
    }
  };

  const actionNeededCount = data.orders.filter((o) =>
    ['pending_accountant', 'dues_hold'].includes(o.status)
  ).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Manage Orders & Billing', icon: FileSpreadsheet, badge: actionNeededCount },
    { id: 'payments', label: 'Manage Payments & Dues', icon: Wallet },
  ];

  const orderColumns = [
    {
      header: 'Order / Invoice',
      render: (ord) => (
        <div>
          <p className="font-bold text-slate-800">{ord.orderNumber}</p>
          {ord.invoiceNumber && <p className="text-[11px] font-semibold text-emerald-700">{ord.invoiceNumber}</p>}
        </div>
      ),
      exportValue: (ord) => `${ord.orderNumber}${ord.invoiceNumber ? ` / ${ord.invoiceNumber}` : ''}`,
    },
    { header: 'Dealer', render: (ord) => <span className="font-semibold text-slate-800">{ord.dealer?.firmName}</span>, exportValue: (ord) => ord.dealer?.firmName || '' },
    { header: 'Order Value (INR)', render: (ord) => <span className="font-bold">{formatINR(ord.totalAmount)}</span>, exportValue: (ord) => ord.totalAmount },
    {
      header: 'Dealer Old Dues',
      render: (ord) =>
        (ord.dealer?.pendingDues || 0) > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 font-bold">
            <AlertTriangle className="w-3 h-3" /> {formatINR(ord.dealer.pendingDues)} Due
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold">
            <CheckCircle2 className="w-3 h-3" /> Clear
          </span>
        ),
      exportValue: (ord) => ord.dealer?.pendingDues || 0,
    },
    { header: 'Status', render: (ord) => <StatusBadge status={ord.status} />, exportValue: (ord) => ORDER_STATUS_META[ord.status]?.label || ord.status },
    {
      header: 'Actions',
      align: 'right',
      exportable: false,
      render: (ord) => {
        const hasDues = (ord.dealer?.pendingDues || 0) > 0;
        const canAct = ['pending_accountant', 'dues_hold'].includes(ord.status);
        return (
          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
            <button
              onClick={() => setSelectedOrder(ord)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> View
            </button>
            {canAct && hasDues && (
              <button
                onClick={() => handleRaiseDuesPrompt(ord)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" /> Raise Dues Prompt
              </button>
            )}
            {canAct && !hasDues && (
              <button
                onClick={() => handleAcceptInvoice(ord)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
              >
                <FileText className="w-3.5 h-3.5" /> Accept & Generate Bill
              </button>
            )}
            {canAct && (
              <button
                onClick={() => {
                  setStopModal(ord);
                  setStopReason('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold cursor-pointer"
              >
                Stop Order
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const dealerColumns = [
    {
      header: 'Dealer / Firm',
      render: (d) => (
        <div>
          <p className="font-bold text-slate-800">{d.firmName}</p>
          <p className="text-[11px] text-slate-400">{d.region}</p>
        </div>
      ),
      exportValue: (d) => `${d.firmName} (${d.region})`,
    },
    { header: 'Contact', render: (d) => `${d.name} • ${d.phone}`, exportValue: (d) => `${d.name} (${d.phone})` },
    { header: 'Credit Limit (INR)', render: (d) => formatINR(d.creditLimit), exportValue: (d) => d.creditLimit },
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
      header: 'Action',
      align: 'right',
      exportable: false,
      render: (d) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            onClick={() => {
              setLimitModal(d);
              setLimitValue(d.creditLimit || 0);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold cursor-pointer"
          >
            Set Credit Limit
          </button>
          <button
            onClick={() => {
              setPayModal(d);
              setPayForm({ amount: d.pendingDues || '', mode: 'NEFT/RTGS', reference: '', note: '' });
            }}
            className={`px-3 py-1.5 rounded-lg text-white font-semibold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
          >
            Record Payment
          </button>
        </div>
      ),
    },
  ];

  return (
    <PanelLayout theme={theme} navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {toast.text && (
        <div className={`mb-4 p-3 rounded-xl text-xs font-bold shadow-md text-white ${toast.type === 'error' ? 'bg-red-600' : 'bg-amber-600'}`}>
          {toast.text}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading Account Team Portal...</div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Pending Dues Check" value={data.stats.pendingCheck || 0} icon={FileSpreadsheet} theme={theme} alert={data.stats.pendingCheck > 0} />
              <StatCard label="On Dues Hold" value={data.stats.duesHold || 0} icon={AlertTriangle} theme={theme} alert={data.stats.duesHold > 0} />
              <StatCard label="Invoiced Orders" value={data.stats.invoiced || 0} icon={FileText} theme={theme} />
              <StatCard label="Total Pending Dues" value={formatINR(data.stats.totalPendingDues)} icon={IndianRupee} theme={theme} />
            </div>
          )}

          {(activeTab === 'dashboard' || activeTab === 'orders') && (
            <DataTable
              title="Orders — Dues Check & Invoice Generation"
              subtitle="Check dealer’s pending/old dues. Raise a clearance prompt if dues exist; accept & generate invoice once clear."
              columns={orderColumns}
              data={data.orders}
              theme={theme}
              exportFileName="Accountant_Orders_Billing"
              searchPlaceholder="Search order #, invoice #, dealer..."
            />
          )}

          {activeTab === 'payments' && (
            <DataTable
              title="Manage Payments & Party Dues"
              subtitle="Record payments to clear dealer dues so held orders can be invoiced."
              columns={dealerColumns}
              data={data.dealers}
              theme={theme}
              exportFileName="Accountant_Dealer_Dues"
              searchPlaceholder="Search dealer firm, owner, region..."
            />
          )}
        </div>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          userRole="accountant"
          theme={theme}
        />
      )}

      <FormModal
        open={!!payModal}
        onClose={() => setPayModal(null)}
        title={`Record Payment — ${payModal?.firmName || ''}`}
        subtitle={`Current Pending Dues: ${formatINR(payModal?.pendingDues || 0)}`}
        theme={theme}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Amount Received (₹) *</label>
            <input type="number" required min="1" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Mode</label>
              <select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                <option value="NEFT/RTGS">NEFT/RTGS</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Reference / UTR</label>
              <input type="text" value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="UTR / Cheque #" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Save Payment</button>
          </div>
        </form>
      </FormModal>
      <FormModal open={!!limitModal} onClose={() => setLimitModal(null)} title={`Set Credit Limit — ${limitModal?.firmName || ''}`} theme={theme} maxWidth="max-w-sm">
        <form onSubmit={handleUpdateCreditLimit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Credit Limit (₹) *</label>
            <input type="number" required min="0" value={limitValue} onChange={(e) => setLimitValue(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLimitModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>Save Limit</button>
          </div>
        </form>
      </FormModal>

      <FormModal open={!!stopModal} onClose={() => setStopModal(null)} title={`Stop Order — ${stopModal?.orderNumber || ''}`} subtitle="Hold this order due to credit or compliance issue" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleStopOrder} className="space-y-3.5 text-xs">
          <textarea required rows="3" value={stopReason} onChange={(e) => setStopReason(e.target.value)} placeholder="Reason for stopping order..." className="w-full rounded-xl border border-slate-300 p-3" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStopModal(null)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer">Confirm Stop Order</button>
          </div>
        </form>
      </FormModal>
    </PanelLayout>
  );
}
