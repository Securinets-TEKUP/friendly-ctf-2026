import { sleep } from "bun";
import { Challenge, type ChallengeContext } from "../src/types";

// Helper function to compute SHA-256 using Web Crypto API
// DO NOT use `node:crypto` - the rCTF sandbox blocks it.
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const challenge = new Challenge({
  // Required: Max execution time in milliseconds
  timeoutMilliseconds: 30_000,

  // Required: Define the inputs the player will provide
  inputs: {
    url: { pattern: "^http(s?)://.*" },
  },

  handler: async (ctx: ChallengeContext): Promise<void> => {
    // 1. Get the URL from the player input
    const url = ctx.input.url!;

    // 2. Extract the dynamic domain
    const target = new URL(url);
    if (target.protocol !== "https:") {
      throw new Error("URL must use https"); // Cookie is secure
    }
    const challengeDomain = target.hostname;

    // 3. Retrieve the dynamic flag from the job context
    const flagEntry = ctx.job.flags.find((f) => f.provider === "flags/dynamic");
    const flag = flagEntry ? flagEntry.flag : "FLAG_NOT_FOUND";

    // 4. Compute the opaque token
    const sessionToken = await sha256Hex(flag);

    // Use ctx.output to log, so it shows up in the rCTF UI logs
    ctx.output.info("challenge", `Extracted domain: ${challengeDomain}`);
    ctx.output.info("challenge", `Retrieved flag and computed token`);

    // 5. Open page and set cookie
    const page = await ctx.browserContext.newPage();
    try {
      await ctx.browserContext.setCookie({
        name: "session",
        value: sessionToken,
        domain: challengeDomain,
        path: "/",
        httpOnly: false,
        secure: true,
      });

      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 10_000 });
      ctx.output.info("challenge", `Visited participant URL: ${url}`);

      // 6. Wait for XSS payload to execute
      await sleep(5000);
    } finally {
      await page.close();
    }
  },

  // Required: Configure bot logging limits
  hooksConfig: {
    showConsoleLogs: true,
    showBrowserErrors: true,
    showNavigation: true,
    limitTabsNumber: -1,
  },
});
