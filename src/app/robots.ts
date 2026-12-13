import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard/", "/tickets/", "/profile/", "/api/"] }], sitemap: "https://prooft.vercel.app/sitemap.xml" };
}
