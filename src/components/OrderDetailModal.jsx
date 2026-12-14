import { useState } from 'react';
import {
  X,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Truck,
  FileText,
  History,
  Plus,
  Trash2,
  Lock,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatINR } from '../config/panelThemes';
import SearchableSelect from './SearchableSelect';

export default function OrderDetailModal({
  order,
  onClose,
  userRole,
  products = [],
  onSaveEdit,
  theme,
}) {
  const canEdit =
    ['rm', 'agm'].includes(userRole) &&
    ((userRole === 'rm' && ['pending_rm', 'forwarded_agm'].includes(order.status)) ||
      (userRole === 'agm' && ['forwarded_agm', 'pending_accountant'].includes(order.status)));

  const [isEditing, setIsEditing] = useState(false);
  const [editItems, setEditItems] = useState(
    order.items.map((i) => ({
      productId: i.product?._id || i.product,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    }))
  );
  const [notes, setNotes] = useState(order.notes || '');
  const [deliveryAddress, setDeliveryAddress] = useState(order.deliveryAddress || '');
  const [editSummary, setEditSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await onSaveEdit(order._id, {
        items: editItems,
        notes,
        deliveryAddress,
        editSummary: editSummary || `Updated by ${userRole.toUpperCase()}`,
      });
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order');
    } finally {
      setSaving(false);
    }
  };

  const addItemRow = () => {
    if (!products.length) return;
    const p = products[0];
    setEditItems([...editItems, { productId: p._id, quantity: 10, unitPrice: p.unitPrice }]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between ${theme.headerBg}`}>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg font-bold text-slate-900">{order.orderNumber}</h3>
              <StatusBadge status={order.status} />
              {order.invoiceNumber && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <FileText className="w-3 h-3" /> {order.invoiceNumber}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Dealer: <strong className="text-slate-700">{order.dealer?.firmName}</strong> • Sales:{' '}
              {order.salesPerson?.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Order
              </button>
            )}
            {!['rm', 'agm'].includes(userRole) && (
              <span
                title="Editing rights are strictly restricted to RM and AGM"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200"
              >
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Dues Prompt Alert */}
          {order.duesPrompt?.flagged && (
            <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-orange-900">Accountant Dues Clearance Prompt</p>
                <p className="text-orange-800 mt-0.5">{order.duesPrompt.message}</p>
                {order.duesPrompt.clearedAt && (
                  <p className="text-emerald-700 font-semibold mt-1">
                    Cleared on {new Date(order.duesPrompt.clearedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Rejection Reason */}
          {order.status === 'rejected' && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs">
              <p className="font-bold text-red-900">
                Rejected by {order.rejectedByRole?.toUpperCase()} ({order.rejectedBy?.name})
              </p>
              <p className="text-red-700 mt-0.5">Reason: {order.rejectionReason}</p>
            </div>
          )}

          {/* Dealer & Delivery Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 text-xs">
            <div>
              <p className="text-slate-400 font-medium">Party / Dealer</p>
              <p className="font-bold text-slate-800 text-sm">{order.dealer?.firmName}</p>
              <p className="text-slate-600">
                {order.dealer?.name} • {order.dealer?.phone}
              </p>
              <p className="text-slate-500 mt-0.5">GST: {order.dealer?.gstNumber || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Delivery & Financial Status</p>
              <p className="text-slate-700 mt-0.5">{order.deliveryAddress || order.dealer?.address}</p>
              <p className="mt-1.5 font-semibold">
                Current Dealer Dues:{' '}
                <span className={order.dealer?.pendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}>
                  {formatINR(order.dealer?.pendingDues || 0)}
                </span>
              </p>
            </div>
          </div>

          {/* Items Table OR Edit Mode */}
          {isEditing ? (
            <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-800">
                  Edit Order Items (RM / AGM Privilege)
                </h4>
                <button
                  onClick={addItemRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Product
                </button>
              </div>
              {editItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <SearchableSelect
                    className="col-span-6"
                    value={item.productId}
                    onChange={(val) => {
                      const prod = products.find((p) => p._id === val);
                      const next = [...editItems];
                      next[idx] = {
                        ...next[idx],
                        productId: val,
                        unitPrice: prod ? prod.unitPrice : next[idx].unitPrice,
                      };
                      setEditItems(next);
                    }}
                    placeholder="Select Product"
                    searchPlaceholder="Search product..."
                    options={products.map((p) => ({
                      value: p._id,
                      label: `${p.name} (${p.outerBag || p.unit})`,
                      sublabel: `Rate: ₹${p.unitPrice}`,
                    }))}
                  />
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => {
                      const next = [...editItems];
                      next[idx].quantity = Number(e.target.value);
                      setEditItems(next);
                    }}
                    className="col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    placeholder="Qty"
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.unitPrice}
                    onChange={(e) => {
                      const next = [...editItems];
                      next[idx].unitPrice = Number(e.target.value);
                      setEditItems(next);
                    }}
                    className="col-span-3 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    placeholder="Rate"
                  />
                  <button
                    onClick={() => setEditItems(editItems.filter((_, i) => i !== idx))}
                    disabled={editItems.length === 1}
                    className="col-span-1 text-red-500 hover:text-red-700 disabled:opacity-30 flex justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Delivery Address"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Order Notes"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                placeholder="Reason / Summary of edit (logged in audit trail)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-3.5 py-2.5">Product</th>
                    <th className="px-3.5 py-2.5">Qty</th>
                    <th className="px-3.5 py-2.5">Rate</th>
                    <th className="px-3.5 py-2.5">GST</th>
                    <th className="px-3.5 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3.5 py-2.5">
                        <p className="font-semibold text-slate-800">{item.productName}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.sku} • {item.unit}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold">{item.quantity}</td>
                      <td className="px-3.5 py-2.5">{formatINR(item.unitPrice)}</td>
                      <td className="px-3.5 py-2.5">{item.gstPercent}%</td>
                      <td className="px-3.5 py-2.5 text-right font-bold text-slate-800">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50/80 border-t border-slate-200">
                  <tr>
                    <td colSpan="4" className="px-3.5 py-2 text-right text-slate-500">
                      Subtotal + GST ({formatINR(order.gstAmount)})
                    </td>
                    <td className="px-3.5 py-2 text-right text-sm font-extrabold text-slate-900">
                      {formatINR(order.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Dispatch Slips */}
          {order.dispatchSlips?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-teal-600" /> Factory Dispatch Slips (
                {order.dispatchSlips.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {order.dispatchSlips.map((slip, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-teal-900">
                      <span>{slip.slipNumber}</span>
                      <span>{slip.dispatchedQty} Units</span>
                    </div>
                    <p className="text-slate-700">{slip.itemsSummary}</p>
                    <p className="text-slate-500">
                      Vehicle: <strong>{slip.vehicleNumber}</strong> • Driver: {slip.driverName}
                    </p>
                    {slip.batchNumber && (
                      <p className="text-[11px] text-slate-500">Batch: {slip.batchNumber}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Approval & Edit Trail */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-bold text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Approval Chain
              </p>
              <p className="text-slate-600">
                1. Sales: <span className="font-medium">{order.salesPerson?.name}</span>
              </p>
              <p className="text-slate-600">
                2. RM:{' '}
                <span className="font-medium">
                  {order.rmReviewedBy ? `${order.rmReviewedBy.name} (${order.rmRemarks})` : 'Pending'}
                </span>
              </p>
              <p className="text-slate-600">
                3. AGM:{' '}
                <span className="font-medium">
                  {order.agmReviewedBy ? `${order.agmReviewedBy.name} (${order.agmRemarks})` : 'Pending'}
                </span>
              </p>
              <p className="text-slate-600">
                4. Accountant:{' '}
                <span className="font-medium">
                  {order.invoiceNumber ? `Invoiced (${order.invoiceNumber})` : 'Pending'}
                </span>
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-bold text-slate-700 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-indigo-600" /> Edit History (RM & AGM Only)
              </p>
              {order.editHistory?.length > 0 ? (
                order.editHistory.map((h, i) => (
                  <p key={i} className="text-slate-600">
                    <span className="font-semibold uppercase text-indigo-700">
                      [{h.editedByRole}]
                    </span>{' '}
                    {h.editedByName}: {h.summary}
                  </p>
                ))
              ) : (
                <p className="text-slate-400 italic">No edits made to original order.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
