import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  LayoutDashboard,
  Wrench,
  FolderKanban,
  FileText,
  Megaphone,
  Inbox,
  Settings,
  LogOut,
  ShieldCheck,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, BOOTSTRAP_ADMIN_EMAIL } from '../lib/firebase';
import { useApp, DEFAULT_AD_PLACEMENTS, type AdPlacementRecord, type SiteSettings } from '../context/AppContext';
import { CATEGORIES, TOOLS, type ToolDefinition } from '../data/catalog';
import { INITIAL_BLOG_POSTS } from '../data/blogSeed';
import { applySeoMeta } from '../lib/seo';
import { ADSTERRA_CONFIG } from '../config/adsterra';
import {
  SOCIAL_BAR_DISMISSED_KEY,
  SOCIAL_BAR_STATE_EVENT,
  dismissSocialBar,
  isSocialBarDismissed,
  resetSocialBarDismissed,
} from '../lib/adsterra';

import { LAUNCH_CHECKLIST_ITEMS } from '../data/launchChecklist';

type AdminTab = 'analytics' | 'tools' | 'categories' | 'blog' | 'ads' | 'messages' | 'launch' | 'settings';

interface DailyRow {
  date: string;
  pageViews: number;
  toolRuns: number;
  uniqueVisitors: number;
}

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  createdAt?: string;
}

export const AdminPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    logout,
    settings,
    adPlacements,
    toolStats,
    allToolOverrides,
    refreshCmsData,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Analytics & inbox state
  const [dailyRows, setDailyRows] = useState<DailyRow[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);

  // Tool editor state
  const [editingToolSlug, setEditingToolSlug] = useState<string>(TOOLS[0].slug);
  const [toolForm, setToolForm] = useState({
    name: '',
    category: 'pdf-tools',
    shortDescription: '',
    seoTitle: '',
    seoDescription: '',
    enabled: true,
    popular: false,
    trending: false,
    recentlyAdded: false,
  });

  // Category editor state
  const [catSlug, setCatSlug] = useState<string>(CATEGORIES[0].slug);
  const [catForm, setCatForm] = useState({
    name: CATEGORIES[0].name,
    description: CATEGORIES[0].description,
    seoTitle: CATEGORIES[0].seoTitle,
    seoDescription: CATEGORIES[0].seoDescription,
    enabled: true,
  });

  // Blog editor state
  const [blogForm, setBlogForm] = useState({
    slug: '',
    title: '',
    category: 'Guides',
    author: 'Nirmaan Tools Editorial',
    readTime: '5 min read',
    excerpt: '',
    content: '',
    seoTitle: '',
    seoDescription: '',
    imageUrl: '/src/assets/images/blog_pdf_workflow_1797797465290.jpg',
    published: true,
  });
  const [remotePosts, setRemotePosts] = useState<{ id: string; title: string; slug: string; category: string; published: boolean; excerpt: string; content: string; seoTitle: string; seoDescription: string; readTime: string; author: string; imageUrl: string }[]>([]);

  // Ads state
  const [adDraft, setAdDraft] = useState<AdPlacementRecord[]>(DEFAULT_AD_PLACEMENTS);

  // Site settings state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [socialBarDismissed, setSocialBarDismissed] = useState<boolean>(() => isSocialBarDismissed());

  useEffect(() => {
    const sync = () => setSocialBarDismissed(isSocialBarDismissed());
    const onStorage = (e: StorageEvent) => {
      if (e.key === SOCIAL_BAR_DISMISSED_KEY || e.key === null) sync();
    };
    window.addEventListener(SOCIAL_BAR_STATE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SOCIAL_BAR_STATE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    applySeoMeta({
      title: 'Admin Dashboard | Nirmaan Tools',
      description: 'Manage Nirmaan Tools catalog, categories, SEO metadata, blog articles, ad placements, analytics, and settings.',
      canonicalPath: '/admin',
      robots: 'noindex, nofollow',
      schemaType: 'none',
    });
  }, []);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    setAdDraft(adPlacements.length > 0 ? adPlacements : DEFAULT_AD_PLACEMENTS);
  }, [adPlacements]);

  useEffect(() => {
    const base = TOOLS.find((t) => t.slug === editingToolSlug);
    const ov = allToolOverrides[editingToolSlug];
    if (base) {
      setToolForm({
        name: ov?.name || base.name,
        category: ov?.category || base.category,
        shortDescription: ov?.shortDescription || base.shortDescription,
        seoTitle: ov?.seoTitle || base.seoTitle,
        seoDescription: ov?.seoDescription || base.seoDescription,
        enabled: ov ? ov.enabled !== false : true,
        popular: typeof ov?.popular === 'boolean' ? ov.popular : Boolean(base.popular),
        trending: typeof ov?.trending === 'boolean' ? ov.trending : Boolean(base.trending),
        recentlyAdded: typeof ov?.recentlyAdded === 'boolean' ? ov.recentlyAdded : Boolean(base.recentlyAdded),
      });
    }
  }, [editingToolSlug, allToolOverrides]);

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    try {
      const dSnap = await getDocs(query(collection(db, 'analyticsDaily'), limit(30)));
      const dRows: DailyRow[] = [];
      dSnap.forEach((docSnap) => {
        const d = docSnap.data();
        dRows.push({
          date: d.date || docSnap.id,
          pageViews: Number(d.pageViews || 0),
          toolRuns: Number(d.toolRuns || 0),
          uniqueVisitors: Number(d.uniqueVisitors || 0),
        });
      });
      setDailyRows(dRows.sort((a, b) => a.date.localeCompare(b.date)));
    } catch {
      setDailyRows([]);
    }

    try {
      const mSnap = await getDocs(query(collection(db, 'contactMessages'), limit(50)));
      const list: ContactMsg[] = [];
      mSnap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          name: d.name || '',
          email: d.email || '',
          subject: d.subject || '',
          message: d.message || '',
          status: d.status === 'resolved' ? 'resolved' : 'new',
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString().slice(0, 10) : '',
        });
      });
      setMessages(list);
    } catch {
      setMessages([]);
    }

    try {
      const bSnap = await getDocs(query(collection(db, 'blogPosts'), limit(50)));
      const posts: typeof remotePosts = [];
      bSnap.forEach((docSnap) => {
        const d = docSnap.data();
        posts.push({
          id: docSnap.id,
          slug: d.slug,
          title: d.title,
          category: d.category || 'Guides',
          published: Boolean(d.published),
          excerpt: d.excerpt || '',
          content: d.content || '',
          seoTitle: d.seoTitle || '',
          seoDescription: d.seoDescription || '',
          readTime: d.readTime || '4 min read',
          author: d.author || 'Nirmaan Tools Editorial',
          imageUrl: d.imageUrl || '/src/assets/images/blog_pdf_workflow_1797797465290.jpg',
        });
      });
      setRemotePosts(posts);
    } catch {
      setRemotePosts([]);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminRecords();
    }
  }, [isAdmin]);

  const flash = (msg: string) => {
    setError(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const totalViews = useMemo(() => dailyRows.reduce((s, r) => s + r.pageViews, 0), [dailyRows]);
  const totalRuns = useMemo(() => Object.values(toolStats).reduce((s, r) => s + r.runs, 0), [toolStats]);
  const totalVisitors = useMemo(() => dailyRows.reduce((s, r) => s + r.uniqueVisitors, 0), [dailyRows]);

  const topTools = useMemo(() => {
    return Object.values(toolStats)
      .sort((a, b) => b.runs + b.views - (a.runs + a.views))
      .slice(0, 10)
      .map((s) => ({
        ...s,
        name: TOOLS.find((t: ToolDefinition) => t.slug === s.slug)?.name || s.slug,
      }));
  }, [toolStats]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Admin Sign In</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Sign in with your authorized Google account to manage tools, SEO metadata, blog articles, ads, and analytics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loginWithGoogle().catch((e) => setError(e instanceof Error ? e.message : 'Sign-in failed'))}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            Continue with Google
          </button>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Access Restricted</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Signed in as <strong>{user.email}</strong>. Only authorized Nirmaan Tools administrators ({BOOTSTRAP_ADMIN_EMAIL} or accounts added to the admins collection) can access this console.
          </p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => navigate('/')} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
              Back Home
            </button>
            <button type="button" onClick={() => void logout()} className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const saveToolOverride = async () => {
    setSaving(true);
    setError(null);
    try {
      await setDoc(doc(db, 'toolOverrides', editingToolSlug), {
        slug: editingToolSlug,
        name: toolForm.name.trim().slice(0, 100),
        category: toolForm.category,
        shortDescription: toolForm.shortDescription.trim().slice(0, 240),
        seoTitle: toolForm.seoTitle.trim().slice(0, 120),
        seoDescription: toolForm.seoDescription.trim().slice(0, 260),
        enabled: toolForm.enabled,
        popular: toolForm.popular,
        trending: toolForm.trending,
        recentlyAdded: toolForm.recentlyAdded,
        updatedAt: serverTimestamp(),
      });
      await refreshCmsData();
      flash(`Saved changes for ${editingToolSlug}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save tool.');
      handleFirestoreError(e, OperationType.WRITE, `toolOverrides/${editingToolSlug}`);
    } finally {
      setSaving(false);
    }
  };

  const resetToolOverride = async () => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'toolOverrides', editingToolSlug));
      await refreshCmsData();
      flash(`Reset ${editingToolSlug} to defaults.`);
    } catch {
      setError('No custom override exists for this tool yet.');
    } finally {
      setSaving(false);
    }
  };

  const saveCategory = async () => {
    const cleanSlug = catSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!cleanSlug) return;
    setSaving(true);
    setError(null);
    try {
      await setDoc(doc(db, 'customCategories', cleanSlug), {
        slug: cleanSlug,
        name: catForm.name.trim().slice(0, 80),
        description: catForm.description.trim().slice(0, 240),
        seoTitle: catForm.seoTitle.trim().slice(0, 120),
        seoDescription: catForm.seoDescription.trim().slice(0, 260),
        enabled: catForm.enabled,
        updatedAt: serverTimestamp(),
      });
      await refreshCmsData();
      flash(`Saved category "${catForm.name}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const saveBlogPost = async () => {
    const cleanSlug = blogForm.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!cleanSlug || !blogForm.title.trim()) {
      setError('Blog slug and title are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await setDoc(doc(db, 'blogPosts', cleanSlug), {
        slug: cleanSlug,
        title: blogForm.title.trim().slice(0, 160),
        excerpt: blogForm.excerpt.trim().slice(0, 360),
        content: blogForm.content.slice(0, 20000),
        category: blogForm.category.trim().slice(0, 60),
        author: blogForm.author.trim().slice(0, 80),
        readTime: blogForm.readTime.trim().slice(0, 32),
        imageUrl: blogForm.imageUrl.trim().slice(0, 300),
        seoTitle: (blogForm.seoTitle || blogForm.title).trim().slice(0, 120),
        seoDescription: (blogForm.seoDescription || blogForm.excerpt).trim().slice(0, 260),
        published: blogForm.published,
        publishedAt: new Date().toISOString().slice(0, 10),
        updatedAt: serverTimestamp(),
      });
      await loadAdminRecords();
      await refreshCmsData();
      flash(`Published/saved blog article "${blogForm.title}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save article.');
    } finally {
      setSaving(false);
    }
  };

  const deleteBlogPost = async (slugId: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'blogPosts', slugId));
      await loadAdminRecords();
      await refreshCmsData();
      flash(`Deleted article "${slugId}".`);
    } catch {
      setError('Failed to delete article.');
    } finally {
      setSaving(false);
    }
  };

  const seedInitialBlog = async () => {
    setSaving(true);
    try {
      for (const p of INITIAL_BLOG_POSTS) {
        await setDoc(doc(db, 'blogPosts', p.slug), {
          ...p,
          updatedAt: serverTimestamp(),
        });
      }
      await loadAdminRecords();
      await refreshCmsData();
      flash('Imported starter blog articles into Firestore.');
    } catch {
      setError('Could not import starter articles.');
    } finally {
      setSaving(false);
    }
  };

  const saveAdPlacements = async () => {
    setSaving(true);
    setError(null);
    try {
      for (const p of adDraft) {
        await setDoc(doc(db, 'adPlacements', p.slotKey), {
          slotKey: p.slotKey,
          label: p.label.trim().slice(0, 80),
          adUnitId: p.adUnitId.trim().slice(0, 64),
          format: p.format,
          enabled: p.enabled,
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'siteSettings', 'global'), {
        ...settingsDraft,
        updatedAt: serverTimestamp(),
      });
      await refreshCmsData();
      flash('Saved AdSense & monetization settings.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save ad settings.');
    } finally {
      setSaving(false);
    }
  };

  const saveSiteSettings = async () => {
    setSaving(true);
    setError(null);
    try {
      await setDoc(doc(db, 'siteSettings', 'global'), {
        siteName: settingsDraft.siteName.trim().slice(0, 80),
        tagline: settingsDraft.tagline.trim().slice(0, 160),
        defaultMetaTitle: settingsDraft.defaultMetaTitle.trim().slice(0, 120),
        defaultMetaDescription: settingsDraft.defaultMetaDescription.trim().slice(0, 260),
        canonicalBaseUrl: settingsDraft.canonicalBaseUrl.trim().slice(0, 200),
        contactEmail: settingsDraft.contactEmail.trim().slice(0, 200),
        adsenseClientId: settingsDraft.adsenseClientId.trim().slice(0, 64),
        adsEnabled: settingsDraft.adsEnabled,
        showAdPlaceholders: settingsDraft.showAdPlaceholders,
        premiumNoticeEnabled: false,
        updatedAt: serverTimestamp(),
      });
      await refreshCmsData();
      flash('Website settings saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const toggleMessageStatus = async (m: ContactMsg) => {
    const nextStatus = m.status === 'new' ? 'resolved' : 'new';
    await updateDoc(doc(db, 'contactMessages', m.id), {
      name: m.name,
      email: m.email,
      subject: m.subject,
      message: m.message,
      status: nextStatus,
    });
    await loadAdminRecords();
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'analytics', label: 'Analytics', icon: LayoutDashboard },
    { id: 'tools', label: 'Tools & SEO', icon: Wrench },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'blog', label: 'Blog CMS', icon: FileText },
    { id: 'ads', label: 'Monetization', icon: Megaphone },
    { id: 'messages', label: `Inbox (${messages.filter((m) => m.status === 'new').length})`, icon: Inbox },
    { id: 'launch', label: 'Launch Checklist', icon: ClipboardCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Nirmaan Tools Admin
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Signed in as {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 mt-6 items-start">
        <aside className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors text-left ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <div className="min-w-0 space-y-6">
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Active Tools', value: TOOLS.length },
                  { label: 'Recorded Page Views', value: totalViews },
                  { label: 'Tool Runs Tracked', value: totalRuns },
                  { label: 'Unique Daily Visitors', value: totalVisitors },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 h-[300px]">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Daily Page Views & Tool Runs</h2>
                {dailyRows.length === 0 ? (
                  <div className="h-[220px] flex items-center justify-center text-sm text-slate-500">
                    Analytics populate automatically as visitors browse pages and execute tools.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="88%">
                    <BarChart data={dailyRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="pageViews" name="Page Views" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="toolRuns" name="Tool Runs" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
                  Top Used Tools
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-xs text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5 text-left">Tool</th>
                      <th className="px-5 py-2.5 text-right">Views</th>
                      <th className="px-5 py-2.5 text-right">Runs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {topTools.length === 0 ? (
                      <tr><td colSpan={3} className="px-5 py-6 text-center text-slate-500 text-xs">No tool usage recorded yet.</td></tr>
                    ) : (
                      topTools.map((t) => (
                        <tr key={t.slug}>
                          <td className="px-5 py-2.5 font-medium">{t.name}</td>
                          <td className="px-5 py-2.5 text-right font-mono tabular-nums">{t.views}</td>
                          <td className="px-5 py-2.5 text-right font-mono tabular-nums">{t.runs}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'tools' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Manage Tool & SEO Metadata</h2>
                <select
                  value={editingToolSlug}
                  onChange={(e) => setEditingToolSlug(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {TOOLS.map((t) => <option key={t.slug} value={t.slug}>{t.name} ({t.slug})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Display Name</span>
                  <input value={toolForm.name} onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Category</span>
                  <select value={toolForm.category} onChange={(e) => setToolForm({ ...toolForm, category: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
                    {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Short Description</span>
                <input value={toolForm.shortDescription} onChange={(e) => setToolForm({ ...toolForm, shortDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">SEO Meta Title</span>
                <input value={toolForm.seoTitle} onChange={(e) => setToolForm({ ...toolForm, seoTitle: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">SEO Meta Description</span>
                <textarea rows={2} value={toolForm.seoDescription} onChange={(e) => setToolForm({ ...toolForm, seoDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <div className="flex flex-wrap gap-5 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={toolForm.enabled} onChange={(e) => setToolForm({ ...toolForm, enabled: e.target.checked })} /> Enabled</label>
                <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={toolForm.popular} onChange={(e) => setToolForm({ ...toolForm, popular: e.target.checked })} /> Popular</label>
                <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={toolForm.trending} onChange={(e) => setToolForm({ ...toolForm, trending: e.target.checked })} /> Trending</label>
                <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={toolForm.recentlyAdded} onChange={(e) => setToolForm({ ...toolForm, recentlyAdded: e.target.checked })} /> Recently Added</label>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={saveToolOverride} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                  <Save className="w-4 h-4" /> Save Override
                </button>
                <button type="button" onClick={resetToolOverride} disabled={saving} className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
                  Reset to Default
                </button>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="text-lg font-bold">Manage Categories</h2>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => {
                      setCatSlug(c.slug);
                      setCatForm({
                        name: c.name,
                        description: c.description,
                        seoTitle: c.seoTitle,
                        seoDescription: c.seoDescription,
                        enabled: true,
                      });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${catSlug === c.slug ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Category Slug</span>
                  <input value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Category Name</span>
                  <input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Description</span>
                <textarea rows={2} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">SEO Title</span>
                <input value={catForm.seoTitle} onChange={(e) => setCatForm({ ...catForm, seoTitle: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">SEO Description</span>
                <input value={catForm.seoDescription} onChange={(e) => setCatForm({ ...catForm, seoDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <button type="button" onClick={saveCategory} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                <Save className="w-4 h-4" /> Save Category
              </button>
            </div>
          )}

          {tab === 'blog' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Write / Edit Blog Article</h2>
                  <button type="button" onClick={seedInitialBlog} disabled={saving} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    Import Starter Articles
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Slug</span>
                    <input value={blogForm.slug} onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value })} placeholder="my-seo-guide" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Title</span>
                    <input value={blogForm.title} onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Category</span>
                    <input value={blogForm.category} onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Read Time</span>
                    <input value={blogForm.readTime} onChange={(e) => setBlogForm({ ...blogForm, readTime: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                </div>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium">Excerpt</span>
                  <input value={blogForm.excerpt} onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium">Article Content (supports ## headings, - bullets, **bold**)</span>
                  <textarea rows={7} value={blogForm.content} onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                </label>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={blogForm.published} onChange={(e) => setBlogForm({ ...blogForm, published: e.target.checked })} />
                    Published
                  </label>
                  <button type="button" onClick={saveBlogPost} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                    <Plus className="w-4 h-4" /> Save Article
                  </button>
                </div>
              </div>

              {remotePosts.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
                  {remotePosts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                      <div>
                        <div className="font-semibold">{p.title}</div>
                        <div className="text-xs text-slate-500">{p.slug} · {p.published ? 'Published' : 'Draft'}</div>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setBlogForm({ ...p })} className="text-xs font-medium text-blue-600 hover:underline">Edit</button>
                        <button type="button" onClick={() => void deleteBlogPost(p.id)} className="text-red-600 p-1 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'ads' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold">Monetization & Google AdSense</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Prepare compliant display placements for Google AdSense. Network approval and ad earnings depend entirely on AdSense policy review and site traffic.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">AdSense Publisher Client ID</span>
                  <input value={settingsDraft.adsenseClientId} onChange={(e) => setSettingsDraft({ ...settingsDraft, adsenseClientId: e.target.value })} placeholder="ca-pub-0000000000000000" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                </label>
                <div className="flex flex-col justify-end gap-2 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={settingsDraft.adsEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, adsEnabled: e.target.checked })} />
                    Enable ad placements globally
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={settingsDraft.showAdPlaceholders} onChange={(e) => setSettingsDraft({ ...settingsDraft, showAdPlaceholders: e.target.checked })} />
                    Show reserved slot preview boxes
                  </label>
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                {adDraft.map((slot, idx) => (
                  <div key={slot.slotKey} className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center text-sm">
                    <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={slot.enabled}
                        onChange={(e) => {
                          const next = [...adDraft];
                          next[idx] = { ...slot, enabled: e.target.checked };
                          setAdDraft(next);
                        }}
                      />
                      {slot.label}
                    </label>
                    <input
                      value={slot.adUnitId}
                      placeholder="Ad Unit Slot ID"
                      onChange={(e) => {
                        const next = [...adDraft];
                        next[idx] = { ...slot, adUnitId: e.target.value };
                        setAdDraft(next);
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-xs"
                    />
                    <select
                      value={slot.format}
                      onChange={(e) => {
                        const next = [...adDraft];
                        next[idx] = { ...slot, format: e.target.value as AdPlacementRecord['format'] };
                        setAdDraft(next);
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                    >
                      <option value="auto">Auto responsive</option>
                      <option value="horizontal">Horizontal</option>
                      <option value="rectangle">Rectangle</option>
                      <option value="vertical">Vertical</option>
                    </select>
                  </div>
                ))}
              </div>
              <button type="button" onClick={saveAdPlacements} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                <Save className="w-4 h-4" /> Save Monetization Config
              </button>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div>
                  <h3 className="text-base font-bold">Adsterra Social Bar (Testing Control)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Zone ID {ADSTERRA_CONFIG.socialBar.zoneId} · Config status:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {ADSTERRA_CONFIG.enabled && ADSTERRA_CONFIG.socialBar.enabled ? 'Enabled' : 'Disabled in config'}
                    </span>
                    {' · '}This browser:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {socialBarDismissed ? 'Hidden (dismissed)' : 'Visible / Ready'}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      resetSocialBarDismissed();
                      setSocialBarDismissed(false);
                      flash('Social Bar dismissal cleared for this browser. It can display again.');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-semibold"
                  >
                    Show Social Bar again
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dismissSocialBar();
                      setSocialBarDismissed(true);
                      flash('Social Bar dismissed and hidden on this browser.');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    Dismiss on this browser
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'messages' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
                Visitor Inquiries ({messages.length})
              </div>
              {messages.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No contact submissions yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {messages.map((m) => (
                    <div key={m.id} className="p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold">{m.subject}</div>
                        <button
                          type="button"
                          onClick={() => void toggleMessageStatus(m)}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {m.status === 'new' ? 'Mark Resolved' : 'Reopen'}
                        </button>
                      </div>
                      <div className="text-xs text-slate-500">{m.name} ({m.email}) · {m.createdAt} · {m.status}</div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="text-lg font-bold">Website Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Site Name</span>
                  <input value={settingsDraft.siteName} onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Contact Email</span>
                  <input value={settingsDraft.contactEmail} onChange={(e) => setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Tagline</span>
                <input value={settingsDraft.tagline} onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Canonical Base URL (e.g. https://nirmaan-tools.nirmaan-tools.workers.dev)</span>
                <input value={settingsDraft.canonicalBaseUrl} onChange={(e) => setSettingsDraft({ ...settingsDraft, canonicalBaseUrl: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Default Meta Title</span>
                <input value={settingsDraft.defaultMetaTitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultMetaTitle: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Default Meta Description</span>
                <textarea rows={2} value={settingsDraft.defaultMetaDescription} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultMetaDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </label>
              <button type="button" onClick={saveSiteSettings} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                <Save className="w-4 h-4" /> Save Settings
              </button>
            </div>
          )}
          {tab === 'launch' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">19-Point Launch Readiness Checklist</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Verified local audit status for Nirmaan Tools.
                  {' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {LAUNCH_CHECKLIST_ITEMS.filter((i) => i.status === 'PASS').length} PASS
                  </strong>
                  {' · '}
                  <strong className="text-amber-700 dark:text-amber-400">
                    {LAUNCH_CHECKLIST_ITEMS.filter((i) => i.status === 'PARTIAL').length} PARTIAL
                  </strong>
                  {' · '}
                  <strong className="text-red-700 dark:text-red-400">
                    {LAUNCH_CHECKLIST_ITEMS.filter((i) => i.status === 'FAIL').length} FAIL
                  </strong>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                {LAUNCH_CHECKLIST_ITEMS.map((item) => (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">#{item.id}</span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.evidence}</p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">{item.fileRef}</p>
                      {item.manualNote && (
                        <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg px-2.5 py-1.5 mt-1.5">
                          Manual follow-up: {item.manualNote}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 self-start px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        item.status === 'PASS'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : item.status === 'PARTIAL'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
