import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import { CATEGORIES, TOOLS } from './src/data/catalog.ts';
import { INITIAL_BLOG_POSTS } from './src/data/blogSeed.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_MB = Math.min(Math.max(Number(process.env.MAX_UPLOAD_MB || 25), 1), 50);
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const RATE_LIMIT_PER_MIN = Math.min(Math.max(Number(process.env.RATE_LIMIT_PER_MIN || 60), 10), 300);

const TMP_ROOT = path.resolve(os.tmpdir(), 'nirmaan-tools-uploads');
if (!fs.existsSync(TMP_ROOT)) {
  fs.mkdirSync(TMP_ROOT, { recursive: true });
}

function safeUnlink(filePath: string) {
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(TMP_ROOT + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Best-effort cleanup
  }
}

// Sweep stale temporary files older than 10 minutes
setInterval(() => {
  try {
    const now = Date.now();
    for (const entry of fs.readdirSync(TMP_ROOT)) {
      const fullPath = path.resolve(TMP_ROOT, entry);
      if (!fullPath.startsWith(TMP_ROOT + path.sep)) continue;
      const stat = fs.statSync(fullPath);
      if (now - stat.mtimeMs > 10 * 60 * 1000) {
        safeUnlink(fullPath);
      }
    }
  } catch {
    // Ignore sweep errors
  }
}, 5 * 60 * 1000).unref();

function isPdfBuffer(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function sanitizeFilename(name: string, fallback = 'nirmaan-output'): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_').slice(0, 80);
  return cleaned || fallback;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseHexColor(hex: string) {
  const match = /^#?([a-fA-F0-9]{6})$/.exec(hex.trim());
  if (!match) return rgb(0.145, 0.388, 0.922);
  const val = parseInt(match[1], 16);
  return rgb(((val >> 16) & 255) / 255, ((val >> 8) & 255) / 255, (val & 255) / 255);
}

function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = rangeStr.split(',').map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-').map((s) => s.trim());
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
        for (let i = a; i <= b; i++) result.add(i - 1);
      }
    } else {
      const num = parseInt(part, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
        result.add(num - 1);
      }
    }
  }
  return Array.from(result).sort((x, y) => x - y);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TMP_ROOT),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '').slice(0, 10);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const uploadPdf = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 12 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype === 'application/pdf' || ext === '.pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are accepted by this endpoint.'));
    }
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: RATE_LIMIT_PER_MIN,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a minute and try again.' },
  });

  const processingLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Upload rate limit reached. Please try again shortly.' },
  });

  app.use('/api', apiLimiter);

  const getBaseUrl = (req: express.Request) => {
    const configured = process.env.APP_URL?.trim();
    if (configured && configured.startsWith('http')) {
      return configured.replace(/\/$/, '');
    }
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol;
    const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
    return `${proto}://${host}`;
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Nirmaan Tools',
      maxUploadMb: MAX_UPLOAD_MB,
      toolCount: TOOLS.length,
    });
  });

  // Server-side PDF Info inspector
  app.post('/api/pdf/info', processingLimiter, uploadPdf.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'PDF file is required.' });
    try {
      const buf = fs.readFileSync(file.path);
      if (!isPdfBuffer(buf)) return res.status(400).json({ error: 'Invalid PDF signature.' });
      const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: false });
      const firstPage = pdfDoc.getPageCount() > 0 ? pdfDoc.getPage(0).getSize() : null;
      return res.json({
        pageCount: pdfDoc.getPageCount(),
        title: pdfDoc.getTitle() || '',
        author: pdfDoc.getAuthor() || '',
        creator: pdfDoc.getCreator() || '',
        sizeBytes: buf.length,
        firstPageSize: firstPage ? { width: Math.round(firstPage.width), height: Math.round(firstPage.height) } : null,
      });
    } catch (err) {
      const message = err instanceof Error && /encrypt/i.test(err.message)
        ? 'This PDF is password protected.'
        : 'Unable to read PDF document.';
      return res.status(422).json({ error: message });
    } finally {
      safeUnlink(file.path);
    }
  });

  // Server-side PDF Merge
  app.post('/api/pdf/merge', processingLimiter, uploadPdf.array('files', 12), async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length < 2) {
      files.forEach((f) => safeUnlink(f.path));
      return res.status(400).json({ error: 'Please upload at least two PDF files to merge.' });
    }
    try {
      const merged = await PDFDocument.create();
      for (const file of files) {
        const buf = fs.readFileSync(file.path);
        if (!isPdfBuffer(buf)) {
          return res.status(400).json({ error: `Invalid PDF file: ${sanitizeFilename(file.originalname)}` });
        }
        const src = await PDFDocument.load(buf);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="nirmaan-merged.pdf"');
      return res.send(Buffer.from(out));
    } catch {
      return res.status(422).json({ error: 'Failed to merge PDFs. Ensure none are password-locked.' });
    } finally {
      files.forEach((f) => safeUnlink(f.path));
    }
  });

  // Server-side PDF Rotate
  app.post('/api/pdf/rotate', processingLimiter, uploadPdf.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'PDF file is required.' });
    const schema = z.object({
      angle: z.coerce.number().refine((v) => [90, 180, 270, -90].includes(v), 'Angle must be 90, 180, 270, or -90'),
      pages: z.string().max(120).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      safeUnlink(file.path);
      return res.status(400).json({ error: 'Invalid rotation parameters.' });
    }
    try {
      const buf = fs.readFileSync(file.path);
      if (!isPdfBuffer(buf)) return res.status(400).json({ error: 'Invalid PDF signature.' });
      const pdfDoc = await PDFDocument.load(buf);
      const total = pdfDoc.getPageCount();
      const targets = parsed.data.pages.trim()
        ? parsePageRanges(parsed.data.pages, total)
        : Array.from({ length: total }, (_, i) => i);
      if (targets.length === 0) return res.status(400).json({ error: 'No valid page indices matched.' });
      for (const idx of targets) {
        const page = pdfDoc.getPage(idx);
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + parsed.data.angle + 360) % 360));
      }
      const out = await pdfDoc.save();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="nirmaan-rotated.pdf"');
      return res.send(Buffer.from(out));
    } catch {
      return res.status(422).json({ error: 'Could not rotate PDF file.' });
    } finally {
      safeUnlink(file.path);
    }
  });

  // Server-side PDF Watermark
  app.post('/api/pdf/watermark', processingLimiter, uploadPdf.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'PDF file is required.' });
    const schema = z.object({
      text: z.string().trim().min(1).max(80),
      opacity: z.coerce.number().min(0.05).max(1).default(0.28),
      fontSize: z.coerce.number().min(12).max(120).default(44),
      angle: z.coerce.number().min(-90).max(90).default(35),
      color: z.string().max(16).default('#2563EB'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      safeUnlink(file.path);
      return res.status(400).json({ error: 'Invalid watermark parameters.' });
    }
    try {
      const buf = fs.readFileSync(file.path);
      if (!isPdfBuffer(buf)) return res.status(400).json({ error: 'Invalid PDF signature.' });
      const pdfDoc = await PDFDocument.load(buf);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const color = parseHexColor(parsed.data.color);
      for (const page of pdfDoc.getPages()) {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(parsed.data.text, parsed.data.fontSize);
        page.drawText(parsed.data.text, {
          x: Math.max(20, (width - textWidth * Math.cos((parsed.data.angle * Math.PI) / 180)) / 2),
          y: height / 2,
          size: parsed.data.fontSize,
          font,
          color,
          opacity: parsed.data.opacity,
          rotate: degrees(parsed.data.angle),
        });
      }
      const out = await pdfDoc.save();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="nirmaan-watermarked.pdf"');
      return res.send(Buffer.from(out));
    } catch {
      return res.status(422).json({ error: 'Could not apply watermark to PDF.' });
    } finally {
      safeUnlink(file.path);
    }
  });

  // Server-side PDF Split
  app.post('/api/pdf/split', processingLimiter, uploadPdf.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'PDF file is required.' });
    const schema = z.object({
      mode: z.enum(['range', 'all']).default('range'),
      pages: z.string().max(120).optional().default('1'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      safeUnlink(file.path);
      return res.status(400).json({ error: 'Invalid split parameters.' });
    }
    try {
      const buf = fs.readFileSync(file.path);
      if (!isPdfBuffer(buf)) return res.status(400).json({ error: 'Invalid PDF signature.' });
      const src = await PDFDocument.load(buf);
      const total = src.getPageCount();
      if (parsed.data.mode === 'all') {
        const zip = new JSZip();
        for (let i = 0; i < total; i++) {
          const single = await PDFDocument.create();
          const [p] = await single.copyPages(src, [i]);
          single.addPage(p);
          const bytes = await single.save();
          zip.file(`page-${String(i + 1).padStart(3, '0')}.pdf`, bytes);
        }
        const zipBuf = await zip.generateAsync({ type: 'nodebuffer' });
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', 'attachment; filename="nirmaan-split-pages.zip"');
        return res.send(zipBuf);
      } else {
        const indices = parsePageRanges(parsed.data.pages, total);
        if (indices.length === 0) return res.status(400).json({ error: 'No valid pages matched the specified range.' });
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const bytes = await outDoc.save();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="nirmaan-extracted.pdf"');
        return res.send(Buffer.from(bytes));
      }
    } catch {
      return res.status(422).json({ error: 'Unable to split PDF document.' });
    } finally {
      safeUnlink(file.path);
    }
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req, res) => {
    const base = getBaseUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  // Dynamic XML Sitemap
  app.get('/sitemap.xml', (req, res) => {
    const base = getBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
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
      ...staticPaths.map((u) => ({ loc: `${base}${u.path}`, priority: u.priority, freq: u.freq })),
      ...CATEGORIES.map((c) => ({ loc: `${base}/category/${c.slug}`, priority: '0.85', freq: 'weekly' })),
      ...TOOLS.map((t) => ({ loc: `${base}/tool/${t.slug}`, priority: '0.8', freq: 'weekly' })),
      ...INITIAL_BLOG_POSTS.filter((p) => p.published).map((p) => ({
        loc: `${base}/blog/${p.slug}`,
        priority: '0.7',
        freq: 'monthly',
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Multer error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: `Upload error: ${err.message}. Maximum size is ${MAX_UPLOAD_MB} MB.` });
    }
    if (err instanceof Error && err.message) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  });

  // Serve Vite in dev or built dist/ in production
  const distDir = fs.existsSync(path.join(__dirname, 'index.html'))
    ? __dirname
    : path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (fs.existsSync(path.join(distDir, 'index.html')) && Boolean(process.argv[1]?.includes('dist/server.js')));

  const STATIC_META: Record<string, { title: string; description: string }> = {
    '/tools': {
      title: 'All 100 Free Online Tools | Nirmaan Tools',
      description: 'Browse all 100 free online utilities across PDF, images, QR codes, calculators, unit converters, text, developer/SEO, spreadsheets, and ZIP files.',
    },
    '/categories': {
      title: 'Tool Categories | Nirmaan Tools',
      description: 'Explore all 8 categories of free browser-first online tools on Nirmaan Tools.',
    },
    '/blog': {
      title: 'Guides & Tutorials | Nirmaan Tools Blog',
      description: 'Practical guides on PDF workflows, image optimization, SEO metadata, spreadsheets, and secure browser utilities.',
    },
    '/about': {
      title: 'About Us | Nirmaan Tools',
      description: 'Learn about Nirmaan Tools, our free ad-supported model, and our commitment to browser-first privacy.',
    },
    '/contact': {
      title: 'Contact Us | Nirmaan Tools',
      description: 'Get in touch with Nirmaan Tools for feedback, bug reports, or tool suggestions.',
    },
    '/privacy-policy': {
      title: 'Privacy Policy | Nirmaan Tools',
      description: 'Read how Nirmaan Tools processes files locally in your browser and protects user privacy.',
    },
    '/cookie-policy': {
      title: 'Cookie Policy | Nirmaan Tools',
      description: 'Details about essential storage, theme preferences, and future advertising cookies on Nirmaan Tools.',
    },
    '/terms': {
      title: 'Terms and Conditions | Nirmaan Tools',
      description: 'Terms of use for Nirmaan Tools free online utilities.',
    },
    '/disclaimer': {
      title: 'Disclaimer | Nirmaan Tools',
      description: 'Important disclaimers regarding calculator estimates, conversions, and third-party services on Nirmaan Tools.',
    },
  };

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      const htmlPath = path.join(distDir, 'index.html');
      let html = fs.readFileSync(htmlPath, 'utf8');
      const reqPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
      const base = getBaseUrl(req);
      let title = 'Nirmaan Tools – 100 Free Online Tools for Everyday Work';
      let description = '100 free, privacy-first online tools for PDF, images, QR codes, calculators, unit converters, text, developer/SEO, spreadsheets, and ZIP files.';

      if (STATIC_META[reqPath]) {
        title = STATIC_META[reqPath].title;
        description = STATIC_META[reqPath].description;
      } else if (reqPath.startsWith('/tool/')) {
        const slug = reqPath.replace('/tool/', '').split('/')[0];
        const tool = TOOLS.find((t) => t.slug === slug);
        if (tool) {
          title = tool.seoTitle;
          description = tool.seoDescription;
        }
      } else if (reqPath.startsWith('/category/')) {
        const slug = reqPath.replace('/category/', '').split('/')[0];
        const cat = CATEGORIES.find((c) => c.slug === slug);
        if (cat) {
          title = cat.seoTitle;
          description = cat.seoDescription;
        }
      } else if (reqPath.startsWith('/blog/')) {
        const slug = reqPath.replace('/blog/', '').split('/')[0];
        const post = INITIAL_BLOG_POSTS.find((p) => p.slug === slug);
        if (post) {
          title = post.seoTitle;
          description = post.seoDescription;
        }
      }

      html = html
        .replace(/<title>.*?<\/title>/, `<title>${escapeXml(title)}</title>`)
        .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeXml(description)}" />`)
        .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeXml(title)}" />`)
        .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeXml(description)}" />`)
        .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeXml(title)}" />`)
        .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeXml(description)}" />`)
        .replace(/<\/head>/, `  <link rel="canonical" href="${escapeXml(base + reqPath)}" />\n  </head>`);

      res.type('html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nirmaan Tools server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Nirmaan Tools server:', err);
  process.exit(1);
});
