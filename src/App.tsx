import React, { Suspense, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ToolPage } from './pages/ToolPage';
import { BlogPage } from './pages/BlogPage';
import { AboutPage, ContactPage, LegalPage } from './pages/StaticPages';
import { applySeoMeta } from './lib/seo';
import { AdsterraSocialBar } from './components/ads';
import { CookieConsentBanner } from './components/CookieConsentBanner';

const AdminPage = React.lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

const KNOWN_STATIC_PATHS = new Set([
  '/',
  '/tools',
  '/categories',
  '/blog',
  '/about',
  '/contact',
  '/privacy-policy',
  '/cookie-policy',
  '/terms',
  '/disclaimer',
  '/admin',
]);

const RouterView: React.FC = () => {
  const { path, settings, trackPageView, navigate } = useApp();

  useEffect(() => {
    const cleanPath = path.replace(/\/+$/, '') || '/';
    trackPageView(path);
    if (cleanPath === '/') {
      applySeoMeta(
        {
          title: settings.defaultMetaTitle,
          description: settings.defaultMetaDescription,
          canonicalPath: '/',
          schemaType: 'WebApplication',
        },
        settings.canonicalBaseUrl
      );
    } else if (
      !KNOWN_STATIC_PATHS.has(cleanPath) &&
      !cleanPath.startsWith('/category/') &&
      !cleanPath.startsWith('/tool/') &&
      !cleanPath.startsWith('/blog/')
    ) {
      applySeoMeta(
        {
          title: `Page Not Found | ${settings.siteName}`,
          description: 'The page you requested could not be found on Nirmaan Tools.',
          canonicalPath: cleanPath,
          robots: 'noindex, follow',
          schemaType: 'none',
        },
        settings.canonicalBaseUrl
      );
    }
  }, [path, settings.defaultMetaTitle, settings.defaultMetaDescription, settings.canonicalBaseUrl, settings.siteName, trackPageView]);

  const clean = path.replace(/\/+$/, '') || '/';

  if (clean === '/') return <HomePage />;
  if (clean === '/tools') return <CatalogPage />;
  if (clean === '/categories') return <CatalogPage categoriesOverview />;
  if (clean.startsWith('/category/')) {
    return <CatalogPage categorySlug={clean.replace('/category/', '').split('/')[0]} />;
  }
  if (clean.startsWith('/tool/')) {
    return <ToolPage slug={clean.replace('/tool/', '').split('/')[0]} />;
  }
  if (clean === '/blog') return <BlogPage />;
  if (clean.startsWith('/blog/')) {
    return <BlogPage postSlug={clean.replace('/blog/', '').split('/')[0]} />;
  }
  if (clean === '/about') return <AboutPage />;
  if (clean === '/contact') return <ContactPage />;
  if (clean === '/privacy-policy') return <LegalPage kind="privacy" />;
  if (clean === '/cookie-policy') return <LegalPage kind="cookie" />;
  if (clean === '/terms') return <LegalPage kind="terms" />;
  if (clean === '/disclaimer') return <LegalPage kind="disclaimer" />;
  if (clean === '/admin') {
    return (
      <Suspense fallback={<div className="max-w-xl mx-auto px-4 py-24 text-center text-sm text-slate-500 dark:text-slate-400">Loading admin dashboard…</div>}>
        <AdminPage />
      </Suspense>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
      <div className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">Error 404</div>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Page not found</h1>
      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
        The page you requested could not be found. Browse all 100 free utilities or jump back to a popular section below.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <a
          href="/tools"
          onClick={(e) => {
            e.preventDefault();
            navigate('/tools');
          }}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
        >
          Browse All 100 Tools
        </a>
        <a
          href="/categories"
          onClick={(e) => {
            e.preventDefault();
            navigate('/categories');
          }}
          className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
        >
          Categories
        </a>
        <a
          href="/blog"
          onClick={(e) => {
            e.preventDefault();
            navigate('/blog');
          }}
          className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
        >
          Blog &amp; Guides
        </a>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
        >
          Return Home
        </a>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <Header />
        <main id="main-content" className="flex-1">
          <ErrorBoundary>
            <RouterView />
          </ErrorBoundary>
        </main>
        <Footer />
        <CookieConsentBanner />
        <AdsterraSocialBar />
      </div>
    </AppProvider>
  );
}
