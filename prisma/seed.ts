import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("🌱 Limpando dados antigos...");
  await prisma.exercise.deleteMany();
  await prisma.workoutPlan.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.user.deleteMany();

  const now = new Date();

  // ---- Admin ----
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@omnifit.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";
  await prisma.user.create({
    data: {
      name: "Gestor OmniFit",
      email: adminEmail.toLowerCase(),
      password: await bcrypt.hash(adminPassword, 10),
      role: "ADMIN",
      phone: "(91) 99999-0000",
    },
  });
  console.log(`👤 Admin criado: ${adminEmail} / ${adminPassword}`);

  // ---- Planos ----
  const plansData = [
    {
      name: "Mensal",
      description: "Acesso livre à musculação e área de cardio.",
      price: 99.9,
      durationDays: 30,
    },
    {
      name: "Trimestral",
      description: "3 meses com desconto + avaliação física inclusa.",
      price: 269.9,
      durationDays: 90,
    },
    {
      name: "Semestral",
      description: "6 meses com acesso a aulas coletivas.",
      price: 499.9,
      durationDays: 180,
    },
    {
      name: "Anual",
      description: "12 meses, melhor custo-benefício e acesso total.",
      price: 899.9,
      durationDays: 365,
    },
  ];
  const plans = [];
  for (const p of plansData) {
    plans.push(await prisma.plan.create({ data: p }));
  }
  console.log(`💳 ${plans.length} planos criados`);

  // ---- Alunos ----
  // [nome, telefone, plano(index), diasDesdeInicio, statusPagamento]
  const studentsData: Array<{
    name: string;
    phone: string;
    planIdx: number;
    startedDaysAgo: number;
    payment: "PAID" | "PENDING";
  }> = [
    { name: "Lucas Andrade", phone: "(91) 98111-0001", planIdx: 0, startedDaysAgo: 10, payment: "PAID" },
    { name: "Mariana Costa", phone: "(91) 98111-0002", planIdx: 1, startedDaysAgo: 40, payment: "PAID" },
    { name: "Rafael Oliveira", phone: "(91) 98111-0003", planIdx: 0, startedDaysAgo: 28, payment: "PENDING" },
    { name: "Beatriz Santos", phone: "(91) 98111-0004", planIdx: 3, startedDaysAgo: 120, payment: "PAID" },
    { name: "Gabriel Lima", phone: "(91) 98111-0005", planIdx: 0, startedDaysAgo: 35, payment: "PENDING" },
    { name: "Juliana Pereira", phone: "(91) 98111-0006", planIdx: 2, startedDaysAgo: 60, payment: "PAID" },
    { name: "Thiago Rocha", phone: "(91) 98111-0007", planIdx: 0, startedDaysAgo: 3, payment: "PAID" },
    { name: "Camila Nunes", phone: "(91) 98111-0008", planIdx: 1, startedDaysAgo: 85, payment: "PAID" },
  ];

  const studentPassword = await bcrypt.hash("aluno123", 10);

  for (let i = 0; i < studentsData.length; i++) {
    const s = studentsData[i];
    const plan = plans[s.planIdx];
    const email = `${s.name.split(" ")[0].toLowerCase()}@aluno.com`;
    const startDate = addDays(now, -s.startedDaysAgo);
    const endDate = addDays(startDate, plan.durationDays);

    const user = await prisma.user.create({
      data: {
        name: s.name,
        email,
        password: studentPassword,
        role: "STUDENT",
        phone: s.phone,
      },
    });

    const membership = await prisma.membership.create({
      data: {
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        price: plan.price,
        startDate,
        endDate,
        status: "ACTIVE",
      },
    });

    // Pagamento da matrícula vigente
    await prisma.payment.create({
      data: {
        userId: user.id,
        membershipId: membership.id,
        amount: plan.price,
        method: "PIX",
        status: s.payment,
        dueDate: s.payment === "PENDING" ? addDays(now, -3) : startDate,
        paidAt: s.payment === "PAID" ? startDate : null,
        reference: `Plano ${plan.name}`,
      },
    });

    // Check-ins recentes (frequência variada)
    const checkinCount = [12, 20, 4, 25, 2, 15, 5, 18][i];
    for (let c = 0; c < checkinCount; c++) {
      const daysAgo = Math.floor((c / checkinCount) * Math.min(s.startedDaysAgo, 30));
      const when = addDays(now, -daysAgo);
      when.setHours(6 + (c % 14), (c * 7) % 60, 0, 0);
      await prisma.checkIn.create({
        data: { userId: user.id, createdAt: when },
      });
    }

    // Ficha de treino para alguns alunos
    if (i % 2 === 0) {
      const workout = await prisma.workoutPlan.create({
        data: {
          userId: user.id,
          title: "Treino ABC - Hipertrofia",
          goal: "Hipertrofia",
          instructor: "Prof. Diego",
          notes: "Descanso de 60s entre séries. Progredir carga semanalmente.",
          exercises: {
            create: [
              { dayLabel: "Treino A - Peito e Tríceps", name: "Supino reto", sets: 4, reps: "10", rest: "90s", order: 1 },
              { dayLabel: "Treino A - Peito e Tríceps", name: "Supino inclinado halter", sets: 3, reps: "12", rest: "60s", order: 2 },
              { dayLabel: "Treino A - Peito e Tríceps", name: "Crucifixo", sets: 3, reps: "15", rest: "45s", order: 3 },
              { dayLabel: "Treino A - Peito e Tríceps", name: "Tríceps corda", sets: 4, reps: "12", rest: "45s", order: 4 },
              { dayLabel: "Treino B - Costas e Bíceps", name: "Puxada frente", sets: 4, reps: "10", rest: "90s", order: 1 },
              { dayLabel: "Treino B - Costas e Bíceps", name: "Remada curvada", sets: 4, reps: "10", rest: "90s", order: 2 },
              { dayLabel: "Treino B - Costas e Bíceps", name: "Rosca direta", sets: 3, reps: "12", rest: "60s", order: 3 },
              { dayLabel: "Treino C - Pernas e Ombros", name: "Agachamento livre", sets: 4, reps: "10", rest: "120s", order: 1 },
              { dayLabel: "Treino C - Pernas e Ombros", name: "Leg press", sets: 4, reps: "12", rest: "90s", order: 2 },
              { dayLabel: "Treino C - Pernas e Ombros", name: "Desenvolvimento", sets: 3, reps: "12", rest: "60s", order: 3 },
            ],
          },
        },
      });
      void workout;
    }
  }

  // Receita histórica: pagamentos pagos em meses anteriores
  const allStudents = await prisma.user.findMany({ where: { role: "STUDENT" } });
  for (let m = 1; m <= 3; m++) {
    for (const st of allStudents.slice(0, 5)) {
      const paidAt = addDays(now, -30 * m - 2);
      await prisma.payment.create({
        data: {
          userId: st.id,
          amount: 99.9,
          method: "PIX",
          status: "PAID",
          dueDate: paidAt,
          paidAt,
          reference: `Mensalidade histórica`,
        },
      });
    }
  }

  console.log(`🏋️  ${studentsData.length} alunos criados (senha: aluno123)`);
  console.log("✅ Seed concluído!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
