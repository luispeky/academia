import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { membershipState } from "@/lib/domain";
import { PageHeader, StateBadge, EmptyState } from "@/components/ui";
import { createStudent } from "./actions";

export const dynamic = "force-dynamic";

export default async function AlunosPage({
  searchParams,
}: {
  searchParams: { q?: string; ok?: string; erro?: string };
}) {
  const q = (searchParams.q ?? "").trim();

  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      memberships: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Alunos"
        subtitle={`${students.length} aluno(s) ${q ? "encontrado(s)" : "cadastrado(s)"}`}
        action={
          <a href="#novo" className="btn-primary">
            + Novo aluno
          </a>
        }
      />

      {searchParams.ok === "criado" && (
        <p className="mb-4 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2.5 text-sm text-brand-700">
          Aluno cadastrado com sucesso.
        </p>
      )}
      {searchParams.ok === "removido" && (
        <p className="mb-4 rounded-xl border border-zinc-300 bg-zinc-100 px-4 py-2.5 text-sm text-zinc-700">
          Aluno removido.
        </p>
      )}
      {searchParams.erro === "email" && (
        <p className="mb-4 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2.5 text-sm text-brand-700">
          Já existe um aluno com esse e-mail.
        </p>
      )}

      {/* Busca */}
      <form className="mb-5 flex gap-2" action="/painel/alunos">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome ou e-mail..."
          className="input"
        />
        <button className="btn-ghost" type="submit">
          Buscar
        </button>
      </form>

      {/* Lista */}
      {students.length === 0 ? (
        <EmptyState>Nenhum aluno encontrado.</EmptyState>
      ) : (
        <div className="card divide-y divide-zinc-200">
          {students.map((s) => {
            const state = membershipState(s.memberships[0] ?? null);
            return (
              <Link
                key={s.id}
                href={`/painel/alunos/${s.id}`}
                className="flex items-center justify-between gap-4 p-4 transition hover:bg-zinc-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {s.name}{" "}
                    {!s.active && (
                      <span className="text-xs text-zinc-500">(inativo)</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-zinc-500">{s.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <span className="hidden text-xs text-zinc-500 sm:block">
                    {s.memberships[0]
                      ? `${s.memberships[0].planName} · ${formatDate(
                          s.memberships[0].endDate
                        )}`
                      : "sem plano"}
                  </span>
                  <StateBadge state={state} />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Novo aluno */}
      <section id="novo" className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Cadastrar novo aluno</h2>
        <form action={createStudent} className="card grid gap-4 p-6 sm:grid-cols-2">
          <div>
            <label className="label">Nome completo *</label>
            <input name="name" className="input" required />
          </div>
          <div>
            <label className="label">E-mail *</label>
            <input name="email" type="email" className="input" required />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input name="phone" className="input" placeholder="(91) 9...." />
          </div>
          <div>
            <label className="label">Senha de acesso</label>
            <input
              name="password"
              className="input"
              placeholder="padrão: aluno123"
            />
          </div>
          <div className="sm:col-span-2">
            <button className="btn-primary" type="submit">
              Cadastrar aluno
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
