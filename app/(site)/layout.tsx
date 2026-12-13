import type { Metadata } from "next";
import { Geist } from "next/font/google";
import CookieConsent from "./components/CookieConsent";
import Spotlight from "./components/ui/Spotlight";
import ConsoleGreeting from "./components/easter-eggs/ConsoleGreeting";
import "../globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Franco Balich - Software Engineer",
  description:
    "Software Engineer, director del Laboratorio Creativo 3D y doctorando en Informática.",
  metadataBase: new URL("https://francobalich.com"),
  alternates: {
    types: { "application/rss+xml": [{ url: "/feed.xml", title: "Franco Balich - Artículos" }] },
  },
  openGraph: {
    title: "Franco Balich - Software Engineer",
    description:
      "Software Engineer, director del Laboratorio Creativo 3D y doctorando en Informática.",
    url: "https://francobalich.com",
    siteName: "Franco Balich",
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Franco Balich - Software Engineer",
    description:
      "Software Engineer, director del Laboratorio Creativo 3D y doctorando en Informática.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={geist.variable}>
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-sm"
        >
          Saltar al contenido
        </a>
        {/* Mesh gradient background — fixed, detrás de todo */}
        <div className="fixed inset-0 -z-10 pointer-events-none" aria-hidden>
          <div className="absolute inset-0 bg-zinc-950" />
          <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/[0.12] rounded-full blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-cyan-600/[0.08] rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 left-1/3 w-[500px] h-[500px] bg-blue-600/[0.08] rounded-full blur-3xl" />
        </div>
        {children}
        <Spotlight />
        <ConsoleGreeting />
        {process.env.NEXT_PUBLIC_GA_ID && (
          <CookieConsent gaId={process.env.NEXT_PUBLIC_GA_ID} />
        )}
      </body>
    </html>
  );
}
