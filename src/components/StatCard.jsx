export default function StatCard({ label, value, subtext, icon: Icon, theme, alert }) {
  return (
    <div
      className={`bg-white/95 backdrop-blur-sm rounded-2xl border p-4 sm:p-5 shadow-sm transition-all hover:shadow-md ${
        alert ? 'border-orange-300 ring-2 ring-orange-100' : theme.cardBorder
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {label}
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {value}
          </p>
          {subtext && <p className="mt-1 text-xs text-slate-500 truncate">{subtext}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl border ${theme.softBadge} shrink-0`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
