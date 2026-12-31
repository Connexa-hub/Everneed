// Fetch the OFFICIAL store badge artwork into web/assets/badges/ at package time.
// Owner rule + Claude A S2: official Google Play / App Store logo badges only,
// never redrawn, never hotlinked. The files are not committed (badge licences
// restrict redistribution and the connector push is UTF-8 text only); the
// Cloudflare Pages package step runs this so the deployed site serves local copies.
// Fails closed: any download or format check failure stops the package.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
const BADGES = [
  { file: 'web/assets/badges/app-store.svg',
    url: 'https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg',
    check: b => b.toString('utf8', 0, 512).includes('<svg') },
  { file: 'web/assets/badges/google-play.png',
    url: 'https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png',
    check: b => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
];
if (process.argv.includes('--check')) {
  // CI/package gate (Claude B B1): fail if the referenced official badge
  // files are absent or malformed, so broken badges can never ship green.
  let bad = 0;
  for (const badge of BADGES) {
    if (!existsSync(badge.file)) { console.error('FAIL badge missing', badge.file, '- run node tools/fetch-store-badges.mjs at package time'); bad++; continue; }
    const buf = readFileSync(badge.file);
    if (!badge.check(buf)) { console.error('FAIL badge format check', badge.file); bad++; }
    else console.log('ok official badge present', badge.file, buf.length, 'bytes');
  }
  process.exit(bad ? 1 : 0);
}
mkdirSync('web/assets/badges', { recursive: true });
for (const badge of BADGES) {
  const res = await fetch(badge.url, { redirect: 'follow' });
  if (!res.ok) { console.error('FAIL badge download', badge.url, res.status); process.exit(1); }
  const buf = Buffer.from(await res.arrayBuffer());
  if (!badge.check(buf)) { console.error('FAIL badge format check', badge.file); process.exit(1); }
  writeFileSync(badge.file, buf);
  console.log('ok official badge', badge.file, buf.length, 'bytes from', new URL(badge.url).host);
}
