import type { MetadataRoute } from "next";
import { readLeaderboards, seasonsSoFar } from "@/lib/leaderboards";

// /sitemap.xml: every page a visitor who is not signed in can open, on the site's own address. The Seasons and Recaps
// are those the site lists itself, a Season once one of its Recaps is published. Reading the database makes it run at
// each request, not at the build, so a new Recap is in it without a deploy. No last-changed dates: a Recap or
// Leaderboard changes whenever a Member on it leaves.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const reading = await readLeaderboards(new Date());
  const paths = [
    "/",
    "/seasons",
    ...seasonsSoFar(reading).played.map((number) => `/seasons/${number}`),
    "/recaps",
    ...[...reading.ingested].map((date) => `/recaps/${date}`),
    "/all-time",
    "/privacy",
    "/left",
  ];
  return paths.map((path) => ({ url: new URL(path, process.env.BETTER_AUTH_URL).href }));
}
