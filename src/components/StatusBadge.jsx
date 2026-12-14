import { ORDER_STATUS_META } from '../config/panelThemes';

export default function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.color}`}
    >
      {meta.label}
    </span>
  );
}
