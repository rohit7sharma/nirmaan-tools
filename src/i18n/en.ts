// Default English dictionary structured so additional locales (hi, es, fr, etc.) can be added later.
export type LocaleCode = 'en';

export const en = {
  brand: 'Nirmaan Tools',
  tagline: 'Free Online Tools for Everyday Work',
  nav: {
    allTools: 'All Tools',
    categories: 'Categories',
    pdf: 'PDF Tools',
    image: 'Image Tools',
    about: 'About',
    contact: 'Contact',
  },
  hero: {
    headline: '100 free online tools for everyday work.',
    subhead:
      'Convert PDFs, edit images, generate QR codes, calculate finances, convert units, inspect data, and optimize SEO right inside your browser. No login, no subscriptions, no paid tiers.',
    searchPlaceholder: 'Search 100 free tools (e.g. Merge PDF, QR Code, EMI, JSON)...',
    findButton: 'Search',
  },
  trust: {
    privacyTitle: 'Local browser processing',
    privacyDesc: 'Files stay on your device whenever supported — never stored or sold.',
    freeTitle: 'Free forever, no sign-up',
    freeDesc: 'No subscriptions, paywalls, or accounts. Supported strictly by display ads.',
    mobileTitle: 'Fast on every screen',
    mobileDesc: 'Lightweight code-split pages tuned for Android, iPhone, tablet, and desktop.',
  },
  sections: {
    categoriesTitle: 'Browse 8 tool categories',
    categoriesSub: 'Every tool has its own dedicated URL, instructions, FAQs, and real working engine.',
    popularTitle: 'Popular tools',
    recentTitle: 'Recently added',
    howToTitle: 'How to use',
    faqTitle: 'Frequently asked questions',
    relatedTitle: 'Related tools',
  },
  footer: {
    disclaimer: 'All 100 utilities are free to use without registration. Files processed in the browser never leave your device.',
  },
};

export const LOCALES: Record<LocaleCode, typeof en> = { en };
export const DEFAULT_LOCALE: LocaleCode = 'en';
