"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

export async function createPlan(fd: FormData) {
  const name = str(fd, "name");
  const price = parseFloat(str(fd, "price").replace(",", "."));
  const durationDays = parseInt(str(fd, "durationDays"));
  if (!name || isNaN(price) || isNaN(durationDays)) return;

  await prisma.plan.create({
    data: {
      name,
      description: str(fd, "description") || null,
      price,
      durationDays,
    },
  });
  revalidatePath("/painel/planos");
}

export async function togglePlan(fd: FormData) {
  const id = str(fd, "id");
  const plan = await prisma.plan.findUnique({ where: { id } });
  if (!plan) return;
  await prisma.plan.update({ where: { id }, data: { active: !plan.active } });
  revalidatePath("/painel/planos");
}

export async function deletePlan(fd: FormData) {
  const id = str(fd, "id");
  const count = await prisma.membership.count({ where: { planId: id } });
  if (count > 0) {
    // Plano já usado: apenas desativa para preservar o histórico.
    await prisma.plan.update({ where: { id }, data: { active: false } });
  } else {
    await prisma.plan.delete({ where: { id } });
  }
  revalidatePath("/painel/planos");
}
