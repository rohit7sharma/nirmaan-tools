export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  readTime: string;
  publishedAt: string;
  imageUrl: string;
  seoTitle: string;
  seoDescription: string;
  content: string;
  published: boolean;
}

export const INITIAL_BLOG_POSTS: BlogArticle[] = [
  {
    slug: 'compress-pdf-without-losing-readability',
    title: 'How to Compress Large PDF Files Without Losing Readability',
    excerpt: 'Practical resolution and quality benchmarks for shrinking scanned contracts, slide decks, and portfolios before emailing them.',
    category: 'PDF Workflows',
    author: 'Nirmaan Tools Editorial',
    readTime: '5 min read',
    publishedAt: '2026-12-10',
    imageUrl: '/src/assets/images/blog_pdf_workflow_1797797465290.jpg',
    seoTitle: 'Compress Large PDFs Without Losing Quality | Nirmaan Tools',
    seoDescription: 'Learn practical PDF compression profiles so your scanned documents and reports stay sharp while meeting email attachment limits.',
    published: true,
    content: `Large PDF attachments slow down approvals and frequently bounce at the 10 MB or 25 MB email limit. Yet crushing a document too aggressively turns fine legal text and chart labels into unreadable smudges.

## Start by identifying what makes your PDF heavy
Most oversized PDFs contain either uncompressed camera scans, high-DPI embedded photographs, or bloated rasterized slide exports. Text-only PDFs are typically a few hundred kilobytes.

## Choosing the right compression profile
- **Light (150 DPI, 82% quality):** Ideal for archival reports, pitch decks, and invoices where crisp typography matters most.
- **Balanced (120 DPI, 65% quality):** The sweet spot for everyday email attachments, typically trimming file size by 40%–65%.
- **Maximum (96 DPI, 48% quality):** Best for mobile preview drafts or strict portal upload limits.

## Privacy-first processing
Using Nirmaan Tools’s Compress PDF tool keeps processing local inside your browser canvas so confidential contracts never linger on third-party servers. After exporting, double-check the smallest footnote on page one to confirm legibility before sending.`
  },
  {
    slug: 'webp-vs-jpg-vs-png-speed-guide',
    title: 'WebP vs JPG vs PNG: Which Image Format Improves Core Web Vitals?',
    excerpt: 'A practical breakdown of compression efficiency, transparency support, and browser compatibility for modern websites.',
    category: 'Image Optimization',
    author: 'Nirmaan Tools Editorial',
    readTime: '6 min read',
    publishedAt: '2026-12-06',
    imageUrl: '/src/assets/images/blog_image_optimization_1797797465241.jpg',
    seoTitle: 'WebP vs JPG vs PNG for Fast Websites | Nirmaan Tools',
    seoDescription: 'Compare WebP, JPG, and PNG file sizes, transparency support, and Core Web Vitals speed impact so your website images load faster.',
    published: true,
    content: `Images account for the largest share of transferred bytes on most content and e-commerce pages. Picking the right format is one of the fastest ways to boost Largest Contentful Paint (LCP).

## When to pick each format
- **WebP:** Best default for websites. It delivers 25%–35% smaller files than JPG at comparable visual quality and also supports lossless alpha transparency.
- **JPG:** Reliable choice for universal offline sharing, email attachments, and printing photography where transparency is not required.
- **PNG:** Reserved for crisp UI screenshots, diagrams, icons, and brand marks requiring razor-sharp lossless edges.

## Practical optimization checklist
1. Resize hero and card images to the actual maximum display width before compressing.
2. Convert hero photography to WebP at 78%–84% quality.
3. Run PNG screenshots through Nirmaan Tools’s Image Compressor or WebP Converter before shipping.`
  },
  {
    slug: 'clean-and-merge-csv-excel-reports',
    title: 'Cleaning, Merging, and Converting CSV & Excel Spreadsheets Fast',
    excerpt: 'Stop fighting broken commas and mismatched headers when combining monthly sales exports into one clean workbook.',
    category: 'Spreadsheets',
    author: 'Nirmaan Tools Editorial',
    readTime: '4 min read',
    publishedAt: '2026-12-01',
    imageUrl: '/src/assets/images/blog_data_spreadsheets_1797797466064.jpg',
    seoTitle: 'Clean & Merge CSV and Excel Files Online | Nirmaan Tools',
    seoDescription: 'Step-by-step guide to cleaning headers, converting JSON, merging monthly CSV or XLSX reports, and exporting printable PDF tables.',
    published: true,
    content: `Finance and operations teams often receive weekly exports split across CSVs, legacy Excel workbooks, and API JSON dumps. Manually copying rows introduces silent formatting mistakes.

## Standardize before you merge
Open each file in Nirmaan Tools’s CSV Viewer first to spot inconsistent column names such as "Order ID" versus "order_id". Align headers before combining sheets so every row maps to the right column.

## Choose separate tabs vs combined table
- **Separate tabs** work best for monthly executive packs where readers review January, February, and March independently.
- **Combined single table** is ideal when feeding pivot tables, BI dashboards, or accounting imports.

## Turn spreadsheets into printable PDFs
Once validated, send the finished workbook through XLSX to PDF in landscape orientation for a clean, share-ready executive report.`
  }
];
