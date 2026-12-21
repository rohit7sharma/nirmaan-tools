export type ChecklistStatus = 'PASS' | 'PARTIAL' | 'FAIL';

export interface LaunchChecklistItem {
  id: number;
  title: string;
  status: ChecklistStatus;
  evidence: string;
  fileRef: string;
  manualNote?: string;
}

export const LAUNCH_CHECKLIST_ITEMS: LaunchChecklistItem[] = [
  {
    id: 1,
    title: 'Sitemap.xml and robots.txt',
    status: 'PASS',
    evidence: '121 indexable URLs strictly using https://nirmaan-tools.nirmaan-tools.workers.dev; robots.txt allows public pages and blocks /admin and /api/.',
    fileRef: 'public/sitemap.xml, public/robots.txt',
  },
  {
    id: 2,
    title: 'Privacy Policy page',
    status: 'PARTIAL',
    evidence: 'Covers browser-side processing, anonymous counters, contact form handling, AdSense/Adsterra disclosure, and Last updated date (December 21, 2026); linked in footer.',
    fileRef: 'src/pages/StaticPages.tsx, src/components/Footer.tsx',
    manualNote: 'Owner confirmation required: operator legal entity name, business address, and contact-inquiry data retention period were not invented and should be confirmed/added if required.',
  },
  {
    id: 3,
    title: 'Terms & Conditions page',
    status: 'PARTIAL',
    evidence: 'Covers free use, authorized PDF unlocking, intellectual property, as-is availability, and Last updated date (December 21, 2026); linked in footer.',
    fileRef: 'src/pages/StaticPages.tsx, src/components/Footer.tsx',
    manualNote: 'Owner confirmation required: operator legal entity name and governing law/jurisdiction were not invented and should be confirmed/added if required.',
  },
  {
    id: 4,
    title: 'Cookie consent banner',
    status: 'PASS',
    evidence: 'CookieConsentBanner persists nirmaan-cookie-consent and actively gates all 4 Adsterra units via hasAdvertisingConsent() and COOKIE_CONSENT_UPDATED_EVENT. First-time and Essential Only visitors load 0 Adsterra scripts; switching from Accept All to Essential Only removes injected scripts/containers/iframes/overlays while preserving Social Bar close persistence.',
    fileRef: 'src/components/CookieConsentBanner.tsx, src/lib/consent.ts, src/lib/adsterra.ts, src/components/ads/*.tsx',
    manualNote: 'Third-party scripts already executed in memory before revocation require a page reload for full JS memory cleanup. If enabling personalized Google AdSense for EU/UK visitors, use a Google-certified CMP.',
  },
  {
    id: 5,
    title: 'Frontend secrets protection',
    status: 'PASS',
    evidence: '0 private keys, service accounts, or admin credentials found in src/ or dist/assets/. Only public Firebase web SDK config is present.',
    fileRef: 'firebase-applet-config.json, src/lib/firebase.ts',
  },
  {
    id: 6,
    title: 'Social preview image (OG & Twitter)',
    status: 'PASS',
    evidence: 'og:image and twitter:image point to valid compressed hero JPEG (1376x768, 32 KB) with summary_large_image card metadata.',
    fileRef: 'index.html, src/assets/images/hero_toolverse_workspace_1797797463825.jpg',
  },
  {
    id: 7,
    title: 'Force HTTPS',
    status: 'PARTIAL',
    evidence: 'All canonical URLs, sitemap URLs, robots.txt, and Workers hosting use HTTPS.',
    fileRef: 'index.html, scripts/generate-seo.ts',
    manualNote: 'Verify "Always Use HTTPS" and HSTS are enabled inside the Cloudflare dashboard SSL/TLS settings.',
  },
  {
    id: 8,
    title: 'Mobile responsiveness',
    status: 'PASS',
    evidence: 'Responsive grids and max-w-full image/canvas previews verified with 0px horizontal overflow across 360px, 390px, 768px, and 1365px viewports.',
    fileRef: 'src/tools/ImageToolsEngine.tsx, src/components/Header.tsx',
    manualNote: 'Perform one quick spot-check on a physical Android phone after deployment.',
  },
  {
    id: 9,
    title: 'Meta titles and descriptions',
    status: 'PASS',
    evidence: 'All 100 tools, 8 categories, and 3 blog posts have unique, non-empty SEO titles and descriptions (0 missing, 0 duplicates).',
    fileRef: 'src/data/catalog.ts, src/data/blogSeed.ts, src/lib/seo.ts',
  },
  {
    id: 10,
    title: 'Custom 404 page',
    status: 'PASS',
    evidence: 'Helpful noindex 404 view with direct navigation back to All Tools, Categories, Blog, and Home.',
    fileRef: 'src/App.tsx',
  },
  {
    id: 11,
    title: 'Image alt text',
    status: 'PASS',
    evidence: 'All informative hero, blog, QR code, and preview <img> tags provide descriptive alt text; decorative badges use aria-hidden="true".',
    fileRef: 'src/pages/HomePage.tsx, src/pages/BlogPage.tsx, src/tools/ImageToolsEngine.tsx',
  },
  {
    id: 12,
    title: 'Image compression',
    status: 'PASS',
    evidence: 'All 4 hero/blog JPEGs optimized in-place as progressive JPEGs: ~2.06 MB reduced to ~207 KB (~90% smaller) with unchanged dimensions and filenames.',
    fileRef: 'src/assets/images/*.jpg',
  },
  {
    id: 13,
    title: 'Page load speed',
    status: 'PARTIAL',
    evidence: 'Main entry JS: 1,195.13 kB raw (348.12 kB gzip; Vite reports 351.77 kB) + CSS: 63.30 kB raw (10.40 kB gzip). Lazy-loaded chunks include PdfToolsEngine (934.67 kB raw / 278.98 kB gzip), pdf.worker.min.mjs (1,271.92 kB raw / 379.24 kB gzip), CartesianChart (413.95 kB raw), xlsx (413.13 kB raw), and AdminPage (86.61 kB raw). Images compressed ~90%.',
    fileRef: 'src/App.tsx, vite.config.ts, public/_headers',
    manualNote: 'Vite >500 kB warning reflects Firebase SDK + React + catalog in the entry bundle and pdf-lib/pdfjs-dist/docx/mammoth in lazy PdfToolsEngine. No risky manual chunk splitting performed. Run PageSpeed Insights after deployment for real Core Web Vitals.',
  },
  {
    id: 14,
    title: 'Colour contrast & keyboard focus',
    status: 'PASS',
    evidence: 'Added global :focus-visible ring, Skip to main content link, and upgraded low-contrast footer Admin/copyright text for WCAG AA readability.',
    fileRef: 'src/index.css, src/App.tsx, src/components/Footer.tsx',
  },
  {
    id: 15,
    title: 'Favicon',
    status: 'PASS',
    evidence: 'Branded favicon.svg, favicon-32x32.png (32x32), and apple-touch-icon.png (180x180) created in public/ and linked in index.html.',
    fileRef: 'public/favicon.svg, public/favicon-32x32.png, public/apple-touch-icon.png, index.html',
  },
  {
    id: 16,
    title: 'Broken links',
    status: 'PASS',
    evidence: 'Internal navigation links verified against RouterView routes and all 121 sitemap URLs resolve cleanly.',
    fileRef: 'src/App.tsx, src/components/Header.tsx, src/components/Footer.tsx',
  },
  {
    id: 17,
    title: 'Form validation',
    status: 'PASS',
    evidence: 'Contact form validates name (2–100), strict email format, subject (3–160), message (10–4000) with live counter and accessible role="alert" errors.',
    fileRef: 'src/pages/StaticPages.tsx',
  },
  {
    id: 18,
    title: 'Spam protection',
    status: 'PASS',
    evidence: 'Contact form includes hidden honeypot field, 2-second minimum fill-time check, excessive URL filter (>5 links), and 60-second client submit cooldown.',
    fileRef: 'src/pages/StaticPages.tsx',
    manualNote: 'Server-side rate limiting / Turnstile can be added later if contact spam ever reaches Firestore.',
  },
  {
    id: 19,
    title: 'Admin/Developer launch checklist',
    status: 'PASS',
    evidence: 'This 19-point Launch Checklist tab inside Admin displays verified statuses, file references, and remaining manual checks.',
    fileRef: 'src/data/launchChecklist.ts, src/pages/AdminPage.tsx',
  },
];
