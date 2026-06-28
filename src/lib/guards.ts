import { redirect } from "next/navigation";
import { getSession, SessionPayload } from "./auth";

/** Exige sessão de ADMIN; redireciona para /login caso contrário. */
export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/aluno");
  return session;
}

/** Exige sessão de aluno (STUDENT); admins vão para o painel. */
export async function requireStudent(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "ADMIN") redirect("/painel");
  return session;
}
