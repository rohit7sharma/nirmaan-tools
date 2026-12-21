import React from 'react';
import { useApp } from '../context/AppContext';
import { openCookiePreferences } from '../lib/consent';

export const Footer: React.FC = () => {
  const { navigate, categories, settings } = useApp();

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          <div className="col-span-2 md:col-span-1">
            <a
              href="/"
              onClick={go('/')}
              className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white inline-flex items-center gap-2 mb-3"
            >
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-600 to-violet-600 inline-flex items-center justify-center text-white text-xs font-bold"
              >
                N
              </span>
              {settings.siteName}
            </a>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              {settings.tagline}. 100% free online utilities supported solely by non-intrusive display advertising—no sign-up or subscriptions.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Categories</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={go(`/category/${cat.slug}`)}
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Explore</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="/tools" onClick={go('/tools')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  All Tools (100)
                </a>
              </li>
              <li>
                <a href="/categories" onClick={go('/categories')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Categories Directory
                </a>
              </li>
              <li>
                <a href="/blog" onClick={go('/blog')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Blog & Guides
                </a>
              </li>
              <li>
                <a href="/about" onClick={go('/about')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="/contact" onClick={go('/contact')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Legal & SEO</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="/privacy-policy" onClick={go('/privacy-policy')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/cookie-policy" onClick={go('/cookie-policy')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Cookie Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={go('/terms')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Terms & Conditions
                </a>
              </li>
              <li>
                <a href="/disclaimer" onClick={go('/disclaimer')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Disclaimer
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                >
                  Cookie Settings
                </button>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  XML Sitemap
                </a>
              </li>
              <li>
                <a href="/robots.txt" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Robots.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Files processed locally stay on your device.</span>
            <a href="/admin" rel="nofollow" onClick={go('/admin')} className="text-slate-600 dark:text-slate-300 font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
