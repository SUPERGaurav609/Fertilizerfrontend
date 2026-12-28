const UNIFIED_NAVRATANA_STYLE = {
  // Unified PK Navratana Golden-Amber & Saffron Theme (Light Mode)
  panelBg: 'bg-amber-50/80',
  sidebarBg: 'bg-gradient-to-b from-amber-50 via-white to-orange-50/50',
  headerBg: 'bg-white/90 border-amber-200/80',
  cardBorder: 'border-amber-200/80',
  accentText: 'text-amber-700',
  accentBg: 'bg-amber-600',
  accentBgHover: 'hover:bg-amber-700',
  softBadge: 'bg-amber-100 text-amber-900 border-amber-300',
  activeNav: 'bg-amber-600 text-white shadow-sm shadow-amber-600/25',
  idleNav: 'text-slate-600 hover:bg-amber-100/70 hover:text-amber-900',
  ringFocus: 'focus:ring-amber-500/30 focus:border-amber-500',
  hex: '#D97706',
  lightHex: '#FFFBEB',
};

export const PANEL_THEMES = {
  sales: {
    key: 'sales',
    title: 'Sales Executive Panel',
    shortTitle: 'Sales Executive',
    subtitle: 'Attendance, Order Entry & Tracking',
    demoEmail: 'sales@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
  rm: {
    key: 'rm',
    title: 'RM / Area Manager Panel',
    shortTitle: 'Regional Manager',
    subtitle: 'Review, Edit & Forward Orders',
    demoEmail: 'rm@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
  agm: {
    key: 'agm',
    title: 'AGM Panel',
    shortTitle: 'AGM',
    subtitle: 'Management Approval & Order Editing',
    demoEmail: 'agm@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
  accountant: {
    key: 'accountant',
    title: 'Account Team Panel',
    shortTitle: 'Accountant',
    subtitle: 'Dues Check, Payments & Invoicing',
    demoEmail: 'accountant@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
  factory: {
    key: 'factory',
    title: 'Factory Panel',
    shortTitle: 'Factory Unit',
    subtitle: 'Material Visibility & Dispatch Slips',
    demoEmail: 'factory@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
  admin: {
    key: 'admin',
    title: 'Main Admin Panel',
    shortTitle: 'Main Admin',
    subtitle: 'Central Oversight, Teams, Catalog & Reports',
    demoEmail: 'admin@pknavratanaagritech.com',
    ...UNIFIED_NAVRATANA_STYLE,
  },
};

export const ORDER_STATUS_META = {
  pending_rm: { label: 'Pending RM Review', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  forwarded_agm: { label: 'Forwarded to AGM', color: 'bg-red-100 text-red-800 border-red-200' },
  pending_accountant: { label: 'Pending Accountant', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  dues_hold: { label: 'Dues Hold (Prompted)', color: 'bg-orange-100 text-orange-900 border-orange-300' },
  accepted_invoiced: { label: 'Accepted & Invoiced', color: 'bg-green-100 text-green-800 border-green-200' },
  partially_dispatched: { label: 'Partially Dispatched', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  dispatched: { label: 'Dispatched', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800 border-red-200' },
};

export const formatINR = (num) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num || 0);
