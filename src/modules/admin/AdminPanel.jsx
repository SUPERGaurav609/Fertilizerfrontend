import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  Building2,
  BarChart3,
  Plus,
  Eye,
  IndianRupee,
  AlertTriangle,
  Truck,
  CheckCircle2,
  Tag,
  CalendarOff,
  XCircle,
  Trash2,
  Edit3,
} from 'lucide-react';
import api from '../../api/client';
import { PANEL_THEMES, formatINR, ORDER_STATUS_META } from '../../config/panelThemes';
import PanelLayout from '../../components/Layout/PanelLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import OrderDetailModal from '../../components/OrderDetailModal';
import DataTable from '../../components/DataTable';
import FormModal from '../../components/FormModal';
import AdminReportsDrilldown from './AdminReportsDrilldown';

const theme = PANEL_THEMES.admin;

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [roleFilter, setRoleFilter] = useState('all');
  const [data, setData] = useState({
    stats: {},
    users: [],
    categories: [],
    products: [],
    dealers: [],
    orders: [],
    attendance: [],
    collectionPlans: [],
  });
  const [leaves, setLeaves] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Modal states
  const [openModal, setOpenModal] = useState(null); // 'user' | 'category' | 'product' | 'dealer'
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [editingDealerId, setEditingDealerId] = useState(null);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'sales',
    region: 'Central UP',
    reportingTo: '',
    password: 'AgriFlow@2026',
  });
  const [catName, setCatName] = useState('');
  const [prodForm, setProdForm] = useState({
    srNo: '',
    name: '',
    sku: '',
    category: '',
    packType: 'Bag',
    outerBag: '',
    unit: '',
    unitPrice: '',
    includeGst: '',
    mrp: '',
    gstPercent: 5,
    availabilityStatus: 'Available',
    materialNote: '',
  });
  const [dealerForm, setDealerForm] = useState({
    name: '',
    firmName: '',
    phone: '',
    region: 'Central UP',
    assignedSalesPerson: '',
    pendingDues: 0,
    address: '',
  });

  const loadData = async () => {
    try {
      const [res, leaveRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/leaves/all'),
      ]);
      setData(res.data);
      setLeaves(leaveRes.data.leaves || []);
      if (res.data.categories.length && !prodForm.category) {
        setProdForm((p) => ({ ...p, category: res.data.categories[0]._id }));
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

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (editingUserId) {
      const res = await api.put(`/admin/users/${editingUserId}`, userForm);
      showToast(res.data.message);
    } else {
      const res = await api.post('/admin/users', userForm);
      showToast(res.data.message);
    }
    setEditingUserId(null);
    setUserForm({ name: '', email: '', phone: '', role: 'sales', designation: '', region: 'Central UP', reportingTo: '', password: 'AgriFlow@2026' });
    setOpenModal(null);
    loadData();
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    if (editingCategoryId) {
      await api.put(`/admin/categories/${editingCategoryId}`, { name: catName });
      showToast('Category updated');
    } else {
      await api.post('/admin/categories', { name: catName });
      showToast('Category added');
    }
    setEditingCategoryId(null);
    setCatName('');
    setOpenModal(null);
    loadData();
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      unit: `${prodForm.packType} (${prodForm.outerBag})`,
      unitPrice: Number(prodForm.unitPrice),
    };
    if (editingProductId) {
      await api.put(`/admin/products/${editingProductId}`, payload);
      showToast('Product updated');
    } else {
      await api.post('/admin/products', payload);
      showToast('Product added');
    }
    setEditingProductId(null);
    setProdForm({ srNo: '', name: '', sku: '', category: data.categories[0]?._id || '', packType: 'Bag', outerBag: '', unit: '', unitPrice: '', includeGst: '', mrp: '', gstPercent: 5, availabilityStatus: 'Available', materialNote: '' });
    setOpenModal(null);
    loadData();
  };

  const handleSaveDealer = async (e) => {
    e.preventDefault();
    const payload = { ...dealerForm, pendingDues: Number(dealerForm.pendingDues || 0), creditLimit: Number(dealerForm.creditLimit || 0) };
    if (editingDealerId) {
      await api.put(`/admin/dealers/${editingDealerId}`, payload);
      showToast('Distributor updated');
    } else {
      await api.post('/admin/dealers', payload);
      showToast('Distributor added');
    }
    setEditingDealerId(null);
    setDealerForm({ name: '', firmName: '', phone: '', gstNumber: '', region: 'Central UP', assignedSalesPerson: '', creditLimit: 200000, pendingDues: 0, address: '' });
    setOpenModal(null);
    loadData();
  };

  const handleToggleUser = async (u) => {
    await api.put(`/admin/users/${u._id}`, { isActive: !u.isActive });
    showToast(`${u.name} ${!u.isActive ? 'activated' : 'deactivated'}`);
    loadData();
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Remove employee "${u.name}" permanently?`)) return;
    await api.delete(`/admin/users/${u._id}`);
    showToast(`Employee ${u.name} removed`);
    loadData();
  };

  const handleDeleteDealer = async (d) => {
    if (!window.confirm(`Delete distributor "${d.firmName}" permanently?`)) return;
    await api.delete(`/admin/dealers/${d._id}`);
    showToast(`Distributor ${d.firmName} deleted`);
    loadData();
  };

  const handleReviewLeave = async (leaveId, status) => {
    const res = await api.post(`/leaves/${leaveId}/review`, {
      status,
      remarks: status === 'Approved' ? 'Approved by Main Admin' : 'Rejected by Main Admin',
    });
    showToast(res.data.message);
    loadData();
  };

  const filteredUsers =
    roleFilter === 'all' ? data.users : data.users.filter((u) => u.role === roleFilter);

  const navItems = [
    { id: 'dashboard', label: 'Central Oversight', icon: LayoutDashboard },
    { id: 'users', label: 'Manage Teams', icon: Users, badge: data.users.length },
    { id: 'catalog', label: 'Categories & Products', icon: Package },
    { id: 'dealers', label: 'Dealers & Amounts', icon: Building2 },
    { id: 'leaves', label: 'Leave Requests', icon: CalendarOff, badge: leaves.filter((l) => l.status === 'Pending').length },
    { id: 'reports', label: 'All Reports & Logs', icon: BarChart3 },
  ];

  const orderColumns = [
    { header: 'Order #', render: (o) => <span className="font-bold text-slate-800">{o.orderNumber}</span>, exportValue: (o) => o.orderNumber },
    { header: 'Sales Exec', render: (o) => o.salesPerson?.name || '—', exportValue: (o) => o.salesPerson?.name || '' },
    { header: 'Dealer', render: (o) => <span className="font-medium">{o.dealer?.firmName}</span>, exportValue: (o) => o.dealer?.firmName || '' },
    { header: 'Amount (INR)', render: (o) => <span className="font-bold">{formatINR(o.totalAmount)}</span>, exportValue: (o) => o.totalAmount },
    { header: 'Status', render: (o) => <StatusBadge status={o.status} />, exportValue: (o) => ORDER_STATUS_META[o.status]?.label || o.status },
    {
      header: 'View',
      align: 'right',
      exportable: false,
      render: (o) => (
        <button
          onClick={() => setSelectedOrder(o)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> Inspect
        </button>
      ),
    },
  ];

  const userColumns = [
    {
      header: 'Name & Contact',
      render: (u) => (
        <div>
          <p className="font-bold text-slate-800">{u.name}</p>
          <p className="text-[11px] text-slate-400">{u.email} • {u.phone}</p>
        </div>
      ),
      exportValue: (u) => `${u.name} (${u.email}, ${u.phone})`,
    },
    {
      header: 'Role & Designation',
      render: (u) => (
        <div>
          <span className="uppercase font-bold text-amber-800">{u.role}</span>
          {u.designation && <p className="text-[11px] text-slate-500">{u.designation}</p>}
        </div>
      ),
      exportValue: (u) => `${u.role.toUpperCase()}${u.designation ? ` (${u.designation})` : ''}`,
    },
    {
      header: 'Reports To',
      render: (u) => u.reportingTo ? `${u.reportingTo.name} (${u.reportingTo.role?.toUpperCase()})` : '—',
      exportValue: (u) => u.reportingTo ? `${u.reportingTo.name} (${u.reportingTo.role})` : '',
    },
    { header: 'Region', accessor: 'region' },
    {
      header: 'Status',
      render: (u) => (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
          {u.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
      exportValue: (u) => (u.isActive ? 'Active' : 'Inactive'),
    },
    {
      header: 'Action',
      align: 'right',
      exportable: false,
      render: (u) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            onClick={() => {
              setEditingUserId(u._id);
              setUserForm({
                name: u.name || '',
                email: u.email || '',
                phone: u.phone || '',
                role: u.role || 'sales',
                designation: u.designation || '',
                region: u.region || '',
                reportingTo: u.reportingTo?._id || u.reportingTo || '',
                password: '',
              });
              setOpenModal('user');
            }}
            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
            title="Edit Employee"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleToggleUser(u)}
            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold cursor-pointer"
          >
            {u.isActive ? 'Deactivate' : 'Activate'}
          </button>
          {u.role !== 'admin' && (
            <button
              onClick={() => handleDeleteUser(u)}
              className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
              title="Remove Employee"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const productColumns = [
    { header: 'SR. No.', render: (p) => <span className="font-bold text-slate-600">{p.srNo || '—'}</span>, exportValue: (p) => p.srNo || '' },
    {
      header: 'Name of products',
      render: (p) => (
        <div>
          <p className="font-bold text-slate-800">{p.name}</p>
          <p className="text-[11px] text-slate-400">{p.category?.name || '—'}</p>
        </div>
      ),
      exportValue: (p) => p.name,
    },
    { header: 'Case/Bag/Drum/Pouch', render: (p) => p.packType || '—', exportValue: (p) => p.packType || '' },
    { header: 'Outer Bag', render: (p) => <span className="font-semibold">{p.outerBag || p.unit}</span>, exportValue: (p) => p.outerBag || p.unit },
    { header: 'Without GST rate', render: (p) => <span className="font-semibold">₹{Number(p.unitPrice).toFixed(2)}</span>, exportValue: (p) => Number(p.unitPrice).toFixed(2) },
    { header: 'Include GST', render: (p) => <span className="font-bold text-emerald-700">{p.includeGst || '—'}</span>, exportValue: (p) => p.includeGst || '' },
    { header: 'MRP/Unit', render: (p) => <span className="font-bold text-slate-800">{p.mrp || '—'}</span>, exportValue: (p) => p.mrp || '' },
    {
      header: 'Action',
      align: 'right',
      exportable: false,
      render: (p) => (
        <button
          onClick={() => {
            setEditingProductId(p._id);
            setProdForm({
              srNo: p.srNo || '',
              name: p.name || '',
              sku: p.sku || '',
              category: p.category?._id || p.category || '',
              packType: p.packType || 'Bag',
              outerBag: p.outerBag || '',
              unit: p.unit || '',
              unitPrice: p.unitPrice ?? '',
              includeGst: p.includeGst || '',
              mrp: p.mrp || '',
              gstPercent: p.gstPercent || 5,
              availabilityStatus: p.availabilityStatus || 'Available',
              materialNote: p.materialNote || '',
            });
            setOpenModal('product');
          }}
          className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
          title="Edit Product"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  const dealerColumns = [
    { header: 'Firm Name', render: (d) => <span className="font-bold text-slate-800">{d.firmName}</span>, exportValue: (d) => d.firmName },
    { header: 'Contact', render: (d) => `${d.name} • ${d.phone}`, exportValue: (d) => `${d.name} (${d.phone})` },
    {
      header: 'Assigned Sales Person',
      render: (d) => d.assignedSalesPerson ? <span className="font-semibold text-amber-800">{d.assignedSalesPerson.name}</span> : <span className="text-slate-400">Unassigned</span>,
      exportValue: (d) => d.assignedSalesPerson?.name || 'Unassigned',
    },
    { header: 'Region', accessor: 'region' },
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
    {
      header: 'Action',
      align: 'right',
      exportable: false,
      render: (d) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            onClick={() => {
              setEditingDealerId(d._id);
              setDealerForm({
                name: d.name || '',
                firmName: d.firmName || '',
                phone: d.phone || '',
                gstNumber: d.gstNumber || '',
                region: d.region || '',
                assignedSalesPerson: d.assignedSalesPerson?._id || d.assignedSalesPerson || '',
                creditLimit: d.creditLimit ?? 200000,
                pendingDues: d.pendingDues ?? 0,
                address: d.address || '',
              });
              setOpenModal('dealer');
            }}
            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
            title="Edit Distributor"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDeleteDealer(d)}
            className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
            title="Delete Distributor"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const attendanceColumns = [
    { header: 'Date', render: (a) => <span className="font-bold">{a.date}</span>, exportValue: (a) => a.date },
    { header: 'Executive', render: (a) => a.user?.name || '—', exportValue: (a) => a.user?.name || '' },
    { header: 'Status', accessor: 'status' },
    { header: 'Location', accessor: 'location' },
    { header: 'Notes', render: (a) => <span className="text-slate-500">{a.notes || '—'}</span>, exportValue: (a) => a.notes || '' },
  ];

  return (
    <PanelLayout theme={theme} navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {toast && (
        <div className="mb-4 p-3 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-md">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading Main Admin Portal...</div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total System Revenue" value={formatINR(data.stats.totalRevenue)} icon={IndianRupee} theme={theme} />
                <StatCard label="Total Orders" value={data.stats.totalOrders || 0} icon={CheckCircle2} theme={theme} />
                <StatCard label="Pending Party Dues" value={formatINR(data.stats.pendingDues)} icon={AlertTriangle} theme={theme} alert={data.stats.pendingDues > 0} />
                <StatCard label="Dispatched Orders" value={data.stats.dispatchedOrders || 0} icon={Truck} theme={theme} />
              </div>

              <DataTable
                title="Live Order Pipeline (All Modules)"
                subtitle="Central oversight view. Order editing is strictly restricted to RM and AGM."
                columns={orderColumns}
                data={data.orders}
                theme={theme}
                exportFileName="Admin_Order_Pipeline"
                searchPlaceholder="Search order #, dealer, sales exec..."
              />
            </div>
          )}

          {activeTab === 'users' && (
            <DataTable
              title="Manage All Teams"
              subtitle="Add or manage Sales Executives, RM, AGM, Account Team, and Factory users."
              columns={userColumns}
              data={filteredUsers}
              theme={theme}
              exportFileName="Admin_Team_Members"
              searchPlaceholder="Search name, email, role..."
              headerActions={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-1 text-[11px]">
                    {['all', 'sales', 'rm', 'agm', 'accountant', 'factory'].map((r) => (
                      <button
                        key={r}
                        onClick={() => setRoleFilter(r)}
                        className={`px-2.5 py-1 rounded-full font-bold uppercase cursor-pointer ${
                          roleFilter === r ? theme.activeNav : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setEditingUserId(null);
                      setUserForm({ name: '', email: '', phone: '', role: 'sales', designation: '', region: 'Central UP', reportingTo: '', password: 'AgriFlow@2026' });
                      setOpenModal('user');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" /> Add Team Member
                  </button>
                </div>
              }
            />
          )}

          {activeTab === 'catalog' && (
            <div className="space-y-5">
              {/* Categories Strip */}
              <div className={`bg-white/95 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.cardBorder}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" /> Categories:
                  </span>
                  {data.categories.map((c) => (
                    <button
                      type="button"
                      key={c._id}
                      onClick={() => {
                        setEditingCategoryId(c._id);
                        setCatName(c.name);
                        setOpenModal('category');
                      }}
                      title="Click to edit category"
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer hover:opacity-80 ${theme.softBadge}`}
                    >
                      {c.name} ✎
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setEditingCategoryId(null);
                    setCatName('');
                    setOpenModal('category');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>

              <DataTable
                title="Products & Pricing"
                subtitle="Manage fertilizer catalog, unit rates, and basic availability status."
                columns={productColumns}
                data={data.products}
                theme={theme}
                exportFileName="Admin_Products_Catalog"
                searchPlaceholder="Search product name, SKU, category..."
                headerActions={
                  <button
                    onClick={() => {
                      setEditingProductId(null);
                      setProdForm({ srNo: '', name: '', sku: '', category: data.categories[0]?._id || '', packType: 'Bag', outerBag: '', unit: '', unitPrice: '', includeGst: '', mrp: '', gstPercent: 5, availabilityStatus: 'Available', materialNote: '' });
                      setOpenModal('product');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" /> Add Product
                  </button>
                }
              />
            </div>
          )}

          {activeTab === 'dealers' && (
            <DataTable
              title="Dealers & Outstanding Amounts"
              subtitle="Manage registered parties/dealers and opening dues."
              columns={dealerColumns}
              data={data.dealers}
              theme={theme}
              exportFileName="Admin_Dealers_List"
              searchPlaceholder="Search firm, owner, region..."
              headerActions={
                <button
                  onClick={() => {
                    setEditingDealerId(null);
                    setDealerForm({ name: '', firmName: '', phone: '', gstNumber: '', region: 'Central UP', assignedSalesPerson: '', creditLimit: 200000, pendingDues: 0, address: '' });
                    setOpenModal('dealer');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
                >
                  <Plus className="w-4 h-4" /> Add Dealer
                </button>
              }
            />
          )}

          {activeTab === 'leaves' && (
            <DataTable
              title="Team Leave Requests"
              subtitle="Review and approve or reject leave applications from all departments."
              data={leaves}
              theme={theme}
              exportFileName="Team_Leave_Requests"
              searchPlaceholder="Search employee, role, leave type..."
              columns={[
                {
                  header: 'Employee',
                  render: (l) => (
                    <div>
                      <p className="font-bold text-slate-800">{l.user?.name}</p>
                      <p className="text-[11px] text-slate-400 uppercase">{l.user?.role} • {l.user?.region}</p>
                    </div>
                  ),
                  exportValue: (l) => `${l.user?.name || ''} (${l.user?.role || ''})`,
                },
                { header: 'Type', accessor: 'leaveType' },
                { header: 'Dates', render: (l) => `${l.fromDate} → ${l.toDate} (${l.totalDays}d)`, exportValue: (l) => `${l.fromDate} to ${l.toDate} (${l.totalDays}d)` },
                { header: 'Reason', accessor: 'reason' },
                {
                  header: 'Status',
                  render: (l) => (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        l.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : l.status === 'Rejected'
                          ? 'bg-red-100 text-red-800 border-red-200'
                          : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {l.status}
                    </span>
                  ),
                  exportValue: (l) => l.status,
                },
                {
                  header: 'Action',
                  align: 'right',
                  exportable: false,
                  render: (l) =>
                    l.status === 'Pending' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleReviewLeave(l._id, 'Approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleReviewLeave(l._id, 'Rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">Reviewed</span>
                    ),
                },
              ]}
            />
          )}

          {activeTab === 'reports' && (
            <AdminReportsDrilldown
              data={data}
              theme={theme}
              onInspectOrder={(ord) => setSelectedOrder(ord)}
            />
          )}
        </>
      )}

      {/* Modals for All Admin Forms (Add + Edit) */}
      <FormModal open={openModal === 'user'} onClose={() => setOpenModal(null)} title={editingUserId ? 'Edit Team Member' : 'Add Team Member'} subtitle="Create or modify any employee account & reporting hierarchy" theme={theme}>
        <form onSubmit={handleSaveUser} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Full Name *</label>
              <input type="text" required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Designation</label>
              <input type="text" value={userForm.designation || ''} onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })} placeholder="e.g., Sr. Sales Officer / A.S.M" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Email *</label>
              <input type="email" required value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Phone *</label>
              <input type="text" required value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Role Panel *</label>
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value, reportingTo: '' })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                <option value="sales">Sales Executive</option>
                <option value="rm">Regional Manager (RM)</option>
                <option value="agm">AGM</option>
                <option value="accountant">Account Team</option>
                <option value="factory">Factory Panel</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Region / Zone</label>
              <input type="text" value={userForm.region} onChange={(e) => setUserForm({ ...userForm, region: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          {['sales', 'rm'].includes(userForm.role) && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {userForm.role === 'rm' ? 'Reports To (AGM) *' : 'Reports To (RM / AGM) *'}
              </label>
              <select
                required
                value={userForm.reportingTo}
                onChange={(e) => setUserForm({ ...userForm, reportingTo: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              >
                <option value="">Select {userForm.role === 'rm' ? 'AGM' : 'RM / AGM'}...</option>
                {data.users
                  .filter((u) => (userForm.role === 'rm' ? u.role === 'agm' : ['rm', 'agm'].includes(u.role)))
                  .map((mgr) => (
                    <option key={mgr._id} value={mgr._id}>
                      {mgr.name} ({mgr.role.toUpperCase()} • {mgr.region})
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {editingUserId ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={openModal === 'category'} onClose={() => setOpenModal(null)} title={editingCategoryId ? 'Edit Product Category' : 'Add Product Category'} theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Category Name *</label>
            <input type="text" required placeholder="e.g., Organic Bio-Fertilizers" value={catName} onChange={(e) => setCatName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {editingCategoryId ? 'Save Category' : 'Add Category'}
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={openModal === 'product'} onClose={() => setOpenModal(null)} title={editingProductId ? 'Edit Product (Master Data)' : 'Add Product (Distributor Price List)'} theme={theme}>
        <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">SR. No.</label>
              <input type="text" value={prodForm.srNo} onChange={(e) => setProdForm({ ...prodForm, srNo: e.target.value })} placeholder="e.g., XXV" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Name of Product *</label>
              <input type="text" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">SKU *</label>
              <input type="text" required value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} placeholder="PKN-108" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Pack Type *</label>
              <input type="text" required value={prodForm.packType} onChange={(e) => setProdForm({ ...prodForm, packType: e.target.value })} placeholder="Bag / Pouch / Bottle" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Outer Bag *</label>
              <input type="text" required value={prodForm.outerBag} onChange={(e) => setProdForm({ ...prodForm, outerBag: e.target.value })} placeholder="1Kgx25" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Without GST Rate *</label>
              <input type="number" step="0.01" required value={prodForm.unitPrice} onChange={(e) => setProdForm({ ...prodForm, unitPrice: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Include GST</label>
              <input type="text" value={prodForm.includeGst} onChange={(e) => setProdForm({ ...prodForm, includeGst: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">MRP / Unit</label>
              <input type="text" value={prodForm.mrp} onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Category *</label>
              <select value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                {data.categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Availability</label>
              <select value={prodForm.availabilityStatus} onChange={(e) => setProdForm({ ...prodForm, availabilityStatus: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                <option value="Available">Available</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {editingProductId ? 'Save Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={openModal === 'dealer'} onClose={() => setOpenModal(null)} title={editingDealerId ? 'Edit Distributor (Master Data)' : 'Add Party / Dealer'} theme={theme}>
        <form onSubmit={handleSaveDealer} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Firm Name *</label>
            <input type="text" required value={dealerForm.firmName} onChange={(e) => setDealerForm({ ...dealerForm, firmName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Owner Name *</label>
              <input type="text" required value={dealerForm.name} onChange={(e) => setDealerForm({ ...dealerForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Phone *</label>
              <input type="text" required value={dealerForm.phone} onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Region</label>
              <input type="text" value={dealerForm.region} onChange={(e) => setDealerForm({ ...dealerForm, region: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Credit Limit (₹)</label>
              <input type="number" value={dealerForm.creditLimit ?? 200000} onChange={(e) => setDealerForm({ ...dealerForm, creditLimit: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Opening Dues (₹)</label>
              <input type="number" value={dealerForm.pendingDues} onChange={(e) => setDealerForm({ ...dealerForm, pendingDues: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Address</label>
            <input type="text" value={dealerForm.address} onChange={(e) => setDealerForm({ ...dealerForm, address: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Assign to Sales Executive / RM *</label>
            <select
              required
              value={dealerForm.assignedSalesPerson}
              onChange={(e) => setDealerForm({ ...dealerForm, assignedSalesPerson: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="">Select Sales Executive / RM...</option>
              {data.users
                .filter((u) => ['sales', 'rm', 'agm'].includes(u.role))
                .map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.role.toUpperCase()} • {s.region})
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" className={`px-5 py-2 rounded-xl text-white font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}>
              {editingDealerId ? 'Save Distributor' : 'Save Dealer'}
            </button>
          </div>
        </form>
      </FormModal>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          userRole="admin"
          theme={theme}
        />
      )}
    </PanelLayout>
  );
}
