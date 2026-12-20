import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CATEGORIES, TOOLS } from '../src/data/catalog.ts';
import { INITIAL_BLOG_POSTS } from '../src/data/blogSeed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '..', 'public');

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const rawBase = (process.env.APP_URL || process.env.SITE_URL || 'https://nirmaan-tools.bhardwajrohit362.workers.dev').trim();
const baseUrl = rawBase.startsWith('http') ? rawBase.replace(/\/+$/, '') : 'https://nirmaan-tools.bhardwajrohit362.workers.dev';
const today = new Date().toISOString().slice(0, 10);

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const staticPaths = [
  { path: '/', priority: '1.0', freq: 'daily' },
  { path: '/tools', priority: '0.9', freq: 'weekly' },
  { path: '/categories', priority: '0.9', freq: 'weekly' },
  { path: '/blog', priority: '0.8', freq: 'weekly' },
  { path: '/about', priority: '0.5', freq: 'monthly' },
  { path: '/contact', priority: '0.5', freq: 'monthly' },
  { path: '/privacy-policy', priority: '0.4', freq: 'yearly' },
  { path: '/cookie-policy', priority: '0.4', freq: 'yearly' },
  { path: '/terms', priority: '0.4', freq: 'yearly' },
  { path: '/disclaimer', priority: '0.4', freq: 'yearly' },
];

const urls = [
  ...staticPaths.map((u) => ({ loc: `${baseUrl}${u.path}`, priority: u.priority, freq: u.freq })),
  ...CATEGORIES.map((c) => ({ loc: `${baseUrl}/category/${c.slug}`, priority: '0.85', freq: 'weekly' })),
  ...TOOLS.map((t) => ({ loc: `${baseUrl}/tool/${t.slug}`, priority: '0.8', freq: 'weekly' })),
  ...INITIAL_BLOG_POSTS.filter((p) => p.published).map((p) => ({
    loc: `${baseUrl}/blog/${p.slug}`,
    priority: '0.7',
    freq: 'monthly',
  })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
  .map(
    (u) =>
      `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}\n</urlset>\n`;

const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`;

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8');

console.log(`Generated static sitemap.xml (${urls.length} URLs) and robots.txt for ${baseUrl}`);
