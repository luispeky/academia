import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OmniFit Academia — Gestão completa",
  description:
    "Sistema de gestão para academias: matrículas, planos, financeiro, controle de presença e fichas de treino.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
