import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(session.role === "ADMIN" ? "/painel" : "/aluno");

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 flex items-center justify-center gap-2 text-xl font-extrabold"
        >
          OmniFit<span className="text-brand-500">.</span>
        </Link>

        <div className="card p-7">
          <h1 className="text-2xl font-bold">Entrar</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Acesse o painel da academia ou sua área de aluno.
          </p>

          <LoginForm />

          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
            <p className="font-medium text-zinc-700">Acessos de demonstração</p>
            <p className="mt-1.5">
              <span className="text-brand-600">Admin:</span> admin@omnifit.com /
              admin123
            </p>
            <p>
              <span className="text-brand-600">Aluno:</span> lucas@aluno.com /
              aluno123
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
