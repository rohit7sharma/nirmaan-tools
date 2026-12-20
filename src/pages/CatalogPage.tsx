import React, { useEffect, useMemo, useState } from 'react';
import { Search, ChevronRight, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ToolCard } from './HomePage';
import { AdSlot } from '../components/AdSlot';
import { AdsterraMobileBanner320x50, AdsterraNativeBanner } from '../components/ads';
import { ADSTERRA_CONFIG } from '../config/adsterra';
import { DynamicIcon } from '../components/DynamicIcon';
import { applySeoMeta } from '../lib/seo';

export const CatalogPage: React.FC<{ categorySlug?: string; categoriesOverview?: boolean }> = ({
  categorySlug,
  categoriesOverview = false,
}) => {
  const { categories, tools, navigate, settings } = useApp();
  const [filter, setFilter] = useState(categorySlug || 'all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setFilter(categorySlug || 'all');
  }, [categorySlug]);

  const activeCategory = categories.find((c) => c.slug === filter);

  useEffect(() => {
    if (categoriesOverview) {
      applySeoMeta(
        {
          title: `All 8 Tool Categories – 100 Free Online Tools | ${settings.siteName}`,
          description:
            'Explore all 8 tool categories on Nirmaan Tools: PDF Tools, Image Tools, QR & Generators, Calculators, Unit Converters, Text Tools, Developer & SEO, and Specialized File Tools.',
          canonicalPath: '/categories',
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Categories', path: '/categories' },
          ],
        },
        settings.canonicalBaseUrl
      );
    } else if (activeCategory) {
      applySeoMeta(
        {
          title: activeCategory.seoTitle,
          description: activeCategory.seoDescription,
          canonicalPath: `/category/${activeCategory.slug}`,
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Categories', path: '/categories' },
            { name: activeCategory.name, path: `/category/${activeCategory.slug}` },
          ],
        },
        settings.canonicalBaseUrl
      );
    } else {
      applySeoMeta(
        {
          title: `All ${tools.length} Free Online Tools | ${settings.siteName}`,
          description: `Browse all ${tools.length} free online utilities across ${categories.length} categories including PDF, image, QR, calculators, converters, text, developer/SEO, spreadsheets, and ZIP files.`,
          canonicalPath: '/tools',
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'All Tools', path: '/tools' },
          ],
        },
        settings.canonicalBaseUrl
      );
    }
  }, [categoriesOverview, activeCategory, tools.length, categories.length, settings.siteName, settings.canonicalBaseUrl]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      if (filter !== 'all' && t.category !== filter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [tools, filter, query]);

  const catNameMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.slug, c.name));
    return m;
  }, [categories]);

  if (categoriesOverview) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-blue-600">Home</a>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-800 dark:text-slate-200 font-medium">Categories</span>
        </nav>

        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            All {categories.length} tool categories
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
            Every category groups focused, completely free browser-based utilities with zero registration or paywalls.
          </p>
        </div>

        <AdSlot slotKey="header" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((cat) => {
            const catTools = tools.filter((t) => t.category === cat.slug);
            const isPurple = cat.accent === 'purple';
            return (
              <div
                key={cat.slug}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col gap-5 hover:border-blue-500/60 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        isPurple
                          ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      <DynamicIcon name={cat.iconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {cat.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {catTools.length} free tools
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={(e) => { e.preventDefault(); navigate(`/category/${cat.slug}`); }}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    Open all <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {cat.description}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  {catTools.slice(0, 6).map((t) => (
                    <a
                      key={t.slug}
                      href={`/tool/${t.slug}`}
                      onClick={(e) => { e.preventDefault(); navigate(`/tool/${t.slug}`); }}
                      className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium"
                    >
                      {t.name}
                    </a>
                  ))}
                  {catTools.length > 6 && (
                    <a
                      href={`/category/${cat.slug}`}
                      onClick={(e) => { e.preventDefault(); navigate(`/category/${cat.slug}`); }}
                      className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      +{catTools.length - 6} more
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {ADSTERRA_CONFIG.placements.categoryNativeBanner && (
          <AdsterraNativeBanner placement="categories-overview" />
        )}

        {ADSTERRA_CONFIG.placements.categoryMobileBanner && (
          <AdsterraMobileBanner320x50 placement="categories-mobile" />
        )}

        <AdSlot slotKey="footer" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-blue-600">Home</a>
        <ChevronRight className="w-3.5 h-3.5" />
        <a href="/tools" onClick={(e) => { e.preventDefault(); navigate('/tools'); }} className="hover:text-blue-600">All Tools</a>
        {activeCategory && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-800 dark:text-slate-200 font-medium">{activeCategory.name}</span>
          </>
        )}
      </nav>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {activeCategory ? activeCategory.name : `All ${tools.length} online tools`}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
            {activeCategory
              ? activeCategory.description
              : `Explore ${tools.length} fast, completely free utilities across ${categories.length} categories with no login or subscriptions.`}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Category segmented filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => { setFilter('all'); navigate('/tools'); }}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          All ({tools.length})
        </button>
        {categories.map((cat) => {
          const count = tools.filter((t) => t.category === cat.slug).length;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => { setFilter(cat.slug); navigate(`/category/${cat.slug}`); }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === cat.slug
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {cat.shortName} ({count})
            </button>
          );
        })}
      </div>

      <AdSlot slotKey="header" />

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <p className="text-slate-700 dark:text-slate-300 font-medium">No tools matched "{query}".</p>
          <button type="button" onClick={() => setQuery('')} className="mt-3 text-sm text-blue-600 dark:text-blue-400 hover:underline">
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredTools.map((tool) => (
            <ToolCard
              key={tool.slug}
              tool={tool}
              categoryName={catNameMap.get(tool.category)}
              onOpen={() => navigate(`/tool/${tool.slug}`)}
            />
          ))}
        </div>
      )}

      {ADSTERRA_CONFIG.placements.categoryNativeBanner && (
        <AdsterraNativeBanner placement="category-page" />
      )}

      {ADSTERRA_CONFIG.placements.categoryMobileBanner && (
        <AdsterraMobileBanner320x50 placement="category-mobile" />
      )}

      <AdSlot slotKey="footer" />
    </div>
  );
};
