import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { membershipState } from "@/lib/domain";
import { PageHeader, StateBadge, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { checkInStudent } from "./actions";

export const dynamic = "force-dynamic";

export default async function PresencaPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = (searchParams.q ?? "").trim();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [students, todayCheckins] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        active: true,
        ...(q
          ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] }
          : {}),
      },
      include: { memberships: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { name: "asc" },
      take: 30,
    }),
    prisma.checkIn.findMany({
      where: { createdAt: { gte: startOfToday } },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Controle de presença"
        subtitle="Registre o check-in dos alunos na recepção"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <form className="mb-4 flex gap-2" action="/painel/presenca">
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar aluno para check-in..."
              className="input"
            />
            <button className="btn-ghost" type="submit">
              Buscar
            </button>
          </form>

          {students.length === 0 ? (
            <EmptyState>Nenhum aluno encontrado.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {students.map((s) => {
                const state = membershipState(s.memberships[0] ?? null);
                const blocked = state === "VENCIDA" || state === "SEM_PLANO";
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{s.name}</p>
                      <div className="mt-1">
                        <StateBadge state={state} />
                      </div>
                    </div>
                    <form action={checkInStudent}>
                      <input type="hidden" name="userId" value={s.id} />
                      <input
                        type="hidden"
                        name="redirectTo"
                        value="/painel/presenca"
                      />
                      <SubmitButton
                        className={
                          blocked
                            ? "btn-ghost text-sm text-brand-700"
                            : "btn-primary text-sm"
                        }
                        confirm={
                          blocked
                            ? "Aluno com matrícula vencida/sem plano. Registrar mesmo assim?"
                            : undefined
                        }
                        pendingText="..."
                      >
                        Check-in
                      </SubmitButton>
                    </form>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Check-ins de hoje */}
        <div>
          <h2 className="mb-3 text-lg font-semibold">
            Hoje · {todayCheckins.length}
          </h2>
          {todayCheckins.length === 0 ? (
            <EmptyState>Nenhuma presença registrada hoje.</EmptyState>
          ) : (
            <div className="card divide-y divide-zinc-200">
              {todayCheckins.map((c) => (
                <div key={c.id} className="p-3.5">
                  <p className="text-sm font-medium">{c.user.name}</p>
                  <p className="text-xs text-zinc-500">
                    {formatDateTime(c.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
