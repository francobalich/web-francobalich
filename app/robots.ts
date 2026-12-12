import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/panel", "/agent/"],
    },
    sitemap: "https://francobalich.com/sitemap.xml",
  };
}
