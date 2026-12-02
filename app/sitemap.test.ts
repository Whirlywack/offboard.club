// /sitemap.xml and /robots.txt as Next.js reads them from app/sitemap.ts and app/robots.ts. Faked: the clock and the
// database (lib/fake-db.ts), filled in as ingestion and the schedule leave it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addPerson, matchdays, resetDb, seasons } from "@/lib/fake-db";
import robots from "./robots";
import sitemap from "./sitemap";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/db", () => import("@/lib/fake-db"));

// Season 1 runs from 6 December 2026 to 10 January 2027; Season 2 starts on 24 January.
const published = (date: string) => matchdays.set(date, { date, lichessTournamentId: `T${date}`, ingestedAt: new Date() });

beforeEach(() => {
  resetDb();
  vi.useFakeTimers({ now: new Date("2027-02-03T12:00:00Z"), toFake: ["Date"] });
  vi.stubEnv("BETTER_AUTH_URL", "https://offboard.test");
  seasons.set(1, { number: 1, start: "2026-12-06" });
  addPerson("ana", { name: "Ana Petraitė" });
  addPerson("half", { name: "Not Yet", lichessId: null });
  published("2026-12-06");
  published("2026-12-13");
  published("2027-01-24");
  // Played on Lichess, its results not in yet.
  matchdays.set("2027-01-31", { date: "2027-01-31", lichessTournamentId: "T2027-01-31", ingestedAt: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const addresses = async () => (await sitemap()).map((entry) => entry.url);

describe("the sitemap", () => {
  it("lists the public pages, each Season with a published Recap and each published Recap, by address alone", async () => {
    expect(await sitemap()).toEqual(
      [
        "/",
        "/seasons",
        "/seasons/1",
        "/seasons/2",
        "/recaps",
        "/recaps/2027-01-24",
        "/recaps/2026-12-13",
        "/recaps/2026-12-06",
        "/all-time",
        "/privacy",
        "/left",
      ].map((path) => ({ url: `https://offboard.test${path}` })),
    );
  });

  it("has a Recap from the moment it is published, and its Season with it", async () => {
    vi.setSystemTime(new Date("2027-03-17T12:00:00Z"));
    const before = await addresses();
    published("2027-03-14"); // Season 3's first Matchday
    const added = (await addresses()).filter((url) => !before.includes(url));
    expect(added).toEqual(["https://offboard.test/seasons/3", "https://offboard.test/recaps/2027-03-14"]);
  });
});

describe("robots.txt", () => {
  // Paths as robots.txt matches them: by prefix.
  const kept = async (path: string) => [(await robots()).rules].flat().some((rule) => [rule.disallow ?? []].flat().some((p) => path.startsWith(p)));

  it("keeps crawlers out of Profiles, the sign-up steps, the Organiser's pages and the API", async () => {
    const forMembers = ["/profile", "/profile/leave", "/profiles/ana"];
    const signingUp = ["/welcome", "/welcome/lichess", "/welcome/profile", "/welcome/leave"];
    const organiser = ["/organiser", "/organiser/remove"];
    const api = ["/api/auth/sign-in/social", "/api/health", "/api/jobs/backup", "/api/lichess/callback"];
    for (const path of [...forMembers, ...signingUp, ...organiser, ...api]) expect([path, await kept(path)]).toEqual([path, true]);
  });

  it("lets them into every page in the sitemap, and names it by its full address", async () => {
    for (const url of await addresses()) expect([url, await kept(new URL(url).pathname)]).toEqual([url, false]);
    expect((await robots()).sitemap).toBe("https://offboard.test/sitemap.xml");
  });
});
