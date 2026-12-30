import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";

const display = Baloo_2({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display" });
const body = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800", "900"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "MegaBrawl: Guardiões da Cidade",
  description: "Auto-battler tático com coleta de criaturas. Monte seu esquadrão, evolua seus guardiões e domine a Arena!",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${display.variable} ${body.variable} font-body bg-[#0d0620] text-white antialiased`}>
        {children}
      </body>
    </html>
  );
}
