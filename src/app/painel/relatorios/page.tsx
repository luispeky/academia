import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { membershipState, MembershipState, STATE_LABEL } from "@/lib/domain";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function BarChart({
  items,
  format = (n: number) => String(n),
}: {
  items: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="flex items-end justify-between gap-2" style={{ height: 180 }}>
      {items.map((it, idx) => (
        <div key={idx} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex w-full flex-1 items-end">
            <div
              className="w-full rounded-t-md bg-gradient-to-t from-wine-800 to-wine-500 transition-all"
              style={{ height: `${(it.value / max) * 100}%`, minHeight: it.value > 0 ? 4 : 0 }}
              title={format(it.value)}
            />
          </div>
          <span className="text-[11px] font-medium text-zinc-500">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

export default async function RelatoriosPage() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    paidPayments,
    pending,
    totalStudents,
    activeMembers,
    newThisMonth,
    totalCheckins,
    recentCheckins,
    byPlanRaw,
    topFrequent,
    studentsWithM,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PAID", paidAt: { gte: sixMonthsAgo } },
      select: { amount: true, paidAt: true },
    }),
    prisma.payment.findMany({
      where: { status: "PENDING" },
      select: { userId: true, amount: true },
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.membership.count({ where: { status: "ACTIVE", endDate: { gte: now } } }),
    prisma.user.count({
      where: { role: "STUDENT", createdAt: { gte: startOfMonth } },
    }),
    prisma.checkIn.count(),
    prisma.checkIn.findMany({
      where: {
        createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) },
      },
      select: { createdAt: true },
    }),
    prisma.membership.groupBy({
      by: ["planName"],
      where: { status: "ACTIVE", endDate: { gte: now } },
      _count: { _all: true },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      include: { _count: { select: { checkIns: true } } },
      orderBy: { checkIns: { _count: "desc" } },
      take: 6,
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      include: { memberships: { orderBy: { createdAt: "desc" }, take: 1 } },
    }),
  ]);

  // KPIs
  const faturamentoTotal = paidPayments.reduce((s, p) => s + p.amount, 0);
  const ticketMedio =
    paidPayments.length > 0 ? faturamentoTotal / paidPayments.length : 0;
  const pendingTotal = pending.reduce((s, p) => s + p.amount, 0);
  const inadimplentes = new Set(pending.map((p) => p.userId)).size;
  const inadimplenciaPct =
    totalStudents > 0 ? (inadimplentes / totalStudents) * 100 : 0;
  const freqMedia = totalStudents > 0 ? totalCheckins / totalStudents : 0;

  // Receita últimos 6 meses
  const months = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      value: 0,
    };
  });
  for (const p of paidPayments) {
    if (!p.paidAt) continue;
    const d = new Date(p.paidAt);
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (m) m.value += p.amount;
  }

  // Check-ins por dia da semana (últimos 30 dias)
  const weekdayBuckets = WEEKDAYS.map((label) => ({ label, value: 0 }));
  for (const c of recentCheckins) {
    weekdayBuckets[new Date(c.createdAt).getDay()].value += 1;
  }

  // Distribuição por plano
  const byPlan = byPlanRaw
    .map((b) => ({ name: b.planName, count: b._count._all }))
    .sort((a, b) => b.count - a.count);
  const planTotal = byPlan.reduce((s, p) => s + p.count, 0) || 1;

  // Distribuição por status
  const statusCounts: Record<MembershipState, number> = {
    ATIVA: 0,
    A_VENCER: 0,
    VENCIDA: 0,
    CANCELADA: 0,
    SEM_PLANO: 0,
  };
  for (const s of studentsWithM) {
    statusCounts[membershipState(s.memberships[0] ?? null)] += 1;
  }
  const statusRows: { state: MembershipState; color: string }[] = [
    { state: "ATIVA", color: "bg-brand-300" },
    { state: "A_VENCER", color: "bg-brand-500" },
    { state: "VENCIDA", color: "bg-brand-800" },
    { state: "SEM_PLANO", color: "bg-zinc-400" },
  ];

  return (
    <div>
      {/* Banner vinho */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-wine-900 via-wine-700 to-wine-600 p-6 text-white shadow-sm">
        <h1 className="text-2xl font-bold">Relatórios & Análises</h1>
        <p className="mt-1 text-sm text-wine-100">
          Indicadores de desempenho da academia ·{" "}
          {now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Faturamento (6 meses)"
          value={formatCurrency(faturamentoTotal)}
        />
        <KpiCard
          label="Ticket médio"
          value={formatCurrency(ticketMedio)}
        />
        <KpiCard
          label="Inadimplência"
          value={`${inadimplenciaPct.toFixed(1)}%`}
          hint={`${inadimplentes} aluno(s) · ${formatCurrency(pendingTotal)}`}
        />
        <KpiCard
          label="Frequência média"
          value={freqMedia.toFixed(1)}
          hint="check-ins por aluno"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Alunos ativos" value={String(activeMembers)} />
        <KpiCard label="Total de alunos" value={String(totalStudents)} />
        <KpiCard
          label="Novos no mês"
          value={`+${newThisMonth}`}
        />
      </div>

      {/* Gráficos */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Receita por mês</h2>
          <p className="mb-4 text-xs text-zinc-500">Últimos 6 meses</p>
          <BarChart items={months} format={formatCurrency} />
          <div className="mt-3 text-right text-sm text-wine-700">
            Total: <span className="font-semibold">{formatCurrency(faturamentoTotal)}</span>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold">Check-ins por dia da semana</h2>
          <p className="mb-4 text-xs text-zinc-500">Últimos 30 dias</p>
          <BarChart items={weekdayBuckets} />
          <div className="mt-3 text-right text-sm text-wine-700">
            Total no período:{" "}
            <span className="font-semibold">
              {recentCheckins.length} check-ins
            </span>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Distribuição por plano */}
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Alunos por plano</h2>
          <p className="mb-4 text-xs text-zinc-500">Matrículas ativas</p>
          {byPlan.length === 0 ? (
            <p className="text-sm text-zinc-500">Sem matrículas ativas.</p>
          ) : (
            <div className="space-y-3">
              {byPlan.map((p) => {
                const pct = (p.count / planTotal) * 100;
                return (
                  <div key={p.name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium text-zinc-700">{p.name}</span>
                      <span className="text-zinc-500">
                        {p.count} · {pct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-wine-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-wine-700 to-wine-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Status das matrículas */}
          <h3 className="mt-6 text-sm font-semibold text-zinc-700">
            Situação das matrículas
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {statusRows.map((r) => (
              <div
                key={r.state}
                className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3"
              >
                <span className={`h-3 w-3 rounded-full ${r.color}`} />
                <div>
                  <p className="text-lg font-bold leading-none">
                    {statusCounts[r.state]}
                  </p>
                  <p className="text-xs text-zinc-500">{STATE_LABEL[r.state]}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Ranking de frequência */}
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Alunos mais frequentes</h2>
          <p className="mb-4 text-xs text-zinc-500">Ranking por check-ins</p>
          <div className="space-y-2">
            {topFrequent.map((s, idx) => (
              <Link
                key={s.id}
                href={`/painel/alunos/${s.id}`}
                className="flex items-center justify-between rounded-xl border border-zinc-200 p-3 transition hover:bg-wine-50"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                      idx === 0
                        ? "bg-wine-700"
                        : idx === 1
                        ? "bg-wine-500"
                        : idx === 2
                        ? "bg-wine-400"
                        : "bg-zinc-300"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-medium text-zinc-800">{s.name}</span>
                </div>
                <span className="text-sm font-semibold text-wine-700">
                  {s._count.checkIns} check-ins
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-500">{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-wine-50 text-base">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2 text-3xl font-bold text-wine-700">{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}
