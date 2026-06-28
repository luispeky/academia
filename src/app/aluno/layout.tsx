import Link from "next/link";
import { requireStudent } from "@/lib/guards";
import { LogoutButton } from "@/components/LogoutButton";

export default async function AlunoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStudent();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <header className="flex items-center justify-between border-b border-zinc-200 pb-4">
        <Link href="/aluno" className="flex items-center gap-2 text-lg font-extrabold">
          OmniFit<span className="text-brand-500">.</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-zinc-600 sm:block">
            {session.name}
          </span>
          <LogoutButton className="btn-ghost text-sm" />
        </div>
      </header>
      <main className="py-6">{children}</main>
    </div>
  );
}
