import { MembershipState, STATE_BADGE, STATE_LABEL } from "@/lib/domain";

export function StatCard({
  label,
  value,
  hint,
  accent = "text-zinc-900",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
  icon?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-600">{label}</span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      <div className={`mt-2 text-3xl font-bold ${accent}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

export function StateBadge({ state }: { state: MembershipState }) {
  return (
    <span className={`badge ${STATE_BADGE[state]}`}>{STATE_LABEL[state]}</span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="card p-8 text-center text-sm text-zinc-500">{children}</div>
  );
}
