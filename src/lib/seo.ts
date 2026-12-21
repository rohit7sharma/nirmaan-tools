export interface SeoMetaPayload {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
  ogImage?: string;
  schemaType?: 'WebApplication' | 'CollectionPage' | 'Article' | 'AboutPage' | 'ContactPage' | 'WebPage' | 'none';
  breadcrumbs?: { name: string; path: string }[];
  faqs?: { question: string; answer: string }[];
  article?: {
    headline: string;
    datePublished: string;
    author: string;
    image?: string;
  };
}

const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/hero_toolverse_workspace_1797797463825.jpg';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoMeta(meta: SeoMetaPayload, baseOrigin?: string) {
  const origin = (baseOrigin && baseOrigin.startsWith('http') ? baseOrigin : window.location.origin).replace(/\/$/, '');
  const fullUrl = `${origin}${meta.canonicalPath.startsWith('/') ? meta.canonicalPath : `/${meta.canonicalPath}`}`;
  const rawImage = meta.ogImage || meta.article?.image || DEFAULT_OG_IMAGE_PATH;
  const fullImage = rawImage.startsWith('http') ? rawImage : `${origin}${rawImage.startsWith('/') ? rawImage : `/${rawImage}`}`;

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots || 'index, follow');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', fullUrl);
  upsertMeta('property', 'og:image', fullImage);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', fullImage);

  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', fullUrl);

  // Remove previously injected dynamic JSON-LD blocks
  document.head.querySelectorAll('script[data-nirmaan-ld="true"]').forEach((n) => n.remove());

  const graphs: Record<string, unknown>[] = [];

  if (meta.schemaType === 'none') {
    // Intentionally omit main entity JSON-LD (e.g., admin and 404 views)
  } else if (meta.schemaType === 'Article' && meta.article) {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: meta.article.headline,
      description: meta.description,
      datePublished: meta.article.datePublished,
      author: { '@type': 'Person', name: meta.article.author },
      mainEntityOfPage: fullUrl,
      ...(meta.article.image ? { image: meta.article.image.startsWith('http') ? meta.article.image : `${origin}${meta.article.image}` } : {}),
    });
  } else {
    const resolvedType = meta.schemaType || 'WebPage';
    graphs.push({
      '@context': 'https://schema.org',
      '@type': resolvedType,
      name: meta.title.split('–')[0].split('|')[0].trim(),
      url: fullUrl,
      description: meta.description,
      ...(resolvedType === 'WebApplication'
        ? {
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'All',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          }
        : {}),
    });
  }

  if (meta.breadcrumbs && meta.breadcrumbs.length > 0) {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: meta.breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: `${origin}${crumb.path}`,
      })),
    });
  }

  if (meta.faqs && meta.faqs.length > 0) {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: meta.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  graphs.forEach((payload) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-nirmaan-ld', 'true');
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
  });
}
