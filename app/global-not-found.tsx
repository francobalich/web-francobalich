import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Navbar from "./(site)/components/Navbar";
import Footer from "./(site)/components/Footer";
import NotFoundContent from "./(site)/components/NotFoundContent";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Página no encontrada - Franco Balich",
  robots: { index: false },
};

/** 404 para cualquier URL que no exista (el sitio tiene dos layouts raíz: sitio y admin). */
export default function GlobalNotFound() {
  return (
    <html lang="es" className={geist.variable}>
      <body className="min-h-screen font-sans antialiased bg-zinc-950">
        <div className="fixed inset-0 -z-10 pointer-events-none" aria-hidden>
          <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/[0.12] rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-600/[0.08] rounded-full blur-3xl" />
        </div>
        <Navbar />
        <NotFoundContent />
        <Footer />
      </body>
    </html>
  );
}
