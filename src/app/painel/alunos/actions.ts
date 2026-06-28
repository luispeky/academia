"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { addDays } from "@/lib/format";

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

// ---------- Alunos ----------

export async function createStudent(fd: FormData) {
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const phone = str(fd, "phone");
  const password = str(fd, "password") || "aluno123";

  if (!name || !email) return;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    redirect("/painel/alunos?erro=email");
  }

  await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      password: await bcrypt.hash(password, 10),
      role: "STUDENT",
    },
  });

  revalidatePath("/painel/alunos");
  redirect("/painel/alunos?ok=criado");
}

export async function toggleStudentActive(fd: FormData) {
  const id = str(fd, "id");
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return;
  await prisma.user.update({
    where: { id },
    data: { active: !user.active },
  });
  revalidatePath(`/painel/alunos/${id}`);
  revalidatePath("/painel/alunos");
}

export async function deleteStudent(fd: FormData) {
  const id = str(fd, "id");
  await prisma.user.delete({ where: { id } });
  revalidatePath("/painel/alunos");
  redirect("/painel/alunos?ok=removido");
}

// ---------- Matrículas ----------

export async function enrollMembership(fd: FormData) {
  const userId = str(fd, "userId");
  const planId = str(fd, "planId");
  const markPaid = fd.get("paid") === "on";
  const method = str(fd, "method") || "PIX";

  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan || !userId) return;

  // Expira matrículas ativas anteriores e estende a partir do maior prazo restante.
  const actives = await prisma.membership.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { endDate: "desc" },
  });
  const now = new Date();
  const base =
    actives.length > 0 && actives[0].endDate > now ? actives[0].endDate : now;

  if (actives.length > 0) {
    await prisma.membership.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });
  }

  const membership = await prisma.membership.create({
    data: {
      userId,
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      startDate: now,
      endDate: addDays(base, plan.durationDays),
      status: "ACTIVE",
    },
  });

  await prisma.payment.create({
    data: {
      userId,
      membershipId: membership.id,
      amount: plan.price,
      method,
      status: markPaid ? "PAID" : "PENDING",
      dueDate: now,
      paidAt: markPaid ? now : null,
      reference: `Plano ${plan.name}`,
    },
  });

  revalidatePath(`/painel/alunos/${userId}`);
  revalidatePath("/painel");
}

export async function cancelMembership(fd: FormData) {
  const id = str(fd, "id");
  const userId = str(fd, "userId");
  await prisma.membership.update({
    where: { id },
    data: { status: "CANCELED" },
  });
  revalidatePath(`/painel/alunos/${userId}`);
  revalidatePath("/painel");
}

// ---------- Pagamentos ----------

export async function registerPayment(fd: FormData) {
  const userId = str(fd, "userId");
  const amount = parseFloat(str(fd, "amount").replace(",", "."));
  const method = str(fd, "method") || "PIX";
  const reference = str(fd, "reference");
  const paid = fd.get("paid") === "on";

  if (!userId || !amount || isNaN(amount)) return;

  const now = new Date();
  await prisma.payment.create({
    data: {
      userId,
      amount,
      method,
      status: paid ? "PAID" : "PENDING",
      dueDate: now,
      paidAt: paid ? now : null,
      reference: reference || "Mensalidade",
    },
  });

  revalidatePath(`/painel/alunos/${userId}`);
  revalidatePath("/painel");
  revalidatePath("/painel/pagamentos");
}

export async function markPaymentPaid(fd: FormData) {
  const id = str(fd, "id");
  const userId = str(fd, "userId");
  await prisma.payment.update({
    where: { id },
    data: { status: "PAID", paidAt: new Date() },
  });
  revalidatePath(`/painel/alunos/${userId}`);
  revalidatePath("/painel");
  revalidatePath("/painel/pagamentos");
}

export async function deletePayment(fd: FormData) {
  const id = str(fd, "id");
  const userId = str(fd, "userId");
  await prisma.payment.delete({ where: { id } });
  revalidatePath(`/painel/alunos/${userId}`);
  revalidatePath("/painel/pagamentos");
}

// ---------- Fichas de treino ----------

export async function createWorkout(fd: FormData) {
  const userId = str(fd, "userId");
  const title = str(fd, "title");
  if (!userId || !title) return;

  await prisma.workoutPlan.create({
    data: {
      userId,
      title,
      goal: str(fd, "goal") || null,
      instructor: str(fd, "instructor") || null,
      notes: str(fd, "notes") || null,
    },
  });
  revalidatePath(`/painel/alunos/${userId}`);
}

export async function addExercise(fd: FormData) {
  const workoutPlanId = str(fd, "workoutPlanId");
  const userId = str(fd, "userId");
  const name = str(fd, "name");
  const dayLabel = str(fd, "dayLabel") || "Treino A";
  if (!workoutPlanId || !name) return;

  const count = await prisma.exercise.count({ where: { workoutPlanId } });
  await prisma.exercise.create({
    data: {
      workoutPlanId,
      dayLabel,
      name,
      sets: parseInt(str(fd, "sets")) || 3,
      reps: str(fd, "reps") || "12",
      rest: str(fd, "rest") || null,
      order: count + 1,
    },
  });
  revalidatePath(`/painel/alunos/${userId}`);
}

export async function deleteExercise(fd: FormData) {
  const id = str(fd, "id");
  const userId = str(fd, "userId");
  await prisma.exercise.delete({ where: { id } });
  revalidatePath(`/painel/alunos/${userId}`);
}

export async function deleteWorkout(fd: FormData) {
  const id = str(fd, "id");
  const userId = str(fd, "userId");
  await prisma.workoutPlan.delete({ where: { id } });
  revalidatePath(`/painel/alunos/${userId}`);
}
