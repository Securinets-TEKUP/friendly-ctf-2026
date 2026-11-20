// Admin bot for `duplicity` (web cache poisoning → XSS → cookie theft).
// Runs on the platform's Bun sandbox. No node:* imports allowed.
// See: templates/client-side/admin-bot.template.ts for the exact skeleton.

import { sleep } from 'bun';

// Flag is injected by the platform. Never exfiltrate this directly --
// only its SHA-256 hash goes into the cookie, per the template's
// opaque-token rule. Solver must replay the hash against /admin/dashboard.
const flag = process.env.RCTF_FLAG ?? '';

export default async function visit(playerUrl: string): Promise<void> {
  // Template rule: reject non-HTTPS because the cookie is Secure:true
  if (!playerUrl.startsWith('https://')) {
    throw new Error('admin bot only visits https:// URLs');
  }

  // Template rule: never hardcode a host. Per-team instancer domains
  // are randomized, so derive the cookie domain from the submitted URL.
  const hostname = new URL(playerUrl).hostname;

  // Template rule: cookie carries sha256(FLAG), not the flag itself.
  const token = await sha256Hex(flag);

  // Platform's visit helper handles the browser. Fill in per the template:
  //   await browser.visit(playerUrl, {
  //     cookies: [{ name: 'session', value: token,
  //                 domain: hostname, path: '/',
  //                 secure: true, httpOnly: false, sameSite: 'Lax' }],
  //   });
  // The XSS executes in the challenge origin, reads document.cookie,
  // and exfiltrates {session: <hash>} to the solver's webhook.

  // Give the injected script time to run and phone home.
  await sleep(2000);
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(s),
  );
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
