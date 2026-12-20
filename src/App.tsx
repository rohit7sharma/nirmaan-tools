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
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">404</h1>
      <p className="text-slate-600 dark:text-slate-400">The page you requested could not be found.</p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
      >
        Return Home
      </button>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <Header />
        <main className="flex-1">
          <ErrorBoundary>
            <RouterView />
          </ErrorBoundary>
        </main>
        <Footer />
        <AdsterraSocialBar />
      </div>
    </AppProvider>
  );
}
