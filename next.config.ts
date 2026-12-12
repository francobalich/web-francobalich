import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // La sección "Blog" pasó a llamarse "Artículos": se conservan links viejos y SEO.
      { source: "/blog", destination: "/articles", permanent: true },
      { source: "/blog/:slug*", destination: "/articles/:slug*", permanent: true },
    ];
  },
};

export default withPayload(nextConfig);
