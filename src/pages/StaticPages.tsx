import React, { useEffect, useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { applySeoMeta } from '../lib/seo';

export const AboutPage: React.FC = () => {
  const { tools, categories, settings } = useApp();
  useEffect(() => {
    applySeoMeta(
      {
        title: `About Us | ${settings.siteName}`,
        description: 'Learn how Nirmaan Tools delivers 100 free, privacy-first online utilities for PDFs, images, QR codes, calculators, converters, text, developer/SEO, and specialized files.',
        canonicalPath: '/about',
        schemaType: 'AboutPage',
      },
      settings.canonicalBaseUrl
    );
  }, [settings]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        About {settings.siteName}
      </h1>
      <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
        {settings.siteName} brings together {tools.length} everyday utilities across {categories.length} categories in a single fast, distraction-free web application — built so you never need to install bulky desktop converters or upload confidential files to unknown services.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">Browser-first privacy</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Our PDF, image, spreadsheet, OCR, calculator, and text tools run directly inside your browser using reliable open-source libraries. Your files stay on your device and are never uploaded to third-party processing servers on static hosting.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">Built for speed</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Every page is engineered for Core Web Vitals, clean semantic markup, keyboard accessibility, and responsive mobile-first layouts across phones, tablets, and desktops.
          </p>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-2">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">How we keep {settings.siteName} free</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          All {tools.length} utilities are available with no paid plans, subscriptions, or mandatory login. Ongoing hosting and tool maintenance may be supported by non-intrusive display advertising (such as Google AdSense when enabled). We review every guide and calculator formula for clarity and accuracy, and welcome corrections through our Contact page.
        </p>
      </div>
    </div>
  );
};

const CONTACT_COOLDOWN_KEY = 'nirmaan-contact-cooldown';
const CONTACT_COOLDOWN_MS = 60_000;
const MIN_FILL_TIME_MS = 2_000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const ContactPage: React.FC = () => {
  const { settings } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loadedAt] = useState<number>(() => Date.now());
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applySeoMeta(
      {
        title: `Contact Us | ${settings.siteName}`,
        description: 'Questions, bug reports, feature requests, or advertising inquiries — contact the Nirmaan Tools team.',
        canonicalPath: '/contact',
        schemaType: 'ContactPage',
      },
      settings.canonicalBaseUrl
    );
  }, [settings]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Silent honeypot drop for automated bots
    if (honeypot.trim().length > 0) {
      setSent(true);
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError('Please enter your name (2–100 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 200) {
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanSubject.length < 3 || cleanSubject.length > 160) {
      setError('Please enter a subject (3–160 characters).');
      return;
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 4000) {
      setError('Please enter a message between 10 and 4,000 characters.');
      return;
    }

    const linkMatches = cleanMessage.match(/https?:\/\/\S+/gi) || [];
    if (linkMatches.length > 5) {
      setError('Messages cannot contain more than 5 URLs.');
      return;
    }

    if (Date.now() - loadedAt < MIN_FILL_TIME_MS) {
      setError('Please take a moment to review your message before submitting.');
      return;
    }

    try {
      const lastSent = Number(localStorage.getItem(CONTACT_COOLDOWN_KEY) || '0');
      const remaining = Math.ceil((CONTACT_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
      if (lastSent > 0 && remaining > 0) {
        setError(`Please wait ${remaining}s before sending another message.`);
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    setSending(true);
    try {
      await addDoc(collection(db, 'contactMessages'), {
        name: cleanName.slice(0, 100),
        email: cleanEmail.slice(0, 200),
        subject: cleanSubject.slice(0, 160),
        message: cleanMessage.slice(0, 4000),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      try {
        localStorage.setItem(CONTACT_COOLDOWN_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
      setSent(true);
      setName(''); setEmail(''); setSubject(''); setMessage('');
    } catch {
      setError('Unable to send message right now. Please try again later.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Contact us
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
          Send feedback, report an issue, or suggest a new tool. Direct inquiries: {settings.contactEmail}
        </p>
      </div>

      {sent ? (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-6 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">Message received</h2>
            <p className="text-sm text-emerald-800 dark:text-emerald-300 mt-1">Thank you for contacting Nirmaan Tools. Our team will review your note shortly.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          {/* Honeypot anti-spam field hidden from humans and assistive tech */}
          <div aria-hidden="true" className="hidden">
            <label>
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Name</span>
              <input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Email</span>
              <input required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Subject</span>
            <input required minLength={3} maxLength={160} value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </label>
          <label className="block space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">Message</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{message.length}/4000</span>
            </div>
            <textarea required minLength={10} rows={5} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </label>
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <button type="submit" disabled={sending} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium">
            {sending && <Loader2 className="w-4 h-4 animate-spin" />}
            Send Message
          </button>
        </form>
      )}
    </div>
  );
};

export const LegalPage: React.FC<{ kind: 'privacy' | 'cookie' | 'terms' | 'disclaimer' }> = ({ kind }) => {
  const { settings, navigate } = useApp();
  const content = {
    privacy: {
      title: 'Privacy Policy',
      path: '/privacy-policy',
      description: 'Read how Nirmaan Tools protects your files with client-side processing, anonymous analytics, contact form handling, and Google AdSense privacy controls.',
      sections: [
        { h: 'Document & File Privacy', p: 'Nirmaan Tools processes PDFs, images, QR codes, spreadsheets, ZIP archives, developer snippets, and text locally inside your web browser. On our static Cloudflare Workers deployment, no backend server receives or stores the files you drop into our tools.' },
        { h: 'Information We Collect', p: 'All 100 tools are free with no user registration or payment collection. We record anonymous aggregate usage counters (page views and tool runs) without personally identifiable information. If you submit the Contact Us form, your name, email, and message are stored securely in Firebase Firestore solely to respond to your inquiry.' },
        { h: 'Third-Party Advertising (Google AdSense & Adsterra)', p: 'Nirmaan Tools may display ads served by Google AdSense, Adsterra, or other third-party ad vendors when configured. These advertising partners may use cookies (including the DoubleClick cookie for Google) or similar technologies to serve and measure ads in accordance with their own privacy policies. Visitors may opt out of personalized advertising by visiting Google Ad Settings (https://adssettings.google.com/) and can review applicable rights under GDPR, UK GDPR, and CCPA.' },
        { h: 'Contact & Privacy Requests', p: `For questions about this policy or requests to delete a submitted contact inquiry, email ${settings.contactEmail} or use our Contact Us form.` },
      ],
    },
    cookie: {
      title: 'Cookie Policy',
      path: '/cookie-policy',
      description: 'Learn how Nirmaan Tools uses essential browser local storage, consent-gated Adsterra display advertising scripts, and how to manage your preferences anytime.',
      sections: [
        { h: 'Essential Local Storage', p: 'Nirmaan Tools stores essential browser preferences locally so core features work properly: light/dark theme (nirmaan-theme), cookie consent choice (nirmaan-cookie-consent), Social Bar dismissal state (nirmaan-social-bar-dismissed), contact form cooldown (nirmaan-contact-cooldown), and anonymous daily session flags. Essential storage is used regardless of your advertising choice.' },
        { h: 'Consent-Gated Advertising Scripts', p: 'Display advertising scripts (Adsterra Native Banner, 300x250 Banner, 320x50 Mobile Banner, and Social Bar) do not load for first-time visitors or when Essential Only is selected. Choosing Accept All permits these configured advertising scripts to load and potentially set partner cookies or measure ad performance. Google AdSense scripts are not currently active unless separately configured.' },
        { h: 'Changing or Withdrawing Consent', p: 'You can switch between Essential Only and Accept All at any time using Cookie Settings in the footer. Switching from Accept All to Essential Only immediately stops future ad loading and removes active Adsterra scripts, containers, iframes, and overlays from the current page where browser permissions allow. Reloading the page guarantees full cleanup of any third-party script already executed in memory.' },
        { h: 'Browser Controls', p: 'You can also inspect, block, or clear cookies and local storage at any time inside your browser settings or opt out of personalized Google advertising at https://adssettings.google.com/. All 100 tools remain completely functional even with advertising cookies and scripts blocked.' },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      path: '/terms',
      description: 'Review the free-use Terms & Conditions for Nirmaan Tools, covering acceptable use, authorized PDF unlocking, intellectual property, and service limits.',
      sections: [
        { h: 'Free Service & Acceptable Use', p: 'All 100 utilities on Nirmaan Tools are provided free of charge for lawful purposes with no mandatory login or subscription. The Unlock PDF tool may only be used on documents you own or are explicitly authorized to decrypt using the valid document password.' },
        { h: 'Intellectual Property', p: 'You retain full ownership of all documents, images, spreadsheets, and text you process through Nirmaan Tools. We claim no rights over your content.' },
        { h: 'Service Availability', p: 'Tools are provided on an "as-is" and "as-available" basis without warranties of uninterrupted availability. Always keep original backups of important files before transforming them.' },
      ],
    },
    disclaimer: {
      title: 'Disclaimer',
      path: '/disclaimer',
      description: 'Important disclaimer for Nirmaan Tools financial, tax, and health calculators, general utility outputs, external links, and display advertising disclosures.',
      sections: [
        { h: 'Financial, Health & Tax Calculators', p: 'Outputs from the EMI, Loan, GST, Salary, Profit & Loss, Compound Interest, SIP, BMI, and Discount calculators are provided for informational estimation only and do not constitute legal, medical, tax, accounting, or financial advice.' },
        { h: 'Advertising & External Links Disclosure', p: 'Display advertisement placements may fund free hosting and maintenance across all 100 utilities. Nirmaan Tools makes no guarantees regarding third-party offers, linked external websites, or ad network approval and earnings.' },
      ],
    },
  }[kind];

  useEffect(() => {
    applySeoMeta(
      {
        title: `${content.title} | ${settings.siteName}`,
        description: content.description,
        canonicalPath: content.path,
        schemaType: 'WebPage',
      },
      settings.canonicalBaseUrl
    );
  }, [content.description, content.path, content.title, settings]);

  const relatedLinks = [
    { label: 'Privacy Policy', path: '/privacy-policy' },
    { label: 'Cookie Policy', path: '/cookie-policy' },
    { label: 'Terms & Conditions', path: '/terms' },
    { label: 'Disclaimer', path: '/disclaimer' },
    { label: 'Contact Us', path: '/contact' },
  ].filter((l) => l.path !== content.path);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {content.title}
      </h1>
      <p className="text-xs text-slate-500 dark:text-slate-400">Last updated: December 21, 2026</p>
      <div className="space-y-6 pt-2">
        {content.sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{s.h}</h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">{s.p}</p>
          </section>
        ))}
      </div>
      <nav aria-label="Related policies" className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-x-5 gap-y-2 text-xs">
        {relatedLinks.map((link) => (
          <a
            key={link.path}
            href={link.path}
            onClick={(e) => {
              e.preventDefault();
              navigate(link.path);
            }}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </div>
  );
};
