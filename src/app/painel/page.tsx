import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate, formatDateTime, daysUntil } from "@/lib/format";
import { StatCard, PageHeader, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const in7days = new Date(now);
  in7days.setDate(in7days.getDate() + 7);

  const [
    totalStudents,
    activeMembers,
    checkinsToday,
    revenueAgg,
    pendingAgg,
    pendingCount,
    expiring,
    recentCheckins,
    pendingPayments,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.membership.count({
      where: { status: "ACTIVE", endDate: { gte: now } },
    }),
    prisma.checkIn.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "PAID", paidAt: { gte: startOfMonth } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "PENDING" },
    }),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.membership.findMany({
      where: { status: "ACTIVE", endDate: { gte: now, lte: in7days } },
      include: { user: true },
      orderBy: { endDate: "asc" },
    }),
    prisma.checkIn.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.payment.findMany({
      where: { status: "PENDING" },
      include: { user: true },
      orderBy: { dueDate: "asc" },
      take: 8,
    }),
  ]);

  const revenue = revenueAgg._sum.amount ?? 0;
  const pendingTotal = pendingAgg._sum.amount ?? 0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Visão geral da academia hoje"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Alunos ativos"
          value={String(activeMembers)}
          hint={`${totalStudents} cadastrados no total`}
          accent="text-brand-600"
        />
        <StatCard
          label="Receita do mês"
          value={formatCurrency(revenue)}
          hint={now.toLocaleDateString("pt-BR", { month: "long" })}
          accent="text-brand-600"
        />
        <StatCard
          label="Check-ins hoje"
          value={String(checkinsToday)}
          hint="Presenças registradas"
          accent="text-brand-600"
        />
        <StatCard
          label="A receber"
          value={formatCurrency(pendingTotal)}
          hint={`${pendingCount} pagamento(s) pendente(s)`}
          accent="text-brand-600"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Vencimentos próximos */}
        <section>
          <h2 className="mb-3 text-lg font-semibold">
            Matrículas a vencer (7 dias)
          </h2>
          {expiring.length === 0 ? (
            <EmptyState>Nenhuma matrícula vence nos próximos dias.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {expiring.map((m) => {
                const d = daysUntil(m.endDate);
                return (
                  <Link
                    key={m.id}
                    href={`/painel/alunos/${m.userId}`}
                    className="flex items-center justify-between p-4 transition hover:bg-zinc-50"
                  >
                    <div>
                      <p className="font-medium">{m.user.name}</p>
                      <p className="text-xs text-zinc-500">
                        {m.planName} · vence {formatDate(m.endDate)}
                      </p>
                    </div>
                    <span className="badge border-brand-500/30 bg-brand-500/10 text-brand-700">
                      {d === 0 ? "vence hoje" : `${d} dia(s)`}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Inadimplentes */}
        <section>
          <h2 className="mb-3 text-lg font-semibold">Pagamentos pendentes</h2>
          {pendingPayments.length === 0 ? (
            <EmptyState>Sem pendências financeiras.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {pendingPayments.map((p) => (
                <Link
                  key={p.id}
                  href={`/painel/alunos/${p.userId}`}
                  className="flex items-center justify-between p-4 transition hover:bg-zinc-50"
                >
                  <div>
                    <p className="font-medium">{p.user.name}</p>
                    <p className="text-xs text-zinc-500">
                      {p.reference ?? "Mensalidade"} · venc. {formatDate(p.dueDate)}
                    </p>
                  </div>
                  <span className="font-semibold text-brand-700">
                    {formatCurrency(p.amount)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Check-ins recentes */}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">Últimos check-ins</h2>
        {recentCheckins.length === 0 ? (
          <EmptyState>Nenhum check-in registrado ainda.</EmptyState>
        ) : (
          <div className="card divide-y divide-zinc-200">
            {recentCheckins.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-4">
                <p className="font-medium">{c.user.name}</p>
                <p className="text-sm text-zinc-500">
                  {formatDateTime(c.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
