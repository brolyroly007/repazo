import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, Literata } from "next/font/google";
import "./globals.css";

// `subsets` solo decide qué se PRECARGA: el español entero (á é í ó ú ñ ü ¿ ¡ « ») está en
// «latin». Los @font-face de latin-ext siguen declarados y solo se bajan si aparece un carácter
// de ese rango (así no se precargan ~62 KB que ninguna página usa).

// Títulos (600), cifras (700, `.cifra`, angostas con el eje wdth) y logo (800).
const display = Bricolage_Grotesque({
  variable: "--fuente-display",
  subsets: ["latin"],
  axes: ["opsz", "wdth"], // variable 200–800; con axes NO se pasa weight
  display: "swap",
});

// Interfaz: cuerpo 400, meta y pestañas 500, botones y nombres 600, rótulos 700.
const texto = Figtree({
  variable: "--fuente-texto",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Lo que se lee para estudiar (`.lectura`, `.lectura-grande`) y los títulos de la landing. Nunca cursiva.
const lectura = Literata({
  variable: "--fuente-lectura",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal"],
  display: "swap",
  // Se precarga: los títulos de la landing («/») van con esta serifa.
});

export const metadata: Metadata = {
  title: "Repazo · De tu clase a tu examen",
  description:
    "Sube la grabación o el PDF de tu clase. Un equipo de agentes arma tus apuntes, te toma un simulacro, encuentra lo que no entendiste y agenda tu repaso hasta que lo domines. Para colegio, instituto y universidad.",
  applicationName: "Repazo",
};

export const viewport: Viewport = {
  themeColor: "#fbf7ef",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${display.variable} ${texto.variable} ${lectura.variable} h-full antialiased`}
    >
      {/* suppressHydrationWarning: algunas extensiones del navegador agregan atributos al <body>. */}
      <body suppressHydrationWarning className="min-h-full flex flex-col text-[16px] leading-relaxed">{children}</body>
    </html>
  );
}
