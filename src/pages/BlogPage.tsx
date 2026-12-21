import React, { useEffect } from 'react';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { applySeoMeta } from '../lib/seo';
import { AdSlot } from '../components/AdSlot';

function renderSafeMarkdown(content: string) {
  const blocks = content.split(/\n\n+/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={idx} className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-3">
          {trimmed.slice(3)}
        </h2>
      );
    }
    if (trimmed.startsWith('- ')) {
      const items = trimmed.split('\n').map((l) => l.replace(/^-\s+/, ''));
      return (
        <ul key={idx} className="list-disc pl-6 space-y-2 text-slate-700 dark:text-slate-300 my-4">
          {items.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {item.split(/(\*\*.*?\*\*)/g).map((seg, si) =>
                seg.startsWith('**') && seg.endsWith('**') ? (
                  <strong key={si} className="font-semibold text-slate-900 dark:text-white">{seg.slice(2, -2)}</strong>
                ) : (
                  seg
                )
              )}
            </li>
          ))}
        </ul>
      );
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = trimmed.split('\n').map((l) => l.replace(/^\d+\.\s+/, ''));
      return (
        <ol key={idx} className="list-decimal pl-6 space-y-2 text-slate-700 dark:text-slate-300 my-4">
          {items.map((item, i) => <li key={i} className="leading-relaxed">{item}</li>)}
        </ol>
      );
    }
    return (
      <p key={idx} className="text-base text-slate-700 dark:text-slate-300 leading-relaxed my-4">
        {trimmed.split(/(\*\*.*?\*\*)/g).map((seg, si) =>
          seg.startsWith('**') && seg.endsWith('**') ? (
            <strong key={si} className="font-semibold text-slate-900 dark:text-white">{seg.slice(2, -2)}</strong>
          ) : (
            seg
          )
        )}
      </p>
    );
  });
}

export const BlogPage: React.FC<{ postSlug?: string }> = ({ postSlug }) => {
  const { blogPosts, navigate, settings } = useApp();
  const post = postSlug ? blogPosts.find((p) => p.slug === postSlug) : undefined;

  useEffect(() => {
    if (postSlug && !post) {
      applySeoMeta(
        {
          title: `Article Not Found | ${settings.siteName}`,
          description: 'The requested article could not be found on the Nirmaan Tools Blog.',
          canonicalPath: `/blog/${postSlug}`,
          robots: 'noindex, follow',
          schemaType: 'none',
        },
        settings.canonicalBaseUrl
      );
    } else if (post) {
      applySeoMeta(
        {
          title: post.seoTitle,
          description: post.seoDescription,
          canonicalPath: `/blog/${post.slug}`,
          schemaType: 'Article',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: post.title, path: `/blog/${post.slug}` },
          ],
          article: {
            headline: post.title,
            datePublished: post.publishedAt,
            author: post.author,
            image: post.imageUrl,
          },
        },
        settings.canonicalBaseUrl
      );
    } else {
      applySeoMeta(
        {
          title: 'Nirmaan Tools Blog – PDF, Image, Data & Productivity Guides',
          description: 'Practical guides on compressing PDFs, optimizing images for Core Web Vitals, cleaning spreadsheets, and everyday digital workflows.',
          canonicalPath: '/blog',
          schemaType: 'CollectionPage',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
          ],
        },
        settings.canonicalBaseUrl
      );
    }
  }, [post, postSlug, settings.canonicalBaseUrl, settings.siteName]);

  if (postSlug && !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">Article not found</h1>
        <button type="button" onClick={() => navigate('/blog')} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium">
          Back to Blog
        </button>
      </div>
    );
  }

  if (post) {
    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-blue-600">Home</a>
          <ChevronRight className="w-3.5 h-3.5" />
          <a href="/blog" onClick={(e) => { e.preventDefault(); navigate('/blog'); }} className="hover:text-blue-600">Blog</a>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="truncate max-w-[200px] sm:max-w-none">{post.title}</span>
        </nav>

        <div className="space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span>{post.category}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{post.publishedAt}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{post.readTime}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            {post.title}
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">{post.excerpt}</p>
        </div>

        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[16/9] bg-slate-100 dark:bg-slate-800">
          <img src={post.imageUrl} alt={post.title} decoding="async" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>

        <div className="prose-container max-w-[70ch]">
          {renderSafeMarkdown(post.content)}
        </div>

        <AdSlot slotKey="in-content" className="my-8" />

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/blog')}
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to all guides
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Nirmaan Tools Blog
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-400 mt-2">
          Guides, optimization tips, and practical workflows for PDFs, images, spreadsheets, and everyday productivity.
        </p>
      </div>

      <AdSlot slotKey="header" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {blogPosts.map((item) => (
          <a
            key={item.slug}
            href={`/blog/${item.slug}`}
            onClick={(e) => { e.preventDefault(); navigate(`/blog/${item.slug}`); }}
            className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col hover:border-blue-500/60 transition-colors"
          >
            <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <img src={item.imageUrl} alt={item.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                <span>{item.category}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{item.publishedAt}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{item.readTime}</span>
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {item.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 flex-1">{item.excerpt}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
