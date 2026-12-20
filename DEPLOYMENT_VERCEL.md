# Deploying ToolVerse to Vercel

ToolVerse includes a ready-to-use `vercel.json` configuration for clean SPA URLs, security headers, and static caching.

## 1. Push to GitHub
Push this repository to a GitHub, GitLab, or Bitbucket repository.

## 2. Import in Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
2. **Framework Preset:** `Vite`
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`

## 3. Environment Variables
Add these variables in **Project Settings → Environment Variables** (never commit secrets):
- `APP_URL`: Your production domain (e.g. `https://toolverse.app`)
- `MAX_UPLOAD_MB`: Optional server-side upload limit (default `25`)
- `RATE_LIMIT_PER_MIN`: Optional rate limit per IP (default `60`)

## 4. Firebase Configuration
- Add your production Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google sign-in works on the `/admin` dashboard.
- Confirm `firestore.rules` is deployed to your Firebase project.

## 5. Google AdSense Setup (Optional)
1. Deploy your live domain with clear Privacy Policy, Terms, Disclaimer, About, and Contact pages.
2. Submit your domain in Google AdSense (approval is subject to Google's independent review).
3. Once approved, sign into `/admin → Monetization`, paste your `ca-pub-...` Publisher Client ID, enter each Slot ID, and enable the desired placements.
