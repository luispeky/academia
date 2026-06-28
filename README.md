# OmniFit Academia 🏋️

Sistema completo de **gestão para academias** — do cadastro do aluno ao financeiro.
Construído com Next.js 14 (App Router) + TypeScript + Prisma/SQLite + Tailwind.

## O que resolve

Academias perdem dinheiro com **inadimplência**, **matrículas vencidas sem renovação**
e **falta de controle de presença**. O OmniFit centraliza tudo:

- **Gestão de alunos** — cadastro, contato, ativar/inativar, busca.
- **Planos** — Mensal, Trimestral, Semestral, Anual (CRUD completo).
- **Matrículas** — matricular/renovar com cálculo automático de vigência (renovação estende o prazo restante).
- **Financeiro** — lançamento de pagamentos, baixa (marcar pago), receita do mês e total a receber.
- **Controle de presença** — check-in pela recepção ou auto check-in do aluno.
- **Fichas de treino** — montagem de treino ABC por aluno, exibido na área dele.
- **Dashboard gerencial** — alunos ativos, receita do mês, check-ins do dia, vencimentos em 7 dias e pendências.
- **Área do aluno** — situação do plano, dias restantes, treino, pagamentos e histórico de presenças.

## Stack

- Next.js 14 (App Router) + Server Actions
- TypeScript
- Prisma ORM + SQLite
- Tailwind CSS (tema escuro, identidade fitness laranja)
- Auth própria: cookie httpOnly assinado com `jose` (JWT) + `bcryptjs`

## Como rodar

```bash
npm install
npm run setup    # prisma generate + db push + seed
npm run dev      # http://localhost:3022
```

## Acessos de demonstração

| Perfil | E-mail | Senha |
| ------ | ------ | ----- |
| Administrador | admin@omnifit.com | admin123 |
| Aluno | lucas@aluno.com | aluno123 |

> Todos os alunos do seed usam a senha `aluno123`.

## Estrutura

```
src/
  app/
    page.tsx              # landing
    login/               # autenticação
    painel/              # área do administrador (guard ADMIN)
      page.tsx           #   dashboard
      alunos/            #   gestão + detalhe (matrícula, financeiro, treino)
      planos/            #   CRUD de planos
      pagamentos/        #   financeiro
      presenca/          #   check-in
    aluno/               # área do aluno (guard STUDENT)
    api/auth/            # login / logout
  components/            # UI compartilhada
  lib/                   # db, auth, guards, formatação, regras de domínio
prisma/
  schema.prisma
  seed.ts
```

## Scripts

- `npm run dev` — desenvolvimento (porta 3022)
- `npm run build` — build de produção
- `npm run setup` — gera client, cria schema e popula dados
- `npm run db:studio` — Prisma Studio
