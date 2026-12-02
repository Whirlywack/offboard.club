import type { MetadataRoute } from "next";
import { connection } from "next/server";

// /robots.txt: crawlers keep out of Profiles, the sign-up steps, the Organiser's pages and the API, and are given the
// sitemap. Each rule is a prefix, so /profile covers /profiles/<id> and /profile/leave too. Read at each request, as the
// site's address is a setting a build may not have.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return {
    rules: { userAgent: "*", disallow: ["/profile", "/welcome", "/organiser", "/api/"] },
    sitemap: new URL("/sitemap.xml", process.env.BETTER_AUTH_URL).href,
  };
}
