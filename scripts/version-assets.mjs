import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const index = new URL('../index.html', import.meta.url);
const html = readFileSync(index, 'utf8');
// Only rewrite local JS and CSS URLs. The site remains usable over file://.
const updated = html.replace(
  /\b(src|href)="([\w./-]+\.(?:js|css))(?:\?v=[\w.-]+)?"/g,
  (_, attr, path) => {
    const contents = readFileSync(new URL(path, index));
    const version = createHash('sha256').update(contents).digest('hex').slice(0, 12);
    return `${attr}="${path}?v=${version}"`;
  }
);
if (updated !== html) {
  if (process.argv.includes('--check')) {
    console.error('Stale asset URLs in index.html. Run node scripts/version-assets.mjs.');
    process.exitCode = 1;
  } else {
    writeFileSync(index, updated);
  }
}
