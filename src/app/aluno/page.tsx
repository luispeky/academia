import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate, formatDateTime, daysUntil } from "@/lib/format";
import { membershipState, STATE_LABEL } from "@/lib/domain";
import { StatCard, StateBadge, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { selfCheckIn } from "./actions";

export const dynamic = "force-dynamic";

export default async function AlunoHome() {
  const session = await getSession();
  const aluno = await prisma.user.findUnique({
    where: { id: session!.userId },
    include: {
      memberships: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 6 },
      workoutPlans: {
        where: { active: true },
        orderBy: { createdAt: "desc" },
        include: { exercises: { orderBy: { order: "asc" } } },
      },
      checkIns: { orderBy: { createdAt: "desc" }, take: 6 },
      _count: { select: { checkIns: true } },
    },
  });

  if (!aluno) return null;

  const current = aluno.memberships[0] ?? null;
  const state = membershipState(current);
  const pending = aluno.payments.filter((p) => p.status === "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {aluno.name.split(" ")[0]}</h1>
        <p className="text-sm text-zinc-600">Bem-vindo de volta à OmniFit.</p>
      </div>

      {pending.length > 0 && (
        <div className="rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-3 text-sm text-brand-700">
          Você tem {pending.length} pagamento(s) pendente(s) —{" "}
          {formatCurrency(pending.reduce((s, p) => s + p.amount, 0))}. Procure a
          recepção para regularizar.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Situação"
          value={STATE_LABEL[state]}
          accent={
            state === "ATIVA"
              ? "text-brand-600"
              : state === "A_VENCER"
              ? "text-brand-600"
              : "text-brand-600"
          }
        />
        <StatCard
          label="Plano"
          value={current?.planName ?? "—"}
          hint={current ? `vence ${formatDate(current.endDate)}` : "sem plano"}
        />
        <StatCard
          label="Check-ins"
          value={String(aluno._count.checkIns)}
          accent="text-brand-600"
        />
      </div>

      {/* Plano + check-in */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Minha matrícula</h2>
            {current ? (
              <p className="mt-1 text-sm text-zinc-600">
                {current.planName} ·{" "}
                {daysUntil(current.endDate) >= 0
                  ? `${daysUntil(current.endDate)} dia(s) restantes`
                  : "vencida"}{" "}
                · <StateBadge state={state} />
              </p>
            ) : (
              <p className="mt-1 text-sm text-zinc-600">
                Você ainda não possui um plano ativo.
              </p>
            )}
          </div>
          <form action={selfCheckIn}>
            <SubmitButton pendingText="Registrando...">
              Fazer check-in
            </SubmitButton>
          </form>
        </div>
      </section>

      {/* Ficha de treino */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">Meu treino</h2>
        {aluno.workoutPlans.length === 0 ? (
          <EmptyState>
            Nenhuma ficha de treino cadastrada. Fale com seu professor.
          </EmptyState>
        ) : (
          aluno.workoutPlans.map((w) => {
            const byDay = w.exercises.reduce<Record<string, typeof w.exercises>>(
              (acc, ex) => {
                (acc[ex.dayLabel] ??= []).push(ex);
                return acc;
              },
              {}
            );
            return (
              <div key={w.id} className="card mb-4 p-6">
                <p className="font-semibold">{w.title}</p>
                <p className="text-xs text-zinc-500">
                  {[w.goal, w.instructor].filter(Boolean).join(" · ")}
                </p>
                {w.notes && (
                  <p className="mt-2 text-sm text-zinc-600">{w.notes}</p>
                )}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {Object.entries(byDay).map(([day, exs]) => (
                    <div
                      key={day}
                      className="rounded-xl border border-zinc-200 p-4"
                    >
                      <p className="text-sm font-medium text-brand-700">{day}</p>
                      <ul className="mt-2 space-y-1.5">
                        {exs.map((ex) => (
                          <li key={ex.id} className="text-sm">
                            <span className="text-zinc-800">{ex.name}</span>
                            <span className="text-zinc-500">
                              {" "}
                              — {ex.sets}x{ex.reps}
                              {ex.rest ? ` · ${ex.rest}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Histórico */}
      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Últimos pagamentos</h2>
          {aluno.payments.length === 0 ? (
            <EmptyState>Nenhum pagamento.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {aluno.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {p.reference ?? "Mensalidade"}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {p.status === "PAID"
                        ? `pago ${formatDate(p.paidAt)}`
                        : `venc. ${formatDate(p.dueDate)}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {formatCurrency(p.amount)}
                    </p>
                    <span
                      className={`text-xs ${
                        p.status === "PAID"
                          ? "text-brand-600"
                          : "text-brand-600"
                      }`}
                    >
                      {p.status === "PAID" ? "Pago" : "Pendente"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Minhas presenças</h2>
          {aluno.checkIns.length === 0 ? (
            <EmptyState>Nenhum check-in ainda.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {aluno.checkIns.map((c) => (
                <div key={c.id} className="p-3.5 text-sm text-zinc-700">
                  {formatDateTime(c.createdAt)}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
