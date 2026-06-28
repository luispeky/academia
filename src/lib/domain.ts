import { daysUntil } from "./format";

export type MembershipLike = {
  status: string;
  endDate: Date | string;
} | null;

export type MembershipState =
  | "ATIVA"
  | "A_VENCER"
  | "VENCIDA"
  | "CANCELADA"
  | "SEM_PLANO";

/** Estado efetivo da matrícula considerando a data atual. */
export function membershipState(m: MembershipLike): MembershipState {
  if (!m) return "SEM_PLANO";
  if (m.status === "CANCELED") return "CANCELADA";
  const days = daysUntil(m.endDate);
  if (days < 0) return "VENCIDA";
  if (days <= 7) return "A_VENCER";
  return "ATIVA";
}

export const STATE_LABEL: Record<MembershipState, string> = {
  ATIVA: "Ativa",
  A_VENCER: "A vencer",
  VENCIDA: "Vencida",
  CANCELADA: "Cancelada",
  SEM_PLANO: "Sem plano",
};

// Paleta monocromática vinho: a intensidade comunica a urgência
// (tom suave = ativa, mais saturado = a vencer, preenchido = vencida).
export const STATE_BADGE: Record<MembershipState, string> = {
  ATIVA: "bg-brand-100 text-brand-800 border-brand-200",
  A_VENCER: "bg-brand-200 text-brand-900 border-brand-300",
  VENCIDA: "bg-brand-700 text-white border-brand-700",
  CANCELADA: "bg-zinc-100 text-zinc-600 border-zinc-300",
  SEM_PLANO: "bg-zinc-100 text-zinc-500 border-zinc-200",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  PIX: "Pix",
  CARD: "Cartão",
  CASH: "Dinheiro",
  BOLETO: "Boleto",
};
