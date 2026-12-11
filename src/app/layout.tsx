import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--fuente-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const texto = Figtree({
  variable: "--fuente-texto",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Repazo · De tu clase a tu examen",
  description:
    "Sube la grabación o el PDF de tu clase. Un equipo de agentes arma tus apuntes, te toma un simulacro, encuentra lo que no entendiste y agenda tu repaso hasta que lo domines.",
  applicationName: "Repazo",
};

export const viewport: Viewport = {
  themeColor: "#fbf7ef",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${texto.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col text-[16px] leading-relaxed">{children}</body>
    </html>
  );
}
