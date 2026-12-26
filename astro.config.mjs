// @ts-check
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const root = process.cwd();
const buildDate = new Date();
const sourceExtensions = ['.astro', '.ts', '.tsx', '.js', '.mjs', '.css'];
const pageEntries = {
  '/': 'src/pages/index.astro',
  '/company/': 'src/pages/company.astro',
  '/en/': 'src/pages/en/index.astro',
  '/en/company/': 'src/pages/en/company.astro',
  '/privacy/': 'src/pages/privacy.astro',
};

function resolveLocalImport(fromFile, specifier) {
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [base];
  for (const ext of sourceExtensions) candidates.push(base + ext, resolve(base, `index${ext}`));
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

function collectPageSources(entryFile, seen = new Set()) {
  const absolute = resolve(root, entryFile);
  if (seen.has(absolute) || !existsSync(absolute)) return seen;
  seen.add(absolute);
  const source = readFileSync(absolute, 'utf8');
  for (const match of source.matchAll(/(?:from\s+|import\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const dependency = resolveLocalImport(absolute, match[1]);
    if (dependency) collectPageSources(relative(root, dependency), seen);
  }
  return seen;
}

function gitLastModified(file) {
  const path = relative(root, file).split(sep).join('/');
  try {
    const output = execFileSync('git', ['log', '-1', '--format=%cI', '--', path], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const date = output ? new Date(output) : null;
    if (date && !Number.isNaN(date.getTime())) return date;
  } catch {
    // Shallow clones or a missing git binary fall back to the file timestamp.
  }
  return statSync(file).mtime;
}

function pageLastModified(pathname, entryFile) {
  let latest = null;
  for (const file of collectPageSources(entryFile)) {
    const date = gitLastModified(file);
    if (!latest || date > latest) latest = date;
  }
  return latest ?? buildDate;
}

function entryForPath(pathname) {
  if (pageEntries[pathname]) return pageEntries[pathname];
  const clean = pathname.replace(/^\/+|\/+$/g, '');
  const generic = clean
    ? [`src/pages/${clean}.astro`, `src/pages/${clean}/index.astro`]
    : ['src/pages/index.astro'];
  return generic.find((candidate) => existsSync(resolve(root, candidate)));
}

// https://astro.build/config
export default defineConfig({
  site: 'https://insightflo.si',
  integrations: [
    sitemap({
      serialize(item) {
        const entry = entryForPath(new URL(item.url).pathname);
        if (!entry) return item;
        const lastmod = pageLastModified(new URL(item.url).pathname, entry);
        return { ...item, lastmod: lastmod.toISOString() };
      },
    }),
  ],
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    routing: {
      prefixDefaultLocale: false
    }
  },
  vite: {
    plugins: [tailwindcss()]
  }
});
