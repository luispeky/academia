"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function selfCheckIn() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") return;

  // Evita check-in duplicado nas últimas 6 horas.
  const since = new Date();
  since.setHours(since.getHours() - 6);
  const recent = await prisma.checkIn.findFirst({
    where: { userId: session.userId, createdAt: { gte: since } },
  });
  if (recent) return;

  await prisma.checkIn.create({ data: { userId: session.userId } });
  revalidatePath("/aluno");
}
