"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/painel", label: "Dashboard" },
  { href: "/painel/relatorios", label: "Relatórios" },
  { href: "/painel/alunos", label: "Alunos" },
  { href: "/painel/planos", label: "Planos" },
  { href: "/painel/pagamentos", label: "Financeiro" },
  { href: "/painel/presenca", label: "Presença" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:gap-1.5">
      {links.map((l) => {
        const active =
          l.href === "/painel"
            ? pathname === "/painel"
            : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-brand-500/15 text-brand-700"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
