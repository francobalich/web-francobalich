import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  // En el servidor (poca RAM) el deploy compila con SKIP_TYPECHECK=true; en local se chequea normal.
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPECHECK === "true" },
  async redirects() {
    return [
      // La sección "Blog" pasó a llamarse "Artículos": se conservan links viejos y SEO.
      { source: "/blog", destination: "/articles", permanent: true },
      { source: "/blog/:slug*", destination: "/articles/:slug*", permanent: true },
    ];
  },
};

export default withPayload(nextConfig);
