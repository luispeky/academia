import Link from "next/link";
import { requireAdmin } from "@/lib/guards";
import { Sidebar } from "@/components/Sidebar";
import { LogoutButton } from "@/components/LogoutButton";

export default async function PainelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
      <aside className="border-b border-zinc-200 p-4 md:w-64 md:border-b-0 md:border-r">
        <Link href="/painel" className="flex items-center gap-2 px-2 text-lg font-extrabold">
          OmniFit<span className="text-brand-500">.</span>
        </Link>
        <p className="mb-5 px-2 text-xs text-zinc-500">Painel da academia</p>
        <Sidebar />
        <div className="mt-6 hidden border-t border-zinc-200 pt-4 md:block">
          <p className="px-2 text-sm font-medium text-zinc-800">{session.name}</p>
          <p className="px-2 text-xs text-zinc-500">{session.email}</p>
          <div className="mt-3 px-2">
            <LogoutButton className="btn-ghost w-full text-sm" />
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
