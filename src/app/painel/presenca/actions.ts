"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export async function checkInStudent(fd: FormData) {
  const userId = String(fd.get("userId") ?? "");
  const redirectTo = String(fd.get("redirectTo") ?? "");
  if (!userId) return;

  await prisma.checkIn.create({ data: { userId } });

  revalidatePath("/painel/presenca");
  revalidatePath("/painel");
  revalidatePath(`/painel/alunos/${userId}`);

  if (redirectTo) redirect(redirectTo);
}
