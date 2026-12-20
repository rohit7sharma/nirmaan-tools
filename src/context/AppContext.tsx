import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  serverTimestamp,
  query,
  limit,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAP_ADMIN_EMAIL,
  testFirestoreConnection,
} from '../lib/firebase';
import { CATEGORIES, TOOLS, type CategoryDefinition, type ToolDefinition } from '../data/catalog';
import { INITIAL_BLOG_POSTS, type BlogArticle } from '../data/blogSeed';

export interface SiteSettings {
  siteName: string;
  tagline: string;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  canonicalBaseUrl: string;
  contactEmail: string;
  adsenseClientId: string;
  adsEnabled: boolean;
  showAdPlaceholders: boolean;
  premiumNoticeEnabled: boolean;
}

export interface ToolOverrideRecord {
  slug: string;
  name: string;
  category: string;
  shortDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
  enabled: boolean;
  popular?: boolean;
  trending?: boolean;
  recentlyAdded?: boolean;
  custom?: boolean;
}

export interface AdPlacementRecord {
  slotKey: 'header' | 'sidebar' | 'in-content' | 'footer';
  label: string;
  adUnitId: string;
  format: 'auto' | 'horizontal' | 'rectangle' | 'vertical';
  enabled: boolean;
}

export interface ToolStatRecord {
  slug: string;
  views: number;
  runs: number;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'Nirmaan Tools',
  tagline: 'Free Online Tools for Everyday Work',
  defaultMetaTitle: 'Nirmaan Tools – 100 Free Online Tools for Everyday Work',
  defaultMetaDescription:
    '100 free, privacy-first online tools for PDF, images, QR codes, calculators, unit converters, text, developer/SEO, spreadsheets, and ZIP files. No sign-up required.',
  canonicalBaseUrl: '',
  contactEmail: 'support@nirmaantools.app',
  adsenseClientId: import.meta.env.VITE_ADSENSE_CLIENT_ID || '',
  adsEnabled: true,
  showAdPlaceholders: false,
  premiumNoticeEnabled: false,
};

export const DEFAULT_AD_PLACEMENTS: AdPlacementRecord[] = [
  { slotKey: 'header', label: 'Header Display Banner', adUnitId: '', format: 'horizontal', enabled: true },
  { slotKey: 'sidebar', label: 'Tool Sidebar Unit', adUnitId: '', format: 'vertical', enabled: true },
  { slotKey: 'in-content', label: 'In-Content Responsive Ad', adUnitId: '', format: 'auto', enabled: true },
  { slotKey: 'footer', label: 'Footer Display Banner', adUnitId: '', format: 'horizontal', enabled: true },
];

interface AppContextValue {
  path: string;
  navigate: (to: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  settings: SiteSettings;
  categories: CategoryDefinition[];
  tools: ToolDefinition[];
  allToolOverrides: Record<string, ToolOverrideRecord>;
  blogPosts: BlogArticle[];
  adPlacements: AdPlacementRecord[];
  toolStats: Record<string, ToolStatRecord>;
  refreshCmsData: () => Promise<void>;
  trackPageView: (routePath: string) => void;
  trackToolRun: (slug: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('nirmaan-theme') || localStorage.getItem('toolverse-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [toolOverrides, setToolOverrides] = useState<Record<string, ToolOverrideRecord>>({});
  const [customCategories, setCustomCategories] = useState<CategoryDefinition[]>([]);
  const [remoteBlogPosts, setRemoteBlogPosts] = useState<BlogArticle[] | null>(null);
  const [adPlacements, setAdPlacements] = useState<AdPlacementRecord[]>(DEFAULT_AD_PLACEMENTS);
  const [toolStats, setToolStats] = useState<Record<string, ToolStatRecord>>({});

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('nirmaan-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // SPA navigation
  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setPath(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Connection check on mount
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Auth listener + Admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      const isBootstrap =
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
      if (isBootstrap) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }
      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const refreshCmsData = useCallback(async () => {
    try {
      // Settings
      const settingsSnap = await getDoc(doc(db, 'siteSettings', 'global'));
      if (settingsSnap.exists()) {
        const d = settingsSnap.data();
        setSettings({
          siteName: d.siteName || DEFAULT_SITE_SETTINGS.siteName,
          tagline: d.tagline || DEFAULT_SITE_SETTINGS.tagline,
          defaultMetaTitle: d.defaultMetaTitle || DEFAULT_SITE_SETTINGS.defaultMetaTitle,
          defaultMetaDescription: d.defaultMetaDescription || DEFAULT_SITE_SETTINGS.defaultMetaDescription,
          canonicalBaseUrl: d.canonicalBaseUrl || '',
          contactEmail: d.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail,
          adsenseClientId: d.adsenseClientId || DEFAULT_SITE_SETTINGS.adsenseClientId,
          adsEnabled: typeof d.adsEnabled === 'boolean' ? d.adsEnabled : true,
          showAdPlaceholders: Boolean(d.showAdPlaceholders),
          premiumNoticeEnabled: false,
        });
      }
    } catch {
      // Keep default settings if unseeded
    }

    try {
      const ovQuery = isAdmin
        ? query(collection(db, 'toolOverrides'), limit(150))
        : query(collection(db, 'toolOverrides'), where('enabled', '==', true), limit(150));
      const ovSnap = await getDocs(ovQuery);
      const map: Record<string, ToolOverrideRecord> = {};
      ovSnap.forEach((docSnap) => {
        const d = docSnap.data();
        map[docSnap.id] = {
          slug: d.slug,
          name: d.name,
          category: d.category,
          shortDescription: d.shortDescription,
          seoTitle: d.seoTitle,
          seoDescription: d.seoDescription,
          enabled: d.enabled !== false,
          popular: d.popular,
          trending: d.trending,
          recentlyAdded: d.recentlyAdded,
          custom: d.custom,
        };
      });
      setToolOverrides(map);
    } catch {
      // Ignore unseeded
    }

    try {
      const catQuery = isAdmin
        ? query(collection(db, 'customCategories'), limit(30))
        : query(collection(db, 'customCategories'), where('enabled', '==', true), limit(30));
      const catSnap = await getDocs(catQuery);
      const extras: CategoryDefinition[] = [];
      catSnap.forEach((docSnap) => {
        const d = docSnap.data();
        extras.push({
          slug: d.slug,
          name: d.name,
          shortName: d.name.split(' ')[0],
          description: d.description || '',
          iconName: 'Folder',
          accent: 'blue',
          seoTitle: d.seoTitle || `${d.name} | Nirmaan Tools`,
          seoDescription: d.seoDescription || d.description || '',
        });
      });
      setCustomCategories(extras);
    } catch {
      // Ignore unseeded
    }

    try {
      const blogQuery = isAdmin
        ? query(collection(db, 'blogPosts'), limit(50))
        : query(collection(db, 'blogPosts'), where('published', '==', true), limit(50));
      const blogSnap = await getDocs(blogQuery);
      if (!blogSnap.empty) {
        const list: BlogArticle[] = [];
        blogSnap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            slug: d.slug,
            title: d.title,
            excerpt: d.excerpt,
            content: d.content,
            category: d.category || 'Guides',
            author: d.author || 'Nirmaan Tools Editorial',
            readTime: d.readTime || '4 min read',
            publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : new Date().toISOString().slice(0, 10),
            imageUrl: d.imageUrl || '/src/assets/images/blog_pdf_workflow_1797797465290.jpg',
            seoTitle: d.seoTitle || `${d.title} | Nirmaan Tools`,
            seoDescription: d.seoDescription || d.excerpt,
            published: Boolean(d.published),
          });
        });
        setRemoteBlogPosts(list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)));
      }
    } catch {
      // Fall back to curated seed articles
    }

    try {
      const adSnap = await getDocs(query(collection(db, 'adPlacements'), limit(10)));
      if (!adSnap.empty) {
        const map = new Map<string, AdPlacementRecord>();
        DEFAULT_AD_PLACEMENTS.forEach((p) => map.set(p.slotKey, p));
        adSnap.forEach((docSnap) => {
          const d = docSnap.data();
          if (['header', 'sidebar', 'in-content', 'footer'].includes(d.slotKey)) {
            map.set(d.slotKey, {
              slotKey: d.slotKey,
              label: d.label || d.slotKey,
              adUnitId: d.adUnitId || '',
              format: d.format || 'auto',
              enabled: Boolean(d.enabled),
            });
          }
        });
        setAdPlacements(Array.from(map.values()));
      }
    } catch {
      // Keep default placements
    }

    try {
      const statsSnap = await getDocs(query(collection(db, 'toolStats'), limit(100)));
      const map: Record<string, ToolStatRecord> = {};
      statsSnap.forEach((docSnap) => {
        const d = docSnap.data();
        map[docSnap.id] = {
          slug: docSnap.id,
          views: Number(d.views || 0),
          runs: Number(d.runs || 0),
        };
      });
      setToolStats(map);
    } catch {
      // Ignore if empty
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady) {
      void refreshCmsData();
    }
  }, [authReady, refreshCmsData]);

  // Merge built-in tools with Admin Firestore overrides
  const mergedTools = useMemo(() => {
    return TOOLS.map((t) => {
      const ov = toolOverrides[t.slug];
      if (!ov) return t;
      return {
        ...t,
        name: ov.name || t.name,
        shortDescription: ov.shortDescription || t.shortDescription,
        seoTitle: ov.seoTitle || t.seoTitle,
        seoDescription: ov.seoDescription || t.seoDescription,
        popular: typeof ov.popular === 'boolean' ? ov.popular : t.popular,
        trending: typeof ov.trending === 'boolean' ? ov.trending : t.trending,
        recentlyAdded: typeof ov.recentlyAdded === 'boolean' ? ov.recentlyAdded : t.recentlyAdded,
      };
    }).filter((t) => {
      const ov = toolOverrides[t.slug];
      return ov ? ov.enabled !== false : true;
    });
  }, [toolOverrides]);

  const mergedCategories = useMemo(() => {
    const map = new Map<string, CategoryDefinition>();
    CATEGORIES.forEach((c) => map.set(c.slug, c));
    customCategories.forEach((c) => {
      const existing = map.get(c.slug);
      map.set(c.slug, existing ? { ...existing, name: c.name, description: c.description || existing.description, seoTitle: c.seoTitle, seoDescription: c.seoDescription } : c);
    });
    return Array.from(map.values());
  }, [customCategories]);

  const mergedBlogPosts = useMemo(() => {
    if (remoteBlogPosts && remoteBlogPosts.length > 0) return remoteBlogPosts;
    return INITIAL_BLOG_POSTS;
  }, [remoteBlogPosts]);

  // Lightweight privacy-respecting page view tracker (strictly bounded +1)
  const trackPageView = useCallback((routePath: string) => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const sessionKey = `tv-pv-${todayKey}-${routePath}`;
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, '1');

      const visitorKey = `tv-uv-${todayKey}`;
      const isNewVisitorToday = !localStorage.getItem(visitorKey);
      if (isNewVisitorToday) localStorage.setItem(visitorKey, '1');

      // Update local daily analytics buffer only if signed in or attempt Firestore daily counter
      const dailyRef = doc(db, 'analyticsDaily', todayKey);
      if (isAdmin) {
        void getDoc(dailyRef).then((snap) => {
          if (!snap.exists()) {
            return setDoc(dailyRef, {
              date: todayKey,
              pageViews: 1,
              toolRuns: 0,
              uniqueVisitors: isNewVisitorToday ? 1 : 0,
              updatedAt: serverTimestamp(),
            });
          }
          const d = snap.data();
          return setDoc(
            dailyRef,
            {
              date: todayKey,
              pageViews: Number(d.pageViews || 0) + 1,
              toolRuns: Number(d.toolRuns || 0),
              uniqueVisitors: Number(d.uniqueVisitors || 0) + (isNewVisitorToday ? 1 : 0),
              updatedAt: serverTimestamp(),
            },
            { merge: false }
          );
        }).catch(() => {});
      }

      if (routePath.startsWith('/tool/')) {
        const slug = routePath.replace('/tool/', '').split('/')[0];
        if (/^[a-z0-9-]+$/.test(slug)) {
          const statRef = doc(db, 'toolStats', slug);
          void getDoc(statRef).then((snap) => {
            const views = snap.exists() ? Number(snap.data().views || 0) + 1 : 1;
            const runs = snap.exists() ? Number(snap.data().runs || 0) : 0;
            return setDoc(statRef, {
              slug,
              views,
              runs,
              updatedAt: serverTimestamp(),
            });
          }).catch(() => {});
        }
      }
    } catch {
      // Ignore analytics failures completely so UX is never disrupted
    }
  }, [isAdmin]);

  const trackToolRun = useCallback((slug: string) => {
    try {
      if (!/^[a-z0-9-]+$/.test(slug)) return;
      const statRef = doc(db, 'toolStats', slug);
      setToolStats((prev) => ({
        ...prev,
        [slug]: { slug, views: prev[slug]?.views || 0, runs: (prev[slug]?.runs || 0) + 1 },
      }));
      void getDoc(statRef).then((snap) => {
        const views = snap.exists() ? Number(snap.data().views || 0) : 0;
        const runs = snap.exists() ? Number(snap.data().runs || 0) + 1 : 1;
        return setDoc(statRef, {
          slug,
          views,
          runs,
          updatedAt: serverTimestamp(),
        });
      }).catch(() => {});

      if (isAdmin) {
        const todayKey = new Date().toISOString().slice(0, 10);
        const dailyRef = doc(db, 'analyticsDaily', todayKey);
        void getDoc(dailyRef).then((snap) => {
          if (!snap.exists()) {
            return setDoc(dailyRef, {
              date: todayKey,
              pageViews: 1,
              toolRuns: 1,
              uniqueVisitors: 1,
              updatedAt: serverTimestamp(),
            });
          }
          const d = snap.data();
          return setDoc(dailyRef, {
            date: todayKey,
            pageViews: Number(d.pageViews || 0),
            toolRuns: Number(d.toolRuns || 0) + 1,
            uniqueVisitors: Number(d.uniqueVisitors || 0),
            updatedAt: serverTimestamp(),
          });
        }).catch(() => {});
      }
    } catch {
      // Non-fatal
    }
  }, [isAdmin]);

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value: AppContextValue = {
    path,
    navigate,
    theme,
    toggleTheme,
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    logout,
    settings,
    categories: mergedCategories,
    tools: mergedTools,
    allToolOverrides: toolOverrides,
    blogPosts: mergedBlogPosts,
    adPlacements,
    toolStats,
    refreshCmsData,
    trackPageView,
    trackToolRun,
    searchQuery,
    setSearchQuery,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
