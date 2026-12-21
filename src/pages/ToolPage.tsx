import React, { Suspense, lazy, useEffect } from 'react';
import { ChevronRight, ChevronDown, ShieldCheck, Loader2, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getRelatedTools } from '../data/catalog';
import { applySeoMeta } from '../lib/seo';
import { DynamicIcon } from '../components/DynamicIcon';
import { AdSlot } from '../components/AdSlot';
import {
  AdsterraBanner300x250,
  AdsterraMobileBanner320x50,
  AdsterraNativeBanner,
} from '../components/ads';
import { ADSTERRA_CONFIG } from '../config/adsterra';
import { ToolCard } from './HomePage';

const PdfToolsEngine = lazy(() =>
  import('../tools/PdfToolsEngine').then((m) => ({ default: m.PdfToolsEngine }))
);
const ImageToolsEngine = lazy(() =>
  import('../tools/ImageToolsEngine').then((m) => ({ default: m.ImageToolsEngine }))
);
const GeneratorToolsEngine = lazy(() =>
  import('../tools/GeneratorToolsEngine').then((m) => ({ default: m.GeneratorToolsEngine }))
);
const CalculatorEngine = lazy(() =>
  import('../tools/CalculatorEngine').then((m) => ({ default: m.CalculatorEngine }))
);
const UnitConverterEngine = lazy(() =>
  import('../tools/UnitConverterEngine').then((m) => ({ default: m.UnitConverterEngine }))
);
const TextToolsEngine = lazy(() =>
  import('../tools/TextToolsEngine').then((m) => ({ default: m.TextToolsEngine }))
);
const DeveloperSeoEngine = lazy(() =>
  import('../tools/DeveloperSeoEngine').then((m) => ({ default: m.DeveloperSeoEngine }))
);
const SpreadsheetToolsEngine = lazy(() =>
  import('../tools/SpreadsheetToolsEngine').then((m) => ({ default: m.SpreadsheetToolsEngine }))
);
const ZipToolsEngine = lazy(() =>
  import('../tools/ZipToolsEngine').then((m) => ({ default: m.ZipToolsEngine }))
);

const EngineLoader = () => (
  <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
    <span>Loading tool engine...</span>
  </div>
);

export const ToolPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { tools, categories, blogPosts, navigate, trackToolRun, settings } = useApp();

  const tool = tools.find((t) => t.slug === slug);
  const category = tool ? categories.find((c) => c.slug === tool.category) : undefined;

  useEffect(() => {
    if (!tool) {
      applySeoMeta(
        {
          title: `Tool Not Found | ${settings.siteName}`,
          description: 'The requested utility could not be found. Browse all 100 free online tools on Nirmaan Tools.',
          canonicalPath: `/tool/${slug}`,
          robots: 'noindex, follow',
          schemaType: 'none',
        },
        settings.canonicalBaseUrl
      );
      return;
    }
    applySeoMeta(
      {
        title: tool.seoTitle,
        description: tool.seoDescription,
        canonicalPath: `/tool/${tool.slug}`,
        schemaType: 'WebApplication',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: category?.name || 'Tools', path: category ? `/category/${category.slug}` : '/tools' },
          { name: tool.name, path: `/tool/${tool.slug}` },
        ],
        faqs: tool.faqs,
      },
      settings.canonicalBaseUrl
    );
  }, [tool, slug, category, settings.canonicalBaseUrl, settings.siteName]);

  if (!tool) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Tool not found</h1>
        <p className="text-slate-600 dark:text-slate-400">This tool may have been renamed or disabled.</p>
        <button type="button" onClick={() => navigate('/tools')} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
          Browse All Tools
        </button>
      </div>
    );
  }

  const related = getRelatedTools(tool, 4);
  const relatedGuides = (tool.relatedBlogSlugs || [])
    .map((bs) => blogPosts.find((p) => p.slug === bs && p.published))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const handleRun = () => trackToolRun(tool.slug);

  const renderEngine = () => {
    switch (tool.category) {
      case 'pdf-tools':
        return <PdfToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'image-tools':
        return <ImageToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'qr-and-generators':
        return <GeneratorToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'calculators':
        return <CalculatorEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'unit-converters':
        return <UnitConverterEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'text-tools':
        return <TextToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'developer-and-seo':
        return <DeveloperSeoEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      case 'specialized-file-tools':
        if (tool.slug === 'zip-creator' || tool.slug === 'zip-extractor') {
          return <ZipToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
        }
        return <SpreadsheetToolsEngine key={tool.slug} slug={tool.slug} onRun={handleRun} />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-blue-600">Home</a>
        <ChevronRight className="w-3.5 h-3.5" />
        {category && (
          <>
            <a href={`/category/${category.slug}`} onClick={(e) => { e.preventDefault(); navigate(`/category/${category.slug}`); }} className="hover:text-blue-600">
              {category.name}
            </a>
            <ChevronRight className="w-3.5 h-3.5" />
          </>
        )}
        <span className="text-slate-900 dark:text-slate-100 font-medium">{tool.name}</span>
      </nav>

      {/* Main layout with spaciously separated sidebar ad slot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-9 space-y-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shrink-0">
              <DynamicIcon name={tool.iconName} className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {tool.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
                {tool.description}
              </p>
            </div>
          </div>

          {/* Interactive Tool Surface (kept strictly clear of ads) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm">
            <Suspense fallback={<EngineLoader />}>
              {renderEngine()}
            </Suspense>
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>100% free with no login. Your inputs and files stay on your device wherever browser processing is supported.</span>
            </div>
          </div>

          {/* Banner 300x250 placed cleanly below the main tool result card (never inside controls or buttons) */}
          {ADSTERRA_CONFIG.placements.toolBannerBelowResult && (
            <AdsterraBanner300x250 placement="tool-below-result" className="my-2" />
          )}

          {/* Unique Tool Overview (only rendered when verified editorial content exists) */}
          {(tool.intro || tool.whatItDoes) && (
            <section className="space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                About {tool.name}
              </h2>
              {tool.intro && (
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  {tool.intro}
                </p>
              )}
              {tool.whatItDoes && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                    What this tool does
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {tool.whatItDoes}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* How to use */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              How to use {tool.name}
            </h2>
            <ol className={`grid grid-cols-1 ${tool.steps.length === 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-4`}>
              {tool.steps.map((step, i) => (
                <li key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4">
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1.5 tabular-nums">
                    0{i + 1}. Step {i + 1}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Formats, Practical Example & Verified Limitations */}
          {(tool.formats || tool.example || (tool.limitations && tool.limitations.length > 0)) && (
            <section className="space-y-4">
              {tool.formats && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Input format
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 break-words">
                      {tool.formats.input}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Output format
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 break-words">
                      {tool.formats.output}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Upload limit
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 break-words">
                      {tool.formats.maxSize}
                    </p>
                  </div>
                </div>
              )}

              {(tool.example || (tool.limitations && tool.limitations.length > 0)) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tool.example && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Example: {tool.example.title}
                      </h3>
                      <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
                        <p>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">Input: </span>
                          {tool.example.input}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">Output: </span>
                          {tool.example.output}
                        </p>
                      </div>
                    </div>
                  )}
                  {tool.limitations && tool.limitations.length > 0 && (
                    <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Important limitations
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
                        {tool.limitations.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Related guide link (only when matching published blog article exists) */}
          {relatedGuides.length > 0 && (
            <section className="space-y-3">
              {relatedGuides.map((guide) => (
                <a
                  key={guide.slug}
                  href={`/blog/${guide.slug}`}
                  onClick={(e) => { e.preventDefault(); navigate(`/blog/${guide.slug}`); }}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
                >
                  <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                      Related guide · {guide.readTime}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {guide.title}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {guide.excerpt}
                    </p>
                  </div>
                </a>
              ))}
            </section>
          )}

          {/* Ad units placed cleanly below instructional content, well clear of tool controls & download button */}
          {ADSTERRA_CONFIG.placements.toolNativeBelowContent && (
            <AdsterraNativeBanner placement="tool-below-content" className="my-4" />
          )}
          <AdSlot slotKey="in-content" className="my-4" />

          {/* FAQs (native details/summary keeps every answer present in initial DOM to match FAQPage JSON-LD) */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {tool.faqs.map((faq, idx) => (
                <details key={`${tool.slug}-${idx}`} open={idx === 0} className="group">
                  <summary className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer list-none hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors [&::-webkit-details-marker]:hidden">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{faq.question}</span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-6 lg:sticky lg:top-24">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">More in {category?.name}</h3>
            <ul className="space-y-1.5 text-sm">
              {tools
                .filter((t) => t.category === tool.category && t.slug !== tool.slug)
                .slice(0, 6)
                .map((item) => (
                  <li key={item.slug}>
                    <a
                      href={`/tool/${item.slug}`}
                      onClick={(e) => { e.preventDefault(); navigate(`/tool/${item.slug}`); }}
                      className="flex items-center gap-2 py-1 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <DynamicIcon name={item.iconName} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </a>
                  </li>
                ))}
            </ul>
          </div>

          <AdSlot slotKey="sidebar" />
        </aside>
      </div>

      {/* Mobile-only 320x50 banner positioned cleanly above related tools without overlapping navigation or controls */}
      {ADSTERRA_CONFIG.placements.toolMobileBanner && (
        <AdsterraMobileBanner320x50 placement="tool-mobile" />
      )}

      {/* Related tools */}
      <section className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Related tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {related.map((rel) => (
            <ToolCard
              key={rel.slug}
              tool={rel}
              categoryName={categories.find((c) => c.slug === rel.category)?.name}
              onOpen={() => navigate(`/tool/${rel.slug}`)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
