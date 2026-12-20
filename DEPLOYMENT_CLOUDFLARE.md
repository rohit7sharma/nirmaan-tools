# Deploying Nirmaan Tools (`nirmaan-tools`) — Free Cloudflare Pages Guide

**Project Name:** `nirmaan-tools`  
**Free Hosting URL:** `https://nirmaan-tools.nirmaan-tools.workers.dev`  
**Cost:** $0 (Cloudflare Workers Free plan + free `.workers.dev` subdomain — no custom domain or paid plan required)

> Note: No file named `CLOUDFLARE_LAUNCH_GUIDE.md` exists in this repository. This file (`DEPLOYMENT_CLOUDFLARE.md`) is the canonical Cloudflare Pages deployment guide.

---

## 1. Verified Build Configuration

- **Framework preset:** `Vite`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `/` (leave blank)
- **What `npm run build` generates automatically:**
  - `dist/index.html` (responsive app entry, light/dark mode bootstrap)
  - `dist/sitemap.xml` (**121 unique URLs**: 10 static pages, 8 category pages, 100 tool pages, 3 blog guides) using `https://nirmaan-tools.nirmaan-tools.workers.dev`
  - `dist/robots.txt` (allows indexing, disallows `/admin` and `/api/`, references `https://nirmaan-tools.nirmaan-tools.workers.dev/sitemap.xml`)
  - **No `public/_redirects` catch-all rule:** `/* /index.html 200` is intentionally omitted because Cloudflare throws **API error 100324 (infinite loop)** when that rule is present. SPA fallback for `/tool/:slug`, `/category/:slug`, and policy routes uses Cloudflare's native fallback (`"not_found_handling": "single-page-application"` in `wrangler.jsonc` for Workers Static Assets, or automatic fallback on Pages when no `404.html` is present).
  - `dist/_headers` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, immutable caching for `/assets/*`)
  - `dist/src/assets/images/*` (all 4 hero/blog images copied automatically by `vite.config.ts`)

> **Important Note on Static Hosting:** On Cloudflare Pages free static hosting, Express (`server.ts`) does not run, so `/api/pdf/*` routes are inactive. All **100 tools run directly in the browser** via free client-side libraries (`pdf-lib`, `pdfjs-dist`, `tesseract.js`, `qrcode`, `jsqr`, `jsbarcode`, `jszip`, `xlsx`, `papaparse`, `docx`, `mammoth`, `diff`, Web Crypto, Canvas).

---

## 2. Environment Variables (Cloudflare Pages Build Settings)

Set only these free build-time variables under **Settings → Environment variables → Production**:

| Variable | Value | Required? |
| --- | --- | --- |
| `APP_URL` | `https://nirmaan-tools.nirmaan-tools.workers.dev` | Recommended (matches built-in default) |
| `NPM_FLAGS` | `--legacy-peer-deps` | Recommended if Cloudflare runs `npm install` (avoids `vite@8.4.4` vs `esbuild@0.25` peer warning) |
| `VITE_ADSENSE_CLIENT_ID` | *(leave blank until approved)* | Optional (only after independent AdSense approval) |

> **Lockfile note:** This repository uses `bun.lock` (there is no `package-lock.json`). Cloudflare Pages supports `bun.lock` automatically; if it falls back to `npm install`, `NPM_FLAGS=--legacy-peer-deps` ensures a clean install without altering existing dependencies.

Do **not** add `NODE_ENV=production` to build variables, because Cloudflare Pages needs `devDependencies` (`vite`, `tsx`, `tailwindcss`) installed to run `npm run build`. Do **not** upload `.env` or secret keys.

---

## 3. Firebase Free Setup (Optional Admin CMS & Contact Inbox)

Your Firebase configuration (`firebase-applet-config.json`) uses standard public web app identifiers and stays protected by `firestore.rules`:
- Default deny on all unmatched paths.
- Admin writes require verified Google account `Bhardwajrohit362@gmail.com` (or a UID explicitly listed in `/admins`).
- `contactMessages` cannot be read publicly.
- All 100 tools remain completely free and usable without logging in.

After the site goes live, add the free domain to Firebase Auth:
1. Open **Firebase Console → Project `august-key-4vc14` → Authentication → Settings → Authorized domains**.
2. Click **Add domain**.
3. Enter `nirmaan-tools.nirmaan-tools.workers.dev` and save.

---

## 4. Step-by-Step Deployment From an Android Phone (100% Free)

1. **Push project to GitHub (from AI Studio):**
   - Tap the **GitHub** button shown in chat (or in AI Studio's top bar).
   - Sign in to your free GitHub account if asked.
   - Create a repository (e.g., `nirmaan-tools`) and push/sync all files.

2. **Open Cloudflare on Chrome (Android):**
   - Go to `https://dash.cloudflare.com/`
   - Tap **Sign up** (or **Log in**) using a free account (do **not** select any paid plan or buy a domain).

3. **Create the Free Pages Project:**
   - Tap the **menu icon (☰)** → **Compute (Workers & Pages)** → **Create**.
   - Switch to the **Pages** tab → tap **Connect to Git**.
   - Choose **GitHub**, authorize Cloudflare to access your `nirmaan-tools` repository, and select it.
   - Tap **Begin setup**.

4. **Enter Project & Build Settings:**
   - **Project name:** `nirmaan-tools` *(gives you `https://nirmaan-tools.nirmaan-tools.workers.dev`)*
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - *(Optional)* Expand **Environment variables** → Add `APP_URL` = `https://nirmaan-tools.nirmaan-tools.workers.dev`.

5. **Deploy (Free):**
   - Tap **Save and Deploy**.
   - Wait 1–2 minutes for the build to finish.
   - Cloudflare will display your live free URL: **`https://nirmaan-tools.nirmaan-tools.workers.dev`**.

6. **Post-Deploy Quick Check on Your Phone:**
   - Open `https://nirmaan-tools.nirmaan-tools.workers.dev` (check hero image, search, light/dark toggle, mobile layout).
   - Open `https://nirmaan-tools.nirmaan-tools.workers.dev/tool/merge-pdf` (confirms native SPA fallback works).
   - Open `https://nirmaan-tools.nirmaan-tools.workers.dev/sitemap.xml` and `https://nirmaan-tools.nirmaan-tools.workers.dev/robots.txt`.
   - Add `nirmaan-tools.nirmaan-tools.workers.dev` to Firebase **Authorized domains** (Section 3 above).
