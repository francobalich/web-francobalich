import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  // En el servidor (poca RAM) el deploy compila con SKIP_TYPECHECK=true; en local se chequea normal.
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPECHECK === "true" },
  images: {
    // Miniaturas de los videos de las charlas: pasan por el optimizador (el visitante no se conecta a YouTube).
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" }],
  },
  experimental: {
    // Transiciones suaves entre páginas (React <ViewTransition>); sin soporte, navega como siempre.
    viewTransition: true,
    // Página 404 propia para todo el sitio (hay dos layouts raíz: sitio y admin).
    globalNotFound: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // La sección "Blog" pasó a llamarse "Artículos": se conservan links viejos y SEO.
      { source: "/blog", destination: "/articles", permanent: true },
      { source: "/blog/:slug*", destination: "/articles/:slug*", permanent: true },
    ];
  },
};

export default withPayload(nextConfig);
