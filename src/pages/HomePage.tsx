import React, { useMemo, useState } from 'react';
import { Search, ArrowRight, ShieldCheck, Zap, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DynamicIcon } from '../components/DynamicIcon';
import { AdSlot } from '../components/AdSlot';
import {
  AdsterraBanner300x250,
  AdsterraMobileBanner320x50,
  AdsterraNativeBanner,
} from '../components/ads';
import { ADSTERRA_CONFIG } from '../config/adsterra';
import type { ToolDefinition } from '../data/catalog';
import { en } from '../i18n/en';

const HERO_IMG = '/src/assets/images/hero_toolverse_workspace_1797797463825.jpg';

export const ToolCard: React.FC<{ tool: ToolDefinition; categoryName?: string; onOpen: () => void }> = ({
  tool,
  categoryName,
  onOpen,
}) => (
  <a
    href={`/tool/${tool.slug}`}
    onClick={(e) => {
      e.preventDefault();
      onOpen();
    }}
    className="group flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-500/70 dark:hover:border-blue-500/60 hover:shadow-sm transition-all duration-150"
  >
    <div className="flex items-start justify-between gap-3 mb-3">
      <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
        <DynamicIcon name={tool.iconName} className="w-5 h-5" />
      </div>
      <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
    </div>
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
      {tool.name}
    </h3>
    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 flex-1">
      {tool.shortDescription}
    </p>
    {categoryName && (
      <div className="text-xs text-slate-500 dark:text-slate-500 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {categoryName}
      </div>
    )}
  </a>
);

export const HomePage: React.FC = () => {
  const { categories, tools, blogPosts, navigate, settings } = useApp();
  const [query, setQuery] = useState('');

  const catNameMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.slug, c.name));
    return m;
  }, [categories]);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tools
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.shortDescription.toLowerCase().includes(q) ||
          t.keywords.some((k) => k.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [query, tools]);

  const popularTools = useMemo(() => tools.filter((t) => t.popular).slice(0, 8), [tools]);
  const trendingTools = useMemo(() => tools.filter((t) => t.trending).slice(0, 6), [tools]);
  const recentTools = useMemo(() => tools.filter((t) => t.recentlyAdded).slice(0, 6), [tools]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchMatches.length > 0) {
      navigate(`/tool/${searchMatches[0].slug}`);
    } else {
      navigate('/tools');
    }
  };

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Hero section with studio visual */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                {settings.tagline} · {tools.length} free utilities
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
              >
                {en.hero.headline}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                {en.hero.subhead}
              </p>

              {/* Search bar */}
              <form onSubmit={handleSearchSubmit} className="relative max-w-xl">
                <div className="relative flex items-center">
                  <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={en.hero.searchPlaceholder}
                    aria-label="Search online tools"
                    className="w-full pl-12 pr-28 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                  >
                    {en.hero.findButton}
                  </button>
                </div>

                {searchMatches.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg z-30 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {searchMatches.map((tool) => (
                      <button
                        key={tool.slug}
                        type="button"
                        onClick={() => navigate(`/tool/${tool.slug}`)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-blue-50/70 dark:hover:bg-slate-800 transition-colors"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tool.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{tool.shortDescription}</div>
                        </div>
                        <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
                          {catNameMap.get(tool.category)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Popular:</span>
                {['merge-pdf', 'compress-pdf', 'image-compressor', 'emi-calculator', 'background-remover'].map((slug) => {
                  const t = tools.find((item) => item.slug === slug);
                  if (!t) return null;
                  return (
                    <a
                      key={slug}
                      href={`/tool/${slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/tool/${slug}`);
                      }}
                      className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700"
                    >
                      {t.name}
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-blue-50 via-white to-violet-50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 aspect-[16/10]">
                <img
                  src={HERO_IMG}
                  alt="Translucent glass document sheets and blue and violet optical prisms representing Nirmaan Tools utilities"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-right dark:opacity-85"
                />
              </div>
            </div>
          </div>

          {/* 3-pillar trust row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12 pt-8 border-t border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{en.trust.privacyTitle}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{en.trust.privacyDesc}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{en.trust.freeTitle}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{en.trust.freeDesc}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{en.trust.mobileTitle}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{en.trust.mobileDesc}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
        <AdSlot slotKey="header" />

        {/* Category cards */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {en.sections.categoriesTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {en.sections.categoriesSub}
              </p>
            </div>
            <a
              href="/categories"
              onClick={(e) => {
                e.preventDefault();
                navigate('/categories');
              }}
              className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View all categories
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((cat) => {
              const count = tools.filter((t) => t.category === cat.slug).length;
              const isPurple = cat.accent === 'purple';
              return (
                <a
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/category/${cat.slug}`);
                  }}
                  className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-blue-500/70 dark:hover:border-blue-500/60 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                        isPurple
                          ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      <DynamicIcon name={cat.iconName} className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {count} tools
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {cat.description}
                  </p>
                </a>
              );
            })}
          </div>
        </section>

        {/* Popular Tools */}
        <section>
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Popular tools
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Most-used everyday utilities for documents, photos, and quick calculations.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {popularTools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                categoryName={catNameMap.get(tool.category)}
                onOpen={() => navigate(`/tool/${tool.slug}`)}
              />
            ))}
          </div>
        </section>

        <AdSlot slotKey="in-content" />

        {ADSTERRA_CONFIG.placements.homeNativeBanner && (
          <AdsterraNativeBanner placement="home-between-sections" />
        )}

        {/* Trending & Recently Added split */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-5">
              Trending now
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {trendingTools.map((tool) => (
                <a
                  key={tool.slug}
                  href={`/tool/${tool.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/tool/${tool.slug}`);
                  }}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <DynamicIcon name={tool.iconName} className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tool.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{tool.shortDescription}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-5">
              Recently added
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {recentTools.map((tool) => (
                <a
                  key={tool.slug}
                  href={`/tool/${tool.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/tool/${tool.slug}`);
                  }}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <DynamicIcon name={tool.iconName} className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tool.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{tool.shortDescription}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </section>

        {ADSTERRA_CONFIG.placements.homeBanner300x250 && (
          <AdsterraBanner300x250 placement="home-content" />
        )}

        {/* Blog guides */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Guides & tutorials
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Practical walkthroughs for cleaner documents, faster images, and accurate spreadsheets.
              </p>
            </div>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                navigate('/blog');
              }}
              className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Read blog
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blogPosts.slice(0, 3).map((post) => (
              <a
                key={post.slug}
                href={`/blog/${post.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/blog/${post.slug}`);
                }}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col hover:border-blue-500/60 transition-colors"
              >
                <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span>{post.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {ADSTERRA_CONFIG.placements.homeMobileBanner && (
          <AdsterraMobileBanner320x50 placement="home-mobile" />
        )}

        <AdSlot slotKey="footer" />
      </div>
    </div>
  );
};
