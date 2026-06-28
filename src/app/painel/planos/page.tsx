import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createPlan, togglePlan, deletePlan } from "./actions";

export const dynamic = "force-dynamic";

export default async function PlanosPage() {
  const plans = await prisma.plan.findMany({
    orderBy: { price: "asc" },
    include: { _count: { select: { memberships: true } } },
  });

  return (
    <div>
      <PageHeader
        title="Planos"
        subtitle="Defina os planos comercializados pela academia"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.length === 0 ? (
          <EmptyState>Nenhum plano cadastrado.</EmptyState>
        ) : (
          plans.map((p) => (
            <div
              key={p.id}
              className={`card p-5 ${!p.active ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-semibold">{p.name}</h3>
                {!p.active && (
                  <span className="badge border-zinc-300 bg-zinc-200 text-zinc-600">
                    Inativo
                  </span>
                )}
              </div>
              <p className="mt-1 text-2xl font-bold text-brand-600">
                {formatCurrency(p.price)}
              </p>
              <p className="text-xs text-zinc-500">
                {p.durationDays} dias · {p._count.memberships} matrícula(s)
              </p>
              {p.description && (
                <p className="mt-2 text-sm text-zinc-600">{p.description}</p>
              )}

              <div className="mt-4 flex gap-2">
                <form action={togglePlan}>
                  <input type="hidden" name="id" value={p.id} />
                  <SubmitButton className="btn-ghost text-sm" pendingText="...">
                    {p.active ? "Desativar" : "Ativar"}
                  </SubmitButton>
                </form>
                <form action={deletePlan}>
                  <input type="hidden" name="id" value={p.id} />
                  <SubmitButton
                    className="btn-ghost text-sm text-brand-700"
                    confirm="Remover este plano?"
                    pendingText="..."
                  >
                    Excluir
                  </SubmitButton>
                </form>
              </div>
            </div>
          ))
        )}
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Novo plano</h2>
        <form
          action={createPlan}
          className="card grid gap-4 p-6 sm:grid-cols-2"
        >
          <div>
            <label className="label">Nome *</label>
            <input name="name" className="input" placeholder="Mensal" required />
          </div>
          <div>
            <label className="label">Valor (R$) *</label>
            <input name="price" className="input" placeholder="99,90" required />
          </div>
          <div>
            <label className="label">Duração (dias) *</label>
            <input
              name="durationDays"
              className="input"
              placeholder="30"
              defaultValue="30"
              required
            />
          </div>
          <div>
            <label className="label">Descrição</label>
            <input
              name="description"
              className="input"
              placeholder="O que está incluído"
            />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton>Cadastrar plano</SubmitButton>
          </div>
        </form>
      </section>
    </div>
  );
}
