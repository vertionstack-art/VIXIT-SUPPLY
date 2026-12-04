import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Geist_Mono, UnifrakturCook } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const unifraktur = UnifrakturCook({
  variable: "--font-unifraktur",
  subsets: ["latin"],
  weight: "700",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "VIXIT SUPPLY · Vista o que você crê",
    template: "%s · VIXIT SUPPLY",
  },
  description:
    "Streetwear cristão oversized. Camisetas 100% algodão, 220 g, estampadas e produzidas no Brasil quando você compra.",
  openGraph: {
    title: "VIXIT SUPPLY",
    description: "Streetwear cristão oversized. Drop 01: Estrela da Manhã.",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#e6e5e0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${archivo.variable} ${geist.variable} ${geistMono.variable} ${unifraktur.variable}`}
    >
      <body className="min-h-svh">
        <a
          href="#conteudo"
          className="label sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:bg-ink focus:px-3 focus:py-2 focus:text-bone"
        >
          Pular para o conteúdo
        </a>
        <Header />
        <main id="conteudo">{children}</main>
        <Footer />
        <CartDrawer />
      </body>
    </html>
  );
}
