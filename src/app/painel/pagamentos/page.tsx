import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/format";
import { PAYMENT_METHOD_LABEL } from "@/lib/domain";
import { StatCard, PageHeader, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { markPaymentPaid } from "../alunos/actions";

export const dynamic = "force-dynamic";

export default async function PagamentosPage() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [revenueAgg, pendingAgg, pending, recentPaid] = await Promise.all([
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "PAID", paidAt: { gte: startOfMonth } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "PENDING" },
    }),
    prisma.payment.findMany({
      where: { status: "PENDING" },
      include: { user: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.payment.findMany({
      where: { status: "PAID" },
      include: { user: true },
      orderBy: { paidAt: "desc" },
      take: 15,
    }),
  ]);

  const revenue = revenueAgg._sum.amount ?? 0;
  const pendingTotal = pendingAgg._sum.amount ?? 0;

  return (
    <div>
      <PageHeader
        title="Financeiro"
        subtitle="Recebimentos e pendências da academia"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Receita do mês"
          value={formatCurrency(revenue)}
          accent="text-brand-600"
        />
        <StatCard
          label="A receber"
          value={formatCurrency(pendingTotal)}
          hint={`${pending.length} pendente(s)`}
          accent="text-brand-600"
        />
        <StatCard
          label="Pagamentos pagos (últimos)"
          value={String(recentPaid.length)}
          accent="text-brand-600"
        />
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">Pendências</h2>
        {pending.length === 0 ? (
          <EmptyState>Nenhuma pendência.</EmptyState>
        ) : (
          <div className="card divide-y divide-zinc-200">
            {pending.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <Link
                    href={`/painel/alunos/${p.userId}`}
                    className="font-medium hover:text-brand-700"
                  >
                    {p.user.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {p.reference ?? "Mensalidade"} ·{" "}
                    {PAYMENT_METHOD_LABEL[p.method] ?? p.method} · venc.{" "}
                    {formatDate(p.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-brand-700">
                    {formatCurrency(p.amount)}
                  </span>
                  <form action={markPaymentPaid}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="userId" value={p.userId} />
                    <SubmitButton className="btn-primary text-sm" pendingText="...">
                      Confirmar
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">Últimos recebimentos</h2>
        {recentPaid.length === 0 ? (
          <EmptyState>Nenhum recebimento registrado.</EmptyState>
        ) : (
          <div className="card divide-y divide-zinc-200">
            {recentPaid.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-4"
              >
                <div>
                  <Link
                    href={`/painel/alunos/${p.userId}`}
                    className="font-medium hover:text-brand-700"
                  >
                    {p.user.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {p.reference ?? "Mensalidade"} ·{" "}
                    {PAYMENT_METHOD_LABEL[p.method] ?? p.method} · pago em{" "}
                    {formatDate(p.paidAt)}
                  </p>
                </div>
                <span className="font-semibold text-brand-700">
                  {formatCurrency(p.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
