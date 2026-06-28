import Link from "next/link";
import { getSession } from "@/lib/auth";

const features = [
  {
    title: "Gestão de alunos",
    desc: "Cadastro completo, matrículas, contato e histórico em um só lugar.",
  },
  {
    title: "Planos & financeiro",
    desc: "Controle de mensalidades, recebimentos e inadimplência em tempo real.",
  },
  {
    title: "Controle de presença",
    desc: "Check-in na recepção com 1 clique e relatório de frequência.",
  },
  {
    title: "Fichas de treino",
    desc: "Monte treinos ABC por aluno e disponibilize na área dele.",
  },
  {
    title: "Dashboard gerencial",
    desc: "Alunos ativos, receita do mês, vencimentos e inadimplentes.",
  },
  {
    title: "Alertas de vencimento",
    desc: "Veja quem está a vencer nos próximos dias e evite cancelamentos.",
  },
];

export default async function HomePage() {
  const session = await getSession();
  const dest = session ? (session.role === "ADMIN" ? "/painel" : "/aluno") : "/login";

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2 text-xl font-extrabold">
          OmniFit<span className="text-brand-500">.</span>
        </div>
        <Link href={dest} className="btn-primary">
          {session ? "Acessar painel" : "Entrar"}
        </Link>
      </header>

      <section className="grid items-center gap-10 py-16 md:grid-cols-2">
        <div>
          <span className="badge border-brand-500/30 bg-brand-500/10 text-brand-700">
            Gestão de academias
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-5xl">
            Sua academia organizada do{" "}
            <span className="bg-gradient-to-r from-brand-500 to-brand-500 bg-clip-text text-transparent">
              cadastro ao financeiro
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-zinc-600">
            Controle matrículas, mensalidades, presença e treinos em uma
            plataforma única. Reduza inadimplência e fidelize seus alunos.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={dest} className="btn-primary px-6 py-3 text-base">
              Começar agora
            </Link>
            <a href="#recursos" className="btn-ghost px-6 py-3 text-base">
              Ver recursos
            </a>
          </div>
        </div>

        <div className="card relative overflow-hidden p-6">
          <div className="grid grid-cols-2 gap-4">
            {[
              { k: "Alunos ativos", v: "248", c: "text-brand-600" },
              { k: "Receita do mês", v: "R$ 24,9k", c: "text-brand-600" },
              { k: "Check-ins hoje", v: "73", c: "text-brand-600" },
              { k: "Inadimplentes", v: "11", c: "text-brand-600" },
            ].map((s) => (
              <div key={s.k} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="text-sm text-zinc-500">{s.k}</div>
                <div className={`mt-1 text-2xl font-bold ${s.c}`}>{s.v}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-zinc-500">
            Prévia do painel gerencial
          </p>
        </div>
      </section>

      <section id="recursos" className="py-12">
        <h2 className="text-center text-2xl font-bold">Tudo que sua academia precisa</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card p-6 transition hover:border-brand-500/40">
              <div className="mb-4 h-1 w-8 rounded-full bg-brand-500" />
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-12 border-t border-zinc-200 py-8 text-center text-sm text-zinc-500">
        OmniFit Academia — sistema de gestão. Feito para academias que querem
        crescer.
      </footer>
    </main>
  );
}
