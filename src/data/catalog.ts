import { TOOL_CONTENT, type ToolExample, type ToolFormats } from './toolContent';

export type CategorySlug =
  | 'pdf-tools'
  | 'image-tools'
  | 'qr-and-generators'
  | 'calculators'
  | 'unit-converters'
  | 'text-tools'
  | 'developer-and-seo'
  | 'specialized-file-tools';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: CategorySlug;
  iconName: string;
  keywords: string[];
  popular?: boolean;
  trending?: boolean;
  recentlyAdded?: boolean;
  seoTitle: string;
  seoDescription: string;
  steps: string[];
  faqs: ToolFaq[];
  acceptedFormats?: string;
  intro?: string;
  whatItDoes?: string;
  example?: ToolExample;
  formats?: ToolFormats;
  limitations?: string[];
  relatedSlugs?: string[];
  relatedBlogSlugs?: string[];
}

export interface CategoryDefinition {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  accent: 'blue' | 'purple';
  seoTitle: string;
  seoDescription: string;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'pdf-tools',
    name: 'PDF Tools',
    shortName: 'PDF',
    description: 'Merge, split, compress, rotate, reorder, delete, number, watermark, OCR, convert, and unlock authorized PDFs.',
    iconName: 'FileText',
    accent: 'blue',
    seoTitle: 'Free Online PDF Tools – 15 PDF Utilities | Nirmaan Tools',
    seoDescription: 'Merge, split, compress, rotate, delete, reorder, number, watermark, OCR, and convert PDF files locally for free without sign-up.'
  },
  {
    slug: 'image-tools',
    name: 'Image Tools',
    shortName: 'Image',
    description: 'Compress, resize, crop, filter, rotate, convert JPG/PNG/WebP, remove solid backgrounds, pick colors, and create favicons.',
    iconName: 'Image',
    accent: 'purple',
    seoTitle: 'Free Online Image Tools – Edit & Convert | Nirmaan Tools',
    seoDescription: 'Edit and optimize images locally in your browser. Compress, resize, crop, rotate, apply filters, convert formats, and generate favicons.'
  },
  {
    slug: 'qr-and-generators',
    name: 'QR Code & Generators',
    shortName: 'Generators',
    description: 'Create and scan QR codes, generate barcodes, strong passwords, passphrases, UUIDs, hashes, palettes, gradients, and sample text.',
    iconName: 'QrCode',
    accent: 'blue',
    seoTitle: 'Free QR, Barcode & Password Generators | Nirmaan Tools',
    seoDescription: 'Generate custom QR codes, scan QR images, create barcodes, strong passwords, UUID v4s, CSS gradients, color palettes, and SHA hashes.'
  },
  {
    slug: 'calculators',
    name: 'Calculators',
    shortName: 'Calculators',
    description: 'Free everyday and financial calculators for percentage, age, EMI, GST, loans, BMI, compound interest, SIP, salary, and discounts.',
    iconName: 'Calculator',
    accent: 'purple',
    seoTitle: 'Free Calculators – EMI, GST, Loan & BMI | Nirmaan Tools',
    seoDescription: 'Accurate browser calculators with charts and CSV exports for EMI, loans, GST, compound interest, SIP, BMI, age, salary, and discounts.'
  },
  {
    slug: 'unit-converters',
    name: 'Unit Converters',
    shortName: 'Converters',
    description: 'Convert length, weight, temperature, area, volume, speed, time, data storage, pressure, energy, power, angle, fuel, and number bases.',
    iconName: 'ArrowLeftRight',
    accent: 'blue',
    seoTitle: 'Free Unit Converters – 14 Online Tools | Nirmaan Tools',
    seoDescription: 'Instant SI/NIST unit conversions across length, weight, temperature, area, volume, speed, data storage, power, angle, fuel, and base systems.'
  },
  {
    slug: 'text-tools',
    name: 'Text Tools',
    shortName: 'Text',
    description: 'Count words and characters, convert case, deduplicate, sort, reverse, find/replace, strip HTML, generate slugs, diff, and listen aloud.',
    iconName: 'Type',
    accent: 'purple',
    seoTitle: 'Free Text Tools – Word Count, Diff & Case | Nirmaan Tools',
    seoDescription: 'Clean, count words, convert case, sort, reverse, compare diffs, slugify, read aloud, and encode text online for free inside your browser.'
  },
  {
    slug: 'developer-and-seo',
    name: 'Developer & SEO Tools',
    shortName: 'Dev & SEO',
    description: 'Format JSON, encode Base64, decode JWTs, test regex, minify CSS/JS, preview Markdown, explain cron, and build SEO meta/robots/sitemap/schema.',
    iconName: 'Code2',
    accent: 'blue',
    seoTitle: 'Free Developer & SEO Tools Online | Nirmaan Tools',
    seoDescription: 'Essential web developer and SEO utilities including JSON formatter, Base64, JWT decoder, regex tester, meta tag, robots.txt, sitemap, and schema generators.'
  },
  {
    slug: 'specialized-file-tools',
    name: 'Specialized File Tools',
    shortName: 'Files',
    description: 'Convert Excel, CSV, JSON, and PDF tables, merge workbooks, inspect CSV datasets, and create or extract compressed ZIP archives.',
    iconName: 'FolderArchive',
    accent: 'purple',
    seoTitle: 'Free Excel, CSV & ZIP File Tools Online | Nirmaan Tools',
    seoDescription: 'Convert Excel to CSV, CSV to Excel, XLSX to PDF, JSON to Excel, merge spreadsheets, browse CSVs, and create or extract ZIP files locally.'
  },
];

interface RawToolSpec {
  slug: string;
  name: string;
  short: string;
  category: CategorySlug;
  icon: string;
  keywords: string[];
  popular?: boolean;
  trending?: boolean;
  recent?: boolean;
  steps?: string[];
  faq?: ToolFaq;
  accept?: string;
}

const RAW_TOOLS: RawToolSpec[] = [
  // 1. PDF Tools (15)
  { slug: 'pdf-to-word', name: 'PDF to Word', short: 'Extract text from PDF files into an editable .docx document.', category: 'pdf-tools', icon: 'FileType2', keywords: ['pdf', 'word', 'docx'], popular: true, trending: true, accept: '.pdf' },
  { slug: 'word-to-pdf', name: 'Word to PDF', short: 'Convert .docx Word documents into clean paginated PDF files.', category: 'pdf-tools', icon: 'FileOutput', keywords: ['word', 'docx', 'pdf'], popular: true, accept: '.docx' },
  { slug: 'pdf-to-excel', name: 'PDF to Excel', short: 'Extract aligned PDF text rows into an .xlsx Excel workbook.', category: 'pdf-tools', icon: 'FileSpreadsheet', keywords: ['pdf', 'excel', 'xlsx', 'table'], trending: true, accept: '.pdf' },
  { slug: 'pdf-to-jpg', name: 'PDF to JPG', short: 'Render PDF pages into high-resolution JPG images or a ZIP bundle.', category: 'pdf-tools', icon: 'FileImage', keywords: ['pdf', 'jpg', 'jpeg', 'image'], popular: true, accept: '.pdf' },
  { slug: 'jpg-to-pdf', name: 'JPG to PDF', short: 'Combine JPG, PNG, or WebP images into a tidy multi-page PDF.', category: 'pdf-tools', icon: 'Files', keywords: ['jpg', 'png', 'pdf', 'combine'], popular: true, accept: '.jpg,.jpeg,.png,.webp' },
  { slug: 'merge-pdf', name: 'Merge PDF', short: 'Combine multiple PDF documents in custom order into one file.', category: 'pdf-tools', icon: 'Combine', keywords: ['merge', 'join', 'combine', 'pdf'], popular: true, trending: true, accept: '.pdf' },
  { slug: 'split-pdf', name: 'Split PDF', short: 'Extract custom page ranges or split every PDF page into a ZIP.', category: 'pdf-tools', icon: 'Scissors', keywords: ['split', 'extract', 'pages', 'pdf'], popular: true, accept: '.pdf' },
  { slug: 'compress-pdf', name: 'Compress PDF', short: 'Shrink PDF file size with selectable quality levels and savings delta.', category: 'pdf-tools', icon: 'Minimize2', keywords: ['compress', 'reduce', 'size', 'pdf'], popular: true, trending: true, accept: '.pdf' },
  { slug: 'rotate-pdf', name: 'Rotate PDF', short: 'Permanently rotate all or selected PDF pages 90°, 180°, or 270°.', category: 'pdf-tools', icon: 'RotateCw', keywords: ['rotate', 'orientation', 'pdf'], accept: '.pdf' },
  { slug: 'unlock-pdf', name: 'Unlock PDF', short: 'Remove password protection from PDFs you legally own using your password.', category: 'pdf-tools', icon: 'Unlock', keywords: ['unlock', 'password', 'authorized', 'pdf'], accept: '.pdf', faq: { question: 'Does this crack unknown PDF passwords?', answer: 'No. It only decrypts PDF files when you confirm ownership/authorization and enter the valid document password.' } },
  { slug: 'pdf-ocr', name: 'PDF OCR', short: 'Extract text from scanned PDFs or photos using open-source Tesseract OCR.', category: 'pdf-tools', icon: 'ScanText', keywords: ['ocr', 'scan', 'tesseract', 'pdf'], trending: true, recent: true, accept: '.pdf,.png,.jpg,.jpeg,.webp' },
  { slug: 'add-pdf-watermark', name: 'Add PDF Watermark', short: 'Stamp customizable text watermarks with opacity, size, color, and angle.', category: 'pdf-tools', icon: 'Stamp', keywords: ['watermark', 'stamp', 'draft', 'pdf'], accept: '.pdf' },
  { slug: 'add-page-numbers-pdf', name: 'Add Page Numbers to PDF', short: 'Insert automatic page numbers (e.g. Page 1 of 5) in header or footer.', category: 'pdf-tools', icon: 'Hash', keywords: ['page numbers', 'number', 'footer', 'pdf'], recent: true, accept: '.pdf' },
  { slug: 'delete-pdf-pages', name: 'Delete PDF Pages', short: 'Remove unwanted page numbers or ranges from any PDF document.', category: 'pdf-tools', icon: 'Trash2', keywords: ['delete', 'remove', 'pages', 'pdf'], recent: true, accept: '.pdf' },
  { slug: 'reorder-pdf-pages', name: 'Reorder PDF Pages', short: 'Rearrange PDF page sequence by typing a custom order like 3, 1, 2.', category: 'pdf-tools', icon: 'ArrowUpDown', keywords: ['reorder', 'sort', 'arrange', 'pdf'], recent: true, accept: '.pdf' },

  // 2. Image Tools (13)
  { slug: 'image-compressor', name: 'Image Compressor', short: 'Compress JPG, PNG, and WebP images locally with live savings.', category: 'image-tools', icon: 'ImageDown', keywords: ['image', 'compress', 'optimize', 'webp'], popular: true, trending: true, accept: 'image/*' },
  { slug: 'image-resizer', name: 'Image Resizer', short: 'Resize images to exact pixels with aspect-ratio lock and format export.', category: 'image-tools', icon: 'Maximize2', keywords: ['resize', 'dimensions', 'pixels'], popular: true, accept: 'image/*' },
  { slug: 'image-cropper', name: 'Image Cropper', short: 'Crop images visually with Free, 1:1, 4:3, 16:9, and 9:16 presets.', category: 'image-tools', icon: 'Crop', keywords: ['crop', 'trim', 'cut'], accept: 'image/*' },
  { slug: 'jpg-to-png', name: 'JPG to PNG', short: 'Convert JPEG photographs into lossless PNG files locally.', category: 'image-tools', icon: 'RefreshCw', keywords: ['jpg', 'png', 'convert'], accept: '.jpg,.jpeg,image/jpeg' },
  { slug: 'png-to-jpg', name: 'PNG to JPG', short: 'Convert PNG files to smaller JPGs with custom background fill color.', category: 'image-tools', icon: 'RefreshCcw', keywords: ['png', 'jpg', 'convert'], accept: '.png,image/png' },
  { slug: 'webp-converter', name: 'WebP Converter', short: 'Convert between WebP, JPG, and PNG for faster Core Web Vitals.', category: 'image-tools', icon: 'Globe', keywords: ['webp', 'jpg', 'png', 'convert'], trending: true, accept: 'image/*' },
  { slug: 'background-remover', name: 'Background Remover', short: 'Erase solid backgrounds locally using color picker and edge feathering.', category: 'image-tools', icon: 'Eraser', keywords: ['background', 'remove', 'transparent', 'png'], popular: true, trending: true, accept: 'image/*' },
  { slug: 'image-to-pdf', name: 'Image to PDF', short: 'Combine multiple images into a single printable PDF document.', category: 'image-tools', icon: 'FilePlus2', keywords: ['image', 'pdf', 'combine'], accept: 'image/*' },
  { slug: 'image-rotator-flipper', name: 'Image Rotator & Flipper', short: 'Rotate photos 90°/180°/270° and flip horizontally or vertically.', category: 'image-tools', icon: 'RotateCw', keywords: ['rotate', 'flip', 'mirror', 'image'], recent: true, accept: 'image/*' },
  { slug: 'image-filters', name: 'Image Filters & Adjustments', short: 'Adjust brightness, contrast, saturation, grayscale, sepia, and blur.', category: 'image-tools', icon: 'SlidersHorizontal', keywords: ['filter', 'brightness', 'contrast', 'grayscale'], recent: true, accept: 'image/*' },
  { slug: 'image-to-base64', name: 'Image to Base64', short: 'Convert any image file into a Base64 Data URI for HTML or CSS.', category: 'image-tools', icon: 'Binary', keywords: ['base64', 'data uri', 'css', 'image'], recent: true, accept: 'image/*' },
  { slug: 'color-picker-from-image', name: 'Image Color Picker', short: 'Click any pixel on an uploaded image to copy HEX, RGB, and HSL values.', category: 'image-tools', icon: 'Pipette', keywords: ['color picker', 'eyedropper', 'hex', 'rgb'], recent: true, accept: 'image/*' },
  { slug: 'favicon-generator', name: 'Favicon Generator', short: 'Export 16×16 to 512×512 PNG favicons plus HTML link tags in one ZIP.', category: 'image-tools', icon: 'Sparkles', keywords: ['favicon', 'icon', 'png', 'zip'], recent: true, accept: 'image/*' },

  // 3. QR Code & Generators (11)
  { slug: 'qr-code-generator', name: 'QR Code Generator', short: 'Generate customizable QR codes for URLs, text, Wi-Fi, email, and phone.', category: 'qr-and-generators', icon: 'QrCode', keywords: ['qr', 'qrcode', 'wifi', 'generator'], popular: true, trending: true },
  { slug: 'qr-code-scanner', name: 'QR Code Scanner', short: 'Decode QR codes from any uploaded PNG, JPG, or screenshot locally.', category: 'qr-and-generators', icon: 'ScanLine', keywords: ['qr', 'scan', 'decode', 'reader'], recent: true, accept: 'image/*' },
  { slug: 'barcode-generator', name: 'Barcode Generator', short: 'Generate scannable CODE128, EAN-13, UPC, and CODE39 barcodes as SVG/PNG.', category: 'qr-and-generators', icon: 'Barcode', keywords: ['barcode', 'ean', 'upc', 'code128'], recent: true },
  { slug: 'password-generator', name: 'Password Generator', short: 'Generate cryptographically strong random passwords with entropy score.', category: 'qr-and-generators', icon: 'KeyRound', keywords: ['password', 'secure', 'random'], popular: true },
  { slug: 'passphrase-generator', name: 'Passphrase Generator', short: 'Build memorable multi-word passphrases with custom separator and numbers.', category: 'qr-and-generators', icon: 'Shield', keywords: ['passphrase', 'diceware', 'password'], recent: true },
  { slug: 'uuid-generator', name: 'UUID Generator', short: 'Generate single or bulk RFC 4122 UUID v4 identifiers instantly.', category: 'qr-and-generators', icon: 'Fingerprint', keywords: ['uuid', 'guid', 'v4', 'id'] },
  { slug: 'random-number-generator', name: 'Random Number Generator', short: 'Draw random integers in any range with unique-only and sort options.', category: 'qr-and-generators', icon: 'Dices', keywords: ['random', 'number', 'picker', 'range'] },
  { slug: 'lorem-ipsum-generator', name: 'Lorem Ipsum Generator', short: 'Create clean placeholder paragraphs, sentences, or words for mockups.', category: 'qr-and-generators', icon: 'AlignLeft', keywords: ['lorem', 'ipsum', 'placeholder', 'dummy'] },
  { slug: 'gradient-generator', name: 'CSS Gradient Generator', short: 'Design linear and radial CSS gradients interactively with code copy.', category: 'qr-and-generators', icon: 'Palette', keywords: ['css', 'gradient', 'linear', 'radial'], recent: true },
  { slug: 'color-palette-generator', name: 'Color Palette Generator', short: 'Generate harmonious color palettes with HEX/RGB codes and contrast check.', category: 'qr-and-generators', icon: 'SwatchBook', keywords: ['color', 'palette', 'hex', 'contrast'], recent: true },
  { slug: 'hash-generator', name: 'Hash Generator', short: 'Compute real SHA-1, SHA-256, SHA-384, and SHA-512 hashes for text or files.', category: 'qr-and-generators', icon: 'Lock', keywords: ['hash', 'sha256', 'sha512', 'checksum'], recent: true },

  // 4. Calculators (14)
  { slug: 'percentage-calculator', name: 'Percentage Calculator', short: 'Calculate X% of Y, ratios, percentage change, and reverse percentages.', category: 'calculators', icon: 'Percent', keywords: ['percentage', 'percent', 'change'], popular: true },
  { slug: 'age-calculator', name: 'Age Calculator', short: 'Compute exact age in years, months, days, and next birthday countdown.', category: 'calculators', icon: 'CalendarDays', keywords: ['age', 'birthday', 'dob'], popular: true },
  { slug: 'emi-calculator', name: 'EMI Calculator', short: 'Calculate loan EMIs with interest pie chart and amortization CSV export.', category: 'calculators', icon: 'Landmark', keywords: ['emi', 'loan', 'mortgage'], popular: true, trending: true },
  { slug: 'gst-calculator', name: 'GST Calculator', short: 'Add or remove GST with instant CGST, SGST, and IGST breakdowns.', category: 'calculators', icon: 'Receipt', keywords: ['gst', 'tax', 'cgst', 'sgst'], popular: true },
  { slug: 'loan-calculator', name: 'Loan Calculator', short: 'Compare baseline payoff vs accelerated payoff with extra monthly payments.', category: 'calculators', icon: 'Wallet', keywords: ['loan', 'payoff', 'interest'] },
  { slug: 'profit-and-loss-calculator', name: 'Profit & Loss Calculator', short: 'Find net profit/loss, margin %, markup %, ROI, and breakeven price.', category: 'calculators', icon: 'TrendingUp', keywords: ['profit', 'loss', 'margin', 'markup'] },
  { slug: 'salary-calculator', name: 'Salary Calculator', short: 'Convert gross and take-home pay across annual, monthly, weekly, and hourly.', category: 'calculators', icon: 'BadgeDollarSign', keywords: ['salary', 'paycheck', 'hourly'] },
  { slug: 'discount-calculator', name: 'Discount Calculator', short: 'Compute sale prices with stacked coupon percentages and optional tax.', category: 'calculators', icon: 'Tag', keywords: ['discount', 'sale', 'coupon'] },
  { slug: 'bmi-calculator', name: 'BMI Calculator', short: 'Calculate Body Mass Index in metric or imperial with healthy range.', category: 'calculators', icon: 'HeartPulse', keywords: ['bmi', 'body mass', 'health'], popular: true, recent: true },
  { slug: 'compound-interest-calculator', name: 'Compound Interest Calculator', short: 'Project savings growth with monthly contributions and interactive chart.', category: 'calculators', icon: 'LineChart', keywords: ['compound', 'interest', 'savings'], recent: true },
  { slug: 'simple-interest-calculator', name: 'Simple Interest Calculator', short: 'Compute flat simple interest and total maturity value in seconds.', category: 'calculators', icon: 'Calculator', keywords: ['simple', 'interest', 'principal'] },
  { slug: 'tip-bill-splitter', name: 'Tip & Bill Splitter', short: 'Calculate restaurant tip, total bill, and exact per-person split.', category: 'calculators', icon: 'Utensils', keywords: ['tip', 'bill', 'split', 'restaurant'] },
  { slug: 'date-difference-calculator', name: 'Date Difference Calculator', short: 'Count exact calendar days, business weekdays, weeks, and months.', category: 'calculators', icon: 'CalendarRange', keywords: ['date', 'difference', 'business days'] },
  { slug: 'sip-calculator', name: 'SIP Calculator', short: 'Estimate recurring monthly investment growth and wealth gained with chart.', category: 'calculators', icon: 'PiggyBank', keywords: ['sip', 'mutual fund', 'investment'], trending: true, recent: true },

  // 5. Unit Converters (14)
  { slug: 'length-converter', name: 'Length Converter', short: 'Convert meters, km, miles, feet, inches, yards, and nautical miles.', category: 'unit-converters', icon: 'Ruler', keywords: ['length', 'meter', 'mile', 'feet'], popular: true },
  { slug: 'weight-converter', name: 'Weight Converter', short: 'Convert kilograms, grams, pounds, ounces, stones, and metric tons.', category: 'unit-converters', icon: 'Scale', keywords: ['weight', 'kg', 'lb', 'gram'], popular: true },
  { slug: 'temperature-converter', name: 'Temperature Converter', short: 'Convert Celsius, Fahrenheit, Kelvin, and Rankine temperatures.', category: 'unit-converters', icon: 'Thermometer', keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin'], popular: true },
  { slug: 'area-converter', name: 'Area Converter', short: 'Convert sq meters, sq feet, sq yards, acres, hectares, and sq miles.', category: 'unit-converters', icon: 'Square', keywords: ['area', 'sqft', 'acre', 'hectare'] },
  { slug: 'volume-converter', name: 'Volume Converter', short: 'Convert liters, mL, US/Imperial gallons, cups, pints, and cubic meters.', category: 'unit-converters', icon: 'Beaker', keywords: ['volume', 'liter', 'gallon', 'cup'] },
  { slug: 'speed-converter', name: 'Speed Converter', short: 'Convert km/h, mph, m/s, knots, ft/s, and Mach.', category: 'unit-converters', icon: 'Gauge', keywords: ['speed', 'kmh', 'mph', 'knots'] },
  { slug: 'time-converter', name: 'Time Converter', short: 'Convert milliseconds, seconds, minutes, hours, days, weeks, and years.', category: 'unit-converters', icon: 'Clock', keywords: ['time', 'seconds', 'hours', 'days'] },
  { slug: 'data-storage-converter', name: 'Data Storage Converter', short: 'Convert bits, bytes, decimal KB/MB/GB/TB, and binary KiB/MiB/GiB/TiB.', category: 'unit-converters', icon: 'HardDrive', keywords: ['data', 'storage', 'gb', 'gib'], trending: true },
  { slug: 'pressure-converter', name: 'Pressure Converter', short: 'Convert Pa, kPa, MPa, bar, PSI, atm, and mmHg/torr.', category: 'unit-converters', icon: 'Activity', keywords: ['pressure', 'psi', 'bar', 'atm'] },
  { slug: 'energy-converter', name: 'Energy Converter', short: 'Convert joules, kilojoules, calories, kcal, Wh, kWh, and BTU.', category: 'unit-converters', icon: 'Zap', keywords: ['energy', 'joule', 'kcal', 'kwh'] },
  { slug: 'power-converter', name: 'Power Converter', short: 'Convert watts, kW, MW, mechanical horsepower, and BTU/hour.', category: 'unit-converters', icon: 'PlugZap', keywords: ['power', 'watt', 'kw', 'horsepower'], recent: true },
  { slug: 'angle-converter', name: 'Angle Converter', short: 'Convert degrees, radians, gradians, turns, arcminutes, and arcseconds.', category: 'unit-converters', icon: 'Compass', keywords: ['angle', 'degree', 'radian', 'gradian'], recent: true },
  { slug: 'fuel-efficiency-converter', name: 'Fuel Efficiency Converter', short: 'Convert MPG (US/UK), km/L, and L/100km accurately.', category: 'unit-converters', icon: 'Fuel', keywords: ['fuel', 'mpg', 'mileage', 'kml'], recent: true },
  { slug: 'number-base-converter', name: 'Number Base Converter', short: 'Convert numbers between Binary (2), Octal (8), Decimal (10), and Hex (16).', category: 'unit-converters', icon: 'Binary', keywords: ['binary', 'hex', 'decimal', 'octal'], recent: true },

  // 6. Text Tools (12)
  { slug: 'word-counter', name: 'Word Counter', short: 'Count words, sentences, paragraphs, reading time, and top keywords.', category: 'text-tools', icon: 'AlignLeft', keywords: ['word', 'counter', 'reading'], popular: true },
  { slug: 'character-counter', name: 'Character Counter', short: 'Track characters, spaces, bytes, and SEO/social platform length limits.', category: 'text-tools', icon: 'Hash', keywords: ['character', 'counter', 'meta'] },
  { slug: 'case-converter', name: 'Case Converter', short: 'Switch between UPPER, lower, Title, camelCase, snake_case, and kebab-case.', category: 'text-tools', icon: 'CaseSensitive', keywords: ['case', 'uppercase', 'camelcase'], popular: true },
  { slug: 'remove-duplicate-lines', name: 'Remove Duplicate Lines', short: 'Deduplicate lists with trim, case-insensitive, blank-drop, and sort.', category: 'text-tools', icon: 'ListFilter', keywords: ['duplicate', 'unique', 'dedupe'] },
  { slug: 'text-to-speech', name: 'Text to Speech', short: 'Listen to text aloud with selectable device voices, speed, and pitch.', category: 'text-tools', icon: 'Volume2', keywords: ['tts', 'speech', 'voice'] },
  { slug: 'text-comparison', name: 'Text Comparison', short: 'Compare two texts with live word-level and line-level diff highlights.', category: 'text-tools', icon: 'GitCompare', keywords: ['diff', 'compare', 'text'], trending: true },
  { slug: 'url-encoder-decoder', name: 'URL Encoder / Decoder', short: 'Percent-encode/decode URLs and inspect parsed query parameters.', category: 'text-tools', icon: 'Link2', keywords: ['url', 'encode', 'decode'] },
  { slug: 'text-reverser', name: 'Text Reverser', short: 'Reverse characters, word order, or lines and detect palindromes.', category: 'text-tools', icon: 'ArrowLeftRight', keywords: ['reverse', 'palindrome', 'text'], recent: true },
  { slug: 'find-and-replace', name: 'Find and Replace', short: 'Search and replace plain text or regex patterns with live match count.', category: 'text-tools', icon: 'Replace', keywords: ['find', 'replace', 'regex'], recent: true },
  { slug: 'sort-lines', name: 'Sort Lines', short: 'Sort text lines A–Z, Z–A, numerically, by length, or randomly shuffle.', category: 'text-tools', icon: 'ArrowUpDown', keywords: ['sort', 'lines', 'alphabetical'], recent: true },
  { slug: 'strip-html-tags', name: 'Strip HTML Tags', short: 'Safely extract clean plain text from pasted HTML markup.', category: 'text-tools', icon: 'Code2', keywords: ['strip', 'html', 'clean', 'text'], recent: true },
  { slug: 'slug-generator', name: 'URL Slug Generator', short: 'Turn article titles into clean lowercase SEO URL slugs.', category: 'text-tools', icon: 'Link2', keywords: ['slug', 'seo', 'url', 'permalink'], recent: true },

  // 7. Developer & SEO Tools (13)
  { slug: 'json-formatter', name: 'JSON Formatter & Validator', short: 'Beautify, minify, validate JSON syntax, and inspect key/size metrics.', category: 'developer-and-seo', icon: 'Braces', keywords: ['json', 'format', 'validate', 'minify'], popular: true, trending: true },
  { slug: 'base64-encoder-decoder', name: 'Base64 Encoder / Decoder', short: 'Encode and decode UTF-8 text or URL-safe Base64 strings locally.', category: 'developer-and-seo', icon: 'Binary', keywords: ['base64', 'encode', 'decode'] },
  { slug: 'jwt-decoder', name: 'JWT Decoder', short: 'Inspect JWT header, payload JSON, and expiration time offline.', category: 'developer-and-seo', icon: 'KeyRound', keywords: ['jwt', 'token', 'decode'], recent: true, faq: { question: 'Does JWT Decoder verify signatures?', answer: 'No. It decodes the Base64URL header and payload locally for inspection only and never sends tokens to any server.' } },
  { slug: 'html-encoder-decoder', name: 'HTML Entity Encoder / Decoder', short: 'Escape or unescape HTML entities (&lt;, &gt;, &amp;, quotes) safely.', category: 'developer-and-seo', icon: 'Code2', keywords: ['html', 'entities', 'escape'] },
  { slug: 'regex-tester', name: 'Regex Tester', short: 'Test JavaScript regular expressions with flags, matches, and groups.', category: 'developer-and-seo', icon: 'SearchCode', keywords: ['regex', 'regexp', 'test', 'match'], recent: true },
  { slug: 'css-minifier', name: 'CSS Minifier', short: 'Strip comments and whitespace from CSS stylesheets with byte savings.', category: 'developer-and-seo', icon: 'Minimize2', keywords: ['css', 'minify', 'compress'] },
  { slug: 'js-minifier', name: 'JS Minifier', short: 'Remove comments and excess whitespace from JavaScript snippets.', category: 'developer-and-seo', icon: 'FileCode', keywords: ['js', 'javascript', 'minify'] },
  { slug: 'markdown-preview', name: 'Markdown Previewer', short: 'Write Markdown on the left and preview safely rendered HTML live.', category: 'developer-and-seo', icon: 'Eye', keywords: ['markdown', 'preview', 'html'], recent: true },
  { slug: 'meta-tag-generator', name: 'SEO Meta Tag Generator', short: 'Generate title, description, OpenGraph, and Twitter tags with SERP preview.', category: 'developer-and-seo', icon: 'Tags', keywords: ['seo', 'meta', 'opengraph', 'serp'], popular: true, recent: true },
  { slug: 'robots-txt-generator', name: 'Robots.txt Generator', short: 'Build valid robots.txt crawler directives and sitemap references.', category: 'developer-and-seo', icon: 'Bot', keywords: ['robots', 'seo', 'crawler', 'txt'], recent: true },
  { slug: 'xml-sitemap-generator', name: 'XML Sitemap Generator', short: 'Convert a list of URLs into a standards-compliant sitemap.xml file.', category: 'developer-and-seo', icon: 'Sitemap', keywords: ['sitemap', 'xml', 'seo'], recent: true },
  { slug: 'schema-jsonld-generator', name: 'Schema JSON-LD Generator', short: 'Create valid Schema.org structured data for Website, Article, FAQ, or Org.', category: 'developer-and-seo', icon: 'Braces', keywords: ['schema', 'json-ld', 'seo', 'structured data'], recent: true },
  { slug: 'cron-expression-explainer', name: 'Cron Expression Explainer', short: 'Translate 5-field cron schedules into clear plain-English descriptions.', category: 'developer-and-seo', icon: 'Clock', keywords: ['cron', 'schedule', 'crontab'], recent: true },

  // 8. Specialized File Tools (8)
  { slug: 'excel-to-csv', name: 'Excel to CSV', short: 'Convert .xlsx or .xls worksheet tabs into clean UTF-8 CSV files.', category: 'specialized-file-tools', icon: 'Sheet', keywords: ['excel', 'xlsx', 'csv'], popular: true, accept: '.xlsx,.xls,.ods' },
  { slug: 'csv-to-excel', name: 'CSV to Excel', short: 'Transform CSV/TSV files into formatted Excel (.xlsx) workbooks.', category: 'specialized-file-tools', icon: 'FileSpreadsheet', keywords: ['csv', 'excel', 'xlsx'], accept: '.csv,.tsv,.txt' },
  { slug: 'xlsx-to-pdf', name: 'XLSX to PDF', short: 'Export Excel or CSV data tables into paginated landscape/portrait PDFs.', category: 'specialized-file-tools', icon: 'Printer', keywords: ['xlsx', 'pdf', 'table'], accept: '.xlsx,.xls,.csv' },
  { slug: 'csv-viewer', name: 'CSV Viewer', short: 'Open, search, sort, paginate, and export large CSV or Excel tables.', category: 'specialized-file-tools', icon: 'Table', keywords: ['csv', 'viewer', 'table'], trending: true, accept: '.csv,.tsv,.xlsx,.xls' },
  { slug: 'json-to-excel', name: 'JSON to Excel', short: 'Flatten JSON arrays and nested objects into clean .xlsx spreadsheets.', category: 'specialized-file-tools', icon: 'Braces', keywords: ['json', 'excel', 'xlsx'], accept: '.json' },
  { slug: 'excel-file-merger', name: 'Excel File Merger', short: 'Merge multiple Excel or CSV files into separate tabs or one master sheet.', category: 'specialized-file-tools', icon: 'FolderSync', keywords: ['excel', 'merge', 'csv'], accept: '.xlsx,.xls,.csv' },
  { slug: 'zip-creator', name: 'ZIP File Creator', short: 'Compress and bundle multiple local files into a single .zip archive.', category: 'specialized-file-tools', icon: 'FolderArchive', keywords: ['zip', 'archive', 'compress', 'bundle'], popular: true, recent: true },
  { slug: 'zip-extractor', name: 'ZIP File Extractor', short: 'Inspect archive entries and download individual files from any .zip.', category: 'specialized-file-tools', icon: 'PackageOpen', keywords: ['zip', 'unzip', 'extract', 'archive'], recent: true, accept: '.zip' },
];

export const TOOLS: ToolDefinition[] = RAW_TOOLS.map((r) => {
  const defaultFaqs: ToolFaq[] = [
    {
      question: `Is ${r.name} completely free on Nirmaan Tools?`,
      answer: `Yes. ${r.name} is 100% free with no account registration, no subscription plan, and no usage paywall. The site is supported solely by display advertising.`,
    },
    {
      question: 'Are my files or text sent to a remote server?',
      answer: 'Processing runs locally inside your browser using open-source JavaScript libraries whenever possible, keeping your private documents and inputs on your device.',
    },
    {
      question: 'Does this tool work on Android and mobile browsers?',
      answer: 'Yes. Every tool page is responsive and optimized for mobile Chrome, Safari, Firefox, and Edge on low- and high-end devices alike.',
    },
  ];

  const defaultSteps = [
    r.accept ? 'Upload or drag-and-drop a supported file into the input area.' : 'Enter, paste, or configure your input values.',
    `Adjust any options and run ${r.name} to compute the real output immediately.`,
    'Copy the result or click Download to save the finished file directly to your device.',
  ];

  const editorial = TOOL_CONTENT[r.slug];

  return {
    slug: r.slug,
    name: r.name,
    shortDescription: r.short,
    description: r.short,
    category: r.category,
    iconName: r.icon,
    keywords: r.keywords,
    popular: r.popular,
    trending: r.trending,
    recentlyAdded: r.recent,
    acceptedFormats: r.accept,
    seoTitle: `${r.name} Online Free | Nirmaan Tools`,
    seoDescription: `${r.short} Fast, private, browser-based utility with zero registration on Nirmaan Tools.`,
    steps: editorial?.steps || r.steps || defaultSteps,
    faqs: editorial?.faqs || (r.faq ? [r.faq, ...defaultFaqs.slice(0, 2)] : defaultFaqs),
    ...(editorial
      ? {
          intro: editorial.intro,
          whatItDoes: editorial.whatItDoes,
          example: editorial.example,
          formats: editorial.formats,
          limitations: editorial.limitations,
          relatedSlugs: editorial.relatedSlugs,
          relatedBlogSlugs: editorial.relatedBlogSlugs,
        }
      : {}),
  };
});

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getToolsByCategory(slug: string): ToolDefinition[] {
  return TOOLS.filter((t) => t.category === slug);
}

export function getRelatedTools(tool: ToolDefinition, count = 4): ToolDefinition[] {
  const explicit: ToolDefinition[] = [];
  const seen = new Set<string>([tool.slug]);
  if (tool.relatedSlugs && tool.relatedSlugs.length > 0) {
    for (const slug of tool.relatedSlugs) {
      if (seen.has(slug)) continue;
      const found = getToolBySlug(slug);
      if (found) {
        explicit.push(found);
        seen.add(slug);
      }
    }
  }
  const sameCategory = TOOLS.filter((t) => t.category === tool.category && !seen.has(t.slug));
  const others = TOOLS.filter((t) => t.category !== tool.category && t.popular && !seen.has(t.slug));
  return [...explicit, ...sameCategory, ...others].slice(0, count);
}
