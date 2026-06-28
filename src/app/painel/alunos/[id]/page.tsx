import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate, formatDateTime, daysUntil } from "@/lib/format";
import { membershipState, PAYMENT_METHOD_LABEL } from "@/lib/domain";
import { StateBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import {
  enrollMembership,
  cancelMembership,
  registerPayment,
  markPaymentPaid,
  deletePayment,
  createWorkout,
  addExercise,
  deleteExercise,
  deleteWorkout,
  toggleStudentActive,
  deleteStudent,
} from "../actions";
import { checkInStudent } from "../../presenca/actions";

export const dynamic = "force-dynamic";

export default async function AlunoDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [aluno, plans, checkinCount, recentCheckins] = await Promise.all([
    prisma.user.findUnique({
      where: { id: params.id },
      include: {
        memberships: { orderBy: { createdAt: "desc" } },
        payments: { orderBy: { createdAt: "desc" } },
        workoutPlans: {
          orderBy: { createdAt: "desc" },
          include: { exercises: { orderBy: { order: "asc" } } },
        },
      },
    }),
    prisma.plan.findMany({ where: { active: true }, orderBy: { price: "asc" } }),
    prisma.checkIn.count({ where: { userId: params.id } }),
    prisma.checkIn.findMany({
      where: { userId: params.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  if (!aluno || aluno.role !== "STUDENT") notFound();

  const current = aluno.memberships[0] ?? null;
  const state = membershipState(current);

  return (
    <div>
      <Link
        href="/painel/alunos"
        className="text-sm text-zinc-600 hover:text-zinc-800"
      >
        ← Voltar para alunos
      </Link>

      {/* Cabeçalho */}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{aluno.name}</h1>
          <p className="text-sm text-zinc-600">
            {aluno.email}
            {aluno.phone ? ` · ${aluno.phone}` : ""}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <StateBadge state={state} />
            {!aluno.active && (
              <span className="badge border-zinc-300 bg-zinc-200 text-zinc-600">
                Cadastro inativo
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <form action={checkInStudent}>
            <input type="hidden" name="userId" value={aluno.id} />
            <input type="hidden" name="redirectTo" value={`/painel/alunos/${aluno.id}`} />
            <SubmitButton pendingText="Registrando...">Registrar presença</SubmitButton>
          </form>
          <form action={toggleStudentActive}>
            <input type="hidden" name="id" value={aluno.id} />
            <SubmitButton className="btn-ghost text-sm">
              {aluno.active ? "Inativar" : "Reativar"}
            </SubmitButton>
          </form>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Coluna esquerda: matrícula + financeiro */}
        <div className="space-y-6 lg:col-span-2">
          {/* Matrícula atual */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Matrícula</h2>
            {current ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xl font-bold">{current.planName}</p>
                  <p className="text-sm text-zinc-600">
                    {formatDate(current.startDate)} → {formatDate(current.endDate)}{" "}
                    · {formatCurrency(current.price)}
                  </p>
                  {state !== "CANCELADA" && (
                    <p className="mt-1 text-sm">
                      {daysUntil(current.endDate) >= 0
                        ? `${daysUntil(current.endDate)} dia(s) restantes`
                        : `Vencida há ${Math.abs(daysUntil(current.endDate))} dia(s)`}
                    </p>
                  )}
                </div>
                {state !== "CANCELADA" && state !== "VENCIDA" && (
                  <form action={cancelMembership}>
                    <input type="hidden" name="id" value={current.id} />
                    <input type="hidden" name="userId" value={aluno.id} />
                    <SubmitButton
                      className="btn-ghost text-sm text-brand-700"
                      confirm="Cancelar a matrícula deste aluno?"
                    >
                      Cancelar matrícula
                    </SubmitButton>
                  </form>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-zinc-500">
                Aluno ainda não possui matrícula.
              </p>
            )}

            {/* Nova matrícula / renovação */}
            <form
              action={enrollMembership}
              className="mt-5 grid gap-3 border-t border-zinc-200 pt-5 sm:grid-cols-2"
            >
              <input type="hidden" name="userId" value={aluno.id} />
              <div>
                <label className="label">Plano</label>
                <select name="planId" className="input" required>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatCurrency(p.price)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Forma de pagamento</label>
                <select name="method" className="input">
                  <option value="PIX">Pix</option>
                  <option value="CARD">Cartão</option>
                  <option value="CASH">Dinheiro</option>
                  <option value="BOLETO">Boleto</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" name="paid" defaultChecked className="h-4 w-4" />
                Pagamento já recebido
              </label>
              <div className="sm:text-right">
                <SubmitButton>
                  {current ? "Renovar / trocar plano" : "Matricular"}
                </SubmitButton>
              </div>
            </form>
          </section>

          {/* Financeiro */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Financeiro</h2>

            <form
              action={registerPayment}
              className="mt-3 grid gap-3 sm:grid-cols-4"
            >
              <input type="hidden" name="userId" value={aluno.id} />
              <input
                name="amount"
                className="input"
                placeholder="Valor (R$)"
                required
              />
              <input
                name="reference"
                className="input sm:col-span-2"
                placeholder="Referência (ex.: Mensalidade Julho)"
              />
              <select name="method" className="input">
                <option value="PIX">Pix</option>
                <option value="CARD">Cartão</option>
                <option value="CASH">Dinheiro</option>
                <option value="BOLETO">Boleto</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-zinc-700 sm:col-span-2">
                <input type="checkbox" name="paid" defaultChecked className="h-4 w-4" />
                Recebido agora
              </label>
              <div className="sm:col-span-2 sm:text-right">
                <SubmitButton className="btn-ghost">+ Lançar pagamento</SubmitButton>
              </div>
            </form>

            <div className="mt-5 space-y-2">
              {aluno.payments.length === 0 ? (
                <p className="text-sm text-zinc-500">Nenhum lançamento.</p>
              ) : (
                aluno.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {p.reference ?? "Mensalidade"}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {PAYMENT_METHOD_LABEL[p.method] ?? p.method} ·{" "}
                        {p.status === "PAID"
                          ? `pago em ${formatDate(p.paidAt)}`
                          : `venc. ${formatDate(p.dueDate)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">
                        {formatCurrency(p.amount)}
                      </span>
                      {p.status === "PAID" ? (
                        <span className="badge border-brand-500/30 bg-brand-500/10 text-brand-700">
                          Pago
                        </span>
                      ) : (
                        <form action={markPaymentPaid}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="userId" value={aluno.id} />
                          <SubmitButton className="badge border-brand-500/40 bg-brand-500/10 text-brand-700 hover:bg-brand-500/20">
                            Marcar pago
                          </SubmitButton>
                        </form>
                      )}
                      <form action={deletePayment}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="userId" value={aluno.id} />
                        <SubmitButton
                          className="text-zinc-500 hover:text-brand-600"
                          confirm="Excluir este lançamento?"
                          pendingText="..."
                        >
                          ✕
                        </SubmitButton>
                      </form>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Fichas de treino */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Fichas de treino</h2>

            {aluno.workoutPlans.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">
                Nenhuma ficha cadastrada.
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {aluno.workoutPlans.map((w) => {
                  const byDay = w.exercises.reduce<Record<string, typeof w.exercises>>(
                    (acc, ex) => {
                      (acc[ex.dayLabel] ??= []).push(ex);
                      return acc;
                    },
                    {}
                  );
                  return (
                    <div
                      key={w.id}
                      className="rounded-xl border border-zinc-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{w.title}</p>
                          <p className="text-xs text-zinc-500">
                            {[w.goal, w.instructor].filter(Boolean).join(" · ") ||
                              "—"}
                          </p>
                        </div>
                        <form action={deleteWorkout}>
                          <input type="hidden" name="id" value={w.id} />
                          <input type="hidden" name="userId" value={aluno.id} />
                          <SubmitButton
                            className="text-zinc-500 hover:text-brand-600"
                            confirm="Excluir esta ficha inteira?"
                            pendingText="..."
                          >
                            Excluir ficha
                          </SubmitButton>
                        </form>
                      </div>

                      {Object.entries(byDay).map(([day, exs]) => (
                        <div key={day} className="mt-3">
                          <p className="text-sm font-medium text-brand-700">{day}</p>
                          <ul className="mt-1 space-y-1">
                            {exs.map((ex) => (
                              <li
                                key={ex.id}
                                className="flex items-center justify-between text-sm text-zinc-700"
                              >
                                <span>
                                  {ex.name} —{" "}
                                  <span className="text-zinc-500">
                                    {ex.sets}x{ex.reps}
                                    {ex.rest ? ` · ${ex.rest}` : ""}
                                  </span>
                                </span>
                                <form action={deleteExercise}>
                                  <input type="hidden" name="id" value={ex.id} />
                                  <input
                                    type="hidden"
                                    name="userId"
                                    value={aluno.id}
                                  />
                                  <SubmitButton
                                    className="text-zinc-400 hover:text-brand-600"
                                    pendingText="..."
                                  >
                                    ✕
                                  </SubmitButton>
                                </form>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}

                      {/* Adicionar exercício */}
                      <form
                        action={addExercise}
                        className="mt-3 grid gap-2 border-t border-zinc-200 pt-3 sm:grid-cols-6"
                      >
                        <input type="hidden" name="workoutPlanId" value={w.id} />
                        <input type="hidden" name="userId" value={aluno.id} />
                        <input
                          name="dayLabel"
                          className="input sm:col-span-2"
                          placeholder="Treino A - Peito"
                        />
                        <input
                          name="name"
                          className="input sm:col-span-2"
                          placeholder="Exercício"
                          required
                        />
                        <input
                          name="sets"
                          className="input"
                          placeholder="Séries"
                          defaultValue="3"
                        />
                        <input
                          name="reps"
                          className="input"
                          placeholder="Reps"
                          defaultValue="12"
                        />
                        <div className="sm:col-span-6 sm:text-right">
                          <SubmitButton className="btn-ghost text-sm">
                            + Exercício
                          </SubmitButton>
                        </div>
                      </form>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Nova ficha */}
            <form
              action={createWorkout}
              className="mt-5 grid gap-3 border-t border-zinc-200 pt-5 sm:grid-cols-3"
            >
              <input type="hidden" name="userId" value={aluno.id} />
              <input
                name="title"
                className="input sm:col-span-3"
                placeholder="Título da ficha (ex.: Treino ABC - Hipertrofia)"
                required
              />
              <input name="goal" className="input" placeholder="Objetivo" />
              <input
                name="instructor"
                className="input"
                placeholder="Professor"
              />
              <div className="sm:text-right">
                <SubmitButton className="btn-ghost">+ Nova ficha</SubmitButton>
              </div>
            </form>
          </section>
        </div>

        {/* Coluna direita: frequência + zona de risco */}
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Frequência</h2>
            <p className="mt-2 text-3xl font-bold text-brand-600">{checkinCount}</p>
            <p className="text-xs text-zinc-500">check-ins no total</p>
            <div className="mt-4 space-y-2">
              {recentCheckins.length === 0 ? (
                <p className="text-sm text-zinc-500">Sem presenças ainda.</p>
              ) : (
                recentCheckins.map((c) => (
                  <p key={c.id} className="text-sm text-zinc-600">
                    {formatDateTime(c.createdAt)}
                  </p>
                ))
              )}
            </div>
          </section>

          <section className="card border-brand-200 p-6">
            <h2 className="text-lg font-semibold text-brand-700">Zona de risco</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Remover o aluno apaga matrículas, pagamentos e fichas.
            </p>
            <form action={deleteStudent} className="mt-3">
              <input type="hidden" name="id" value={aluno.id} />
              <SubmitButton
                className="btn-ghost text-sm text-brand-700"
                confirm={`Excluir definitivamente ${aluno.name}?`}
                pendingText="Excluindo..."
              >
                Excluir aluno
              </SubmitButton>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
