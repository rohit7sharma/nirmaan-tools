import type { ToolFaq } from './catalog';

export interface ToolExample {
  title: string;
  input: string;
  output: string;
}

export interface ToolFormats {
  input: string;
  output: string;
  maxSize: string;
}

export interface ToolEditorialContent {
  intro: string;
  whatItDoes: string;
  steps: string[];
  example?: ToolExample;
  formats: ToolFormats;
  limitations: string[];
  faqs: ToolFaq[];
  relatedSlugs: string[];
  relatedBlogSlugs?: string[];
}

/**
 * Verified editorial content for SEO Fix Batch 2A (first 10 PDF tools only).
 * Every technical detail, option, format, and limitation below is verified
 * directly against src/tools/PdfToolsEngine.tsx, src/components/DropZone.tsx,
 * and src/lib/format.ts.
 */
export const TOOL_CONTENT: Partial<Record<string, ToolEditorialContent>> = {
  'pdf-to-word': {
    intro:
      'PDF to Word turns text-based PDF reports, letters, and drafts into an editable .docx document directly inside your browser. It is useful when you need to copy, revise, or quote text from a PDF without manually retyping each page.',
    whatItDoes:
      'The tool reads selectable text from each page using pdfjs-dist, collapses extra spacing, and writes a clean .docx file via the docx library with one "Page N" heading and text paragraph per page. It also displays an on-page preview with Copy and Save .txt actions.',
    steps: [
      'Upload a text-based .pdf file (up to 25 MB) into the input drop zone.',
      'Click Process File to extract selectable text from every page in your browser.',
      'Review the extracted text preview and optionally copy it or save a plain .txt copy.',
      'Click Download Result to save the generated .docx file to your device.',
    ],
    example: {
      title: 'Extracting text from a 3-page project brief',
      input: 'project-brief.pdf (selectable text, 3 pages)',
      output: 'project-brief.docx containing headings "Page 1", "Page 2", and "Page 3" with each page’s extracted text ready to edit in Word or Google Docs.',
    },
    formats: {
      input: '.pdf (single file)',
      output: '.docx (plus optional .txt preview export)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Extracts selectable text only — original fonts, multi-column layouts, tables, headers/footers, and embedded images are not preserved.',
      'Scanned or image-only PDFs contain no text layer; pages without selectable text output a notice recommending PDF OCR instead.',
      'Password-protected PDFs cannot be parsed directly. Unlock authorized documents first using Unlock PDF.',
    ],
    faqs: [
      {
        question: 'Does PDF to Word keep the exact layout, fonts, and tables of my PDF?',
        answer:
          'No. It uses pdfjs-dist to extract selectable text into plain editable paragraphs grouped under "Page N" headings in the .docx file, so complex layouts, columns, tables, and embedded images are not preserved.',
      },
      {
        question: 'What happens if I upload a scanned or photo-based PDF?',
        answer:
          'Pages without selectable text cannot be read by text extraction and display a message pointing you to PDF OCR. Run PDF OCR first to extract text from scanned pages using Tesseract.',
      },
      {
        question: 'Can I also grab plain text without opening Microsoft Word?',
        answer:
          'Yes. After processing finishes, an extracted text preview appears directly on the page with one-click Copy and Save .txt buttons alongside the .docx download.',
      },
      {
        question: 'What is the maximum PDF file size accepted?',
        answer:
          'The uploader accepts one .pdf file up to 25 MB. Very large or encrypted PDFs may fail to load in browser memory.',
      },
    ],
    relatedSlugs: ['word-to-pdf', 'pdf-ocr', 'pdf-to-excel', 'merge-pdf'],
  },

  'word-to-pdf': {
    intro:
      'Word to PDF converts plain text inside modern .docx documents into a paginated A4 or US Letter PDF right in your browser. It is handy for quickly turning text drafts, meeting notes, or simple handouts into a shareable PDF without installing desktop office software.',
    whatItDoes:
      'The converter reads your .docx file with mammoth.extractRawText to extract raw paragraph text, wraps lines in standard Helvetica (11 pt, 16 pt line height, 48 pt margins), and paginates the output using pdf-lib. It also previews the first 2,000 characters with Copy and Save .txt options.',
    steps: [
      'Upload a single .docx Word file (up to 25 MB) into the input area.',
      'Choose your output page size: A4 (default) or US Letter.',
      'Click Process File to extract raw text and paginate it into a PDF locally.',
      'Download the generated .pdf file or copy the extracted text preview.',
    ],
    example: {
      title: 'Turning meeting notes into a printable handout',
      input: 'weekly-notes.docx (A4 selected)',
      output: 'weekly-notes.pdf with wrapped 11 pt Helvetica text, 48 pt margins, and automatic page breaks.',
    },
    formats: {
      input: '.docx only (legacy .doc not accepted)',
      output: '.pdf (plus optional .txt preview export)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Uses mammoth.extractRawText — rich Word formatting, custom fonts, tables, images, headers, footers, and exact page breaks are not preserved.',
      'Text wrapping currently strips non-ASCII characters outside printable ASCII (0x20–0x7E), so accented letters, emoji, or non-Latin scripts may be omitted in the output PDF.',
      'Only modern .docx files are accepted; older binary .doc files must be re-saved as .docx first.',
    ],
    faqs: [
      {
        question: 'Does Word to PDF preserve exact Word layouts, images, and tables?',
        answer:
          'No. It uses mammoth.extractRawText to pull plain text from the .docx file and lays it out in clean Helvetica 11 pt paragraphs with 48 pt margins. Images, tables, colors, and custom styles are not preserved.',
      },
      {
        question: 'Which Word file formats are supported?',
        answer:
          'Only .docx files up to 25 MB are accepted. Legacy .doc files are rejected by the uploader and need to be saved as .docx before converting.',
      },
      {
        question: 'Can it convert Hindi, accented characters, or emojis in my document?',
        answer:
          'Not reliably in the PDF output right now. Standard PDF Helvetica encoding in this tool strips characters outside printable ASCII during line wrapping, though they may appear in the raw text preview.',
      },
      {
        question: 'Which PDF page sizes can I choose?',
        answer:
          'You can select either A4 (default) or US Letter before clicking Process File.',
      },
    ],
    relatedSlugs: ['pdf-to-word', 'merge-pdf', 'add-page-numbers-pdf', 'compress-pdf'],
  },

  'pdf-to-excel': {
    intro:
      'PDF to Excel extracts selectable text lines from text-based PDFs and organizes them into an .xlsx workbook. It is useful for pulling simple tabular reports, statements, or line-item lists out of PDFs so you can filter or clean them in Excel or Google Sheets.',
    whatItDoes:
      'Using pdfjs-dist, the tool collects text items with their X/Y coordinates, groups items within 4-unit vertical buckets into rows sorted top-to-bottom and left-to-right, and exports an "Extracted" worksheet starting with columns Page, Line, and Content followed by each cell token.',
    steps: [
      'Upload a text-based .pdf file (up to 25 MB) into the drop zone.',
      'Click Process File to group aligned text items into spreadsheet rows.',
      'Download the generated .xlsx workbook using Download Result.',
      'Open the Extracted sheet in Excel, LibreOffice Calc, or CSV Viewer to review or tidy columns.',
    ],
    example: {
      title: 'Pulling invoice line items into Excel',
      input: 'monthly-summary.pdf (aligned text rows)',
      output: 'monthly-summary.xlsx with an "Extracted" sheet containing Page, Line, and horizontally ordered text columns.',
    },
    formats: {
      input: '.pdf (single file)',
      output: '.xlsx (single worksheet named "Extracted")',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Works only on PDFs with selectable text. Scanned or image-only PDFs require PDF OCR first because they contain no text layer.',
      'Row grouping relies on 4-unit Y-coordinate alignment; slightly skewed text, wrapped multi-line cells, or complex merged headers may split across unexpected rows or columns.',
      'Formulas, borders, cell colors, and embedded charts are not carried over into the exported workbook.',
    ],
    faqs: [
      {
        question: 'How does PDF to Excel decide which text belongs in the same row?',
        answer:
          'It reads text coordinates from pdfjs-dist, groups items whose vertical position rounds to the same 4-unit bucket, orders rows from top to bottom, and places text items left to right across columns.',
      },
      {
        question: 'Why did my scanned PDF produce an almost empty spreadsheet?',
        answer:
          'Scanned PDFs are images without selectable text. Run your file through PDF OCR first to extract readable text from scanned pages.',
      },
      {
        question: 'Will merged cells or multi-line table descriptions match perfectly?',
        answer:
          'Not always. Wrapped descriptions, rotated tables, or misaligned borders can shift columns, so plan to inspect and clean headers in Excel, Google Sheets, or CSV Viewer.',
      },
      {
        question: 'What is the file format and size limit?',
        answer:
          'You can upload one .pdf up to 25 MB and download a standard .xlsx workbook containing a worksheet named "Extracted".',
      },
    ],
    relatedSlugs: ['excel-to-csv', 'csv-viewer', 'pdf-to-word', 'pdf-ocr'],
    relatedBlogSlugs: ['clean-and-merge-csv-excel-reports'],
  },

  'pdf-to-jpg': {
    intro:
      'PDF to JPG converts every page of a PDF into sharp JPG images directly in your browser. It is ideal when you need slide previews, social media thumbnails, or shareable image copies of individual pages.',
    whatItDoes:
      'Each page is rendered via pdfjs-dist onto a white-backed HTML Canvas at your selected resolution scale (1.0× to 3.0×, default 1.8×) and encoded as JPEG at 0.88 quality. You can download individual page JPGs from the preview grid or grab all pages together in one ZIP bundle.',
    steps: [
      'Upload a .pdf file (up to 25 MB) into the input area.',
      'Adjust the Render resolution scale slider from 1.0× to 3.0× (default 1.8×) based on sharpness needs.',
      'Click Process File to render every page into JPEG images locally.',
      'Save individual pages from the preview grid or click Download Result for the complete .zip archive.',
    ],
    example: {
      title: 'Exporting a 4-page brochure as JPG slides',
      input: 'brochure.pdf (4 pages, scale set to 2.0×)',
      output: 'brochure-images.zip containing brochure-page-1.jpg through brochure-page-4.jpg, plus individual Save JPG buttons.',
    },
    formats: {
      input: '.pdf (single file)',
      output: '.jpg previews + .zip archive of all pages',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Only the render resolution scale (1.0×–3.0× in 0.2× steps) is configurable; JPEG quality is fixed at 0.88.',
      'High scale settings (2.6×–3.0×) on PDFs with many pages increase browser memory usage and rendering time.',
      'Outputs flat JPG images on a white background — transparent PDF backgrounds become solid white and text is no longer selectable.',
    ],
    faqs: [
      {
        question: 'Can I adjust both JPEG quality and resolution scale?',
        answer:
          'You can adjust the render resolution scale slider from 1.0× to 3.0× (default 1.8×) in 0.2× steps. JPEG compression quality is fixed at 0.88 inside the renderer.',
      },
      {
        question: 'How do I download a single page instead of the whole ZIP?',
        answer:
          'After conversion completes, a preview grid appears below the result banner with a Save JPG button under every rendered page, alongside the Download Result button for the full ZIP.',
      },
      {
        question: 'Which scale should I pick for sharp text without huge files?',
        answer:
          'The default 1.8× scale balances crisp text and manageable file sizes for most screens. Use 2.4×–3.0× when you need larger pixel dimensions for close inspection or cropping.',
      },
      {
        question: 'Why does a large PDF slow down at 3.0× scale?',
        answer:
          'Each page is rasterized on an HTML Canvas in browser memory, so higher scale multiplies pixel count quickly. Lower the scale closer to 1.2×–1.6× if your device runs low on memory.',
      },
    ],
    relatedSlugs: ['jpg-to-pdf', 'image-compressor', 'split-pdf', 'compress-pdf'],
    relatedBlogSlugs: ['compress-pdf-without-losing-readability'],
  },

  'jpg-to-pdf': {
    intro:
      'JPG to PDF combines one or more photos, receipts, or scanned pages into a single multi-page PDF. It runs locally in your browser so you can sequence images cleanly and download a print-ready A4 or US Letter document.',
    whatItDoes:
      'The tool loads each uploaded image onto a white-backed canvas, encodes it as JPEG at 0.9 quality, and centers it on either an A4 or US Letter page with a 20 pt margin using pdf-lib. Images are scaled down to fit the page when larger than the printable area and never upscaled past their natural pixel size.',
    steps: [
      'Upload one or more JPG, JPEG, PNG, or WebP images (up to 25 MB each).',
      'Use the up and down arrow buttons in the file list to arrange pages in your desired order.',
      'Select A4 or US Letter from the Page size dropdown.',
      'Click Process File, then download the combined nirmaan-photos.pdf file.',
    ],
    example: {
      title: 'Submitting 3 receipt photos as one expense PDF',
      input: 'receipt-1.jpg, receipt-2.png, receipt-3.webp (A4 selected)',
      output: 'nirmaan-photos.pdf with 3 centered pages in the exact order shown in your upload list.',
    },
    formats: {
      input: '.jpg, .jpeg, .png, .webp (multiple images, image/*)',
      output: '.pdf (nirmaan-photos.pdf)',
      maxSize: '25 MB per image file',
    },
    limitations: [
      'Transparent PNG or WebP areas are flattened onto a solid white background because each image is encoded as JPEG (0.9 quality) before embedding.',
      'Small images are not enlarged to fill the entire page; they render centered at their natural size inside 20 pt margins.',
      'Uploading many high-resolution images at once uses significant browser memory during canvas conversion.',
    ],
    faqs: [
      {
        question: 'Which image formats are supported besides JPG?',
        answer:
          'The uploader accepts .jpg, .jpeg, .png, .webp, and other browser-readable image/* formats, each up to 25 MB.',
      },
      {
        question: 'Can I reorder images before creating the PDF?',
        answer:
          'Yes. When two or more images are added, up and down arrow buttons appear next to each filename so you can set the exact page sequence before clicking Process File.',
      },
      {
        question: 'What happens to transparent backgrounds in PNG or WebP images?',
        answer:
          'Each image is drawn onto a white canvas and encoded as JPEG (0.9 quality) before embedding into the PDF, so transparent areas become solid white.',
      },
      {
        question: 'Will my image be stretched or cropped to fit A4 or US Letter?',
        answer:
          'No. Images keep their aspect ratio, fit within 20 pt page margins, and are centered without cropping or upscaling past their original dimensions.',
      },
    ],
    relatedSlugs: ['pdf-to-jpg', 'image-to-pdf', 'merge-pdf', 'compress-pdf'],
    relatedBlogSlugs: ['webp-vs-jpg-vs-png-speed-guide'],
  },

  'merge-pdf': {
    intro:
      'Merge PDF joins two or more PDF documents into a single ordered file without uploading them to a remote server. It is useful for combining contracts, invoices, school assignments, or appendices into one submission.',
    whatItDoes:
      'Using pdf-lib, the tool loads each uploaded PDF and copies its pages in sequence into a new PDFDocument. Unlike canvas-based tools, Merge PDF copies original PDF pages directly rather than rasterizing them to images, preserving selectable text and page layout.',
    steps: [
      'Upload at least two .pdf files (up to 25 MB each) into the drop zone.',
      'Reorder the documents using the up and down arrow buttons until the sequence is correct.',
      'Click Process File to copy every page into one combined PDF in your browser.',
      'Click Download Result to save nirmaan-merged.pdf to your device.',
    ],
    example: {
      title: 'Building a single application packet',
      input: 'cover-letter.pdf (1 page) + resume.pdf (2 pages) + portfolio.pdf (4 pages)',
      output: 'nirmaan-merged.pdf containing all 7 pages in that exact order.',
    },
    formats: {
      input: '.pdf (minimum 2 files required)',
      output: '.pdf (nirmaan-merged.pdf)',
      maxSize: '25 MB per PDF file',
    },
    limitations: [
      'Requires at least two PDF files; processing throws an error if only one file is selected.',
      'Password-protected or encrypted PDFs cannot be loaded directly — unlock authorized files first in Unlock PDF.',
      'Very large combined sets process inside browser memory, so combining many oversized PDFs on low-RAM mobile devices may fail.',
    ],
    faqs: [
      {
        question: 'Does Merge PDF turn my pages into blurry images?',
        answer:
          'No. It copies the original PDF pages directly using pdf-lib, so vector text, fonts, and embedded graphics stay intact instead of being rasterized to JPG.',
      },
      {
        question: 'How do I control the order of the merged PDF?',
        answer:
          'Use the up and down arrow buttons beside each uploaded file to arrange them top to bottom. Pages are appended in that exact order.',
      },
      {
        question: 'Can I merge a password-protected PDF?',
        answer:
          'Not directly. Encrypted PDFs fail to load in pdf-lib — if you own or are authorized to access the file, decrypt it first with Unlock PDF using its valid password.',
      },
      {
        question: 'How many files can I merge and what is the size limit?',
        answer:
          'You must upload at least 2 .pdf files, and each individual file is limited to 25 MB by the uploader. Total capacity depends on your device’s available browser memory.',
      },
    ],
    relatedSlugs: ['split-pdf', 'reorder-pdf-pages', 'delete-pdf-pages', 'compress-pdf'],
    relatedBlogSlugs: ['compress-pdf-without-losing-readability'],
  },

  'split-pdf': {
    intro:
      'Split PDF separates selected pages from a PDF or breaks every page into its own standalone file. It is practical when you only need to share specific chapters, sign a single page, or archive individual invoices separately.',
    whatItDoes:
      'Using pdf-lib copyPages, Split PDF copies pages without rasterizing them. In "Extract page range" mode it writes one new PDF containing your selected pages; in "Split every page to ZIP" mode it creates one PDF per page and bundles them via JSZip.',
    steps: [
      'Upload a single .pdf file (up to 25 MB) into the drop zone.',
      'Choose either "Extract page range" or "Split every page to ZIP".',
      'If extracting a range, type comma-separated pages or hyphenated ranges (for example: 1-3, 5).',
      'Click Process File and download either the extracted .pdf or the .zip archive.',
    ],
    example: {
      title: 'Extracting only the signature pages from a contract',
      input: 'contract.pdf (10 pages), range entered: 1-2, 10',
      output: 'contract-extracted.pdf containing pages 1, 2, and 10 with original text preserved.',
    },
    formats: {
      input: '.pdf (single file)',
      output: '.pdf (range mode) or .zip of single-page PDFs (split-all mode)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Range parsing uses comma-separated numbers and hyphenated ranges (e.g., 1-3, 5). Out-of-range page numbers are ignored, and an empty valid set returns an error.',
      'Duplicate pages in a range are deduplicated and extracted pages are always sorted in ascending order — use Reorder PDF Pages if you need a custom sequence or repeated pages.',
      'Password-protected PDFs cannot be split without unlocking them first.',
    ],
    faqs: [
      {
        question: 'What page-range syntax does Split PDF accept?',
        answer:
          'Enter comma-separated single page numbers and hyphenated ranges such as 1-3, 5 or 2, 4-6, 9. The parser deduplicates overlapping pages and outputs them in ascending numerical order.',
      },
      {
        question: 'How can I split a PDF into individual one-page files?',
        answer:
          'Select "Split every page to ZIP" and click Process File. The tool generates one single-page PDF per page (named basename-page-N.pdf) and packs them into a single ZIP download.',
      },
      {
        question: 'Can Split PDF reverse or duplicate pages like "3, 1, 1"?',
        answer:
          'No — Split PDF deduplicates and sorts extracted pages in ascending order. Use Reorder PDF Pages when you want custom ordering or repeated pages.',
      },
      {
        question: 'Does splitting keep original selectable text and hyperlinks?',
        answer:
          'Pages are copied directly using pdf-lib rather than converted to images, so selectable text and original page contents remain intact.',
      },
    ],
    relatedSlugs: ['merge-pdf', 'delete-pdf-pages', 'reorder-pdf-pages', 'compress-pdf'],
  },

  'compress-pdf': {
    intro:
      'Compress PDF reduces the file size of heavy scanned documents, slide decks, and photo-rich PDFs so they fit email attachment limits or portal upload caps. Choose between three presets depending on how sharp the output needs to look.',
    whatItDoes:
      'Each page is rendered through pdfjs-dist onto a white-backed canvas, re-encoded as a JPEG image, and rebuilt into a new PDF via pdf-lib at the original page dimensions. Profiles control render scale and JPEG quality: Light (1.5×, 0.78), Balanced (1.15×, 0.58), and Maximum compression (0.85×, 0.42). If the rebuilt file is not smaller, your original PDF is kept.',
    steps: [
      'Upload a .pdf file (up to 25 MB) into the input area.',
      'Pick a compression profile: Light (highest clarity), Balanced (recommended), or Maximum compression.',
      'Click Process File to rebuild each page at the selected scale and JPEG quality.',
      'Review the output size delta (or original-retained notice) and click Download Result.',
    ],
    example: {
      title: 'Shrinking a scanned report for an email attachment',
      input: 'scan-report.pdf (Balanced profile: 1.15× scale, JPEG quality 0.58)',
      output: 'scan-report-compressed.pdf (or scan-report-original.pdf with an amber notice if already smaller than the re-encoded copy).',
    },
    formats: {
      input: '.pdf (single file)',
      output: '.pdf (rasterized compressed copy, or original retained if smaller)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Important: Pages are rasterized to JPEG images during compression. Text in the compressed output will no longer be selectable or searchable, and interactive form fields, bookmarks, or clickable links are not preserved.',
      'Text-only PDFs that are already small often grow larger when rasterized — when output bytes are greater than or equal to the original size, the tool automatically retains your original file.',
      'Fine print or small chart labels may blur under Maximum compression (0.85× scale, 0.42 quality). Inspect the result before sending.',
    ],
    faqs: [
      {
        question: 'Will text still be selectable after compressing a PDF?',
        answer:
          'No. Because this tool renders each page onto a canvas and re-embeds it as a JPEG image to reduce image-heavy PDF sizes, text in a newly compressed copy is rasterized and no longer selectable or searchable. Keep your original PDF if you need selectable text.',
      },
      {
        question: 'What are the exact differences between Light, Balanced, and Maximum?',
        answer:
          'Light renders pages at 1.5× scale with 0.78 JPEG quality, Balanced uses 1.15× scale with 0.58 quality, and Maximum uses 0.85× scale with 0.42 quality.',
      },
      {
        question: 'Why did the tool return my original file instead of a smaller PDF?',
        answer:
          'If the JPEG-rebuilt PDF turns out equal to or larger than your input file — which is common with already-optimized or text-only PDFs — the tool shows an amber notice and returns your original file untouched.',
      },
      {
        question: 'Are links, bookmarks, or PDF form fields preserved?',
        answer:
          'No. Rasterizing pages to JPEG creates flat image pages, so bookmarks, form fields, annotations, and clickable hyperlinks are dropped in compressed output.',
      },
    ],
    relatedSlugs: ['merge-pdf', 'split-pdf', 'pdf-to-jpg', 'image-compressor'],
    relatedBlogSlugs: ['compress-pdf-without-losing-readability'],
  },

  'unlock-pdf': {
    intro:
      'Unlock PDF creates a password-free copy of an encrypted PDF when you already know its valid document password and are legally authorized to remove it. It runs locally in your browser so neither the file nor the password is sent to any server.',
    whatItDoes:
      'After you enter the valid password and check the authorization confirmation box, the tool decrypts the document locally with pdfjs-dist, renders each unlocked page onto a white-backed canvas (1.8× scale, JPEG quality 0.9), and saves an unencrypted PDF via pdf-lib.',
    steps: [
      'Upload the password-protected .pdf file (up to 25 MB).',
      'Type the existing valid document password in the Document password field.',
      'Tick the checkbox confirming you own or are legally authorized to remove the password.',
      'Click Process File and download the unlocked copy (basename-unlocked.pdf).',
    ],
    example: {
      title: 'Saving a readable copy of your own bank statement',
      input: 'statement-locked.pdf + valid owner/user password + authorization checkbox checked',
      output: 'statement-locked-unlocked.pdf that opens without prompting for a password.',
    },
    formats: {
      input: '.pdf (encrypted, with valid password)',
      output: '.pdf (unencrypted rasterized copy)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Authorized unlock only — this tool never cracks, guesses, brute-forces, or bypasses unknown PDF passwords.',
      'Both the valid document password and the authorization confirmation checkbox are required before processing runs.',
      'Because unlocked pages are rendered through canvas to JPEG (1.8× scale, 0.9 quality) and re-saved, selectable text becomes rasterized and file size may increase compared to the original PDF.',
    ],
    faqs: [
      {
        question: 'Does this crack or bypass unknown PDF passwords?',
        answer:
          'No. It only decrypts PDF files when you confirm ownership or legal authorization and enter the valid existing document password. It does not guess or brute-force passwords.',
      },
      {
        question: 'Is my PDF password sent to a server or stored anywhere?',
        answer:
          'No. Decryption runs locally in your browser via pdfjs-dist inside component state memory and is not saved or transmitted to any remote server.',
      },
      {
        question: 'Why is the authorization checkbox required?',
        answer:
          'The confirmation checkbox ensures you explicitly attest that you own or have permission to decrypt the document before an unencrypted copy is exported.',
      },
      {
        question: 'Will the unlocked PDF keep selectable text?',
        answer:
          'No. In the current implementation, each decrypted page is rendered onto a canvas at 1.8× scale and embedded as JPEG (0.9 quality) into a new PDF, so text is flattened to images and output file size can be larger.',
      },
    ],
    relatedSlugs: ['merge-pdf', 'split-pdf', 'compress-pdf', 'rotate-pdf'],
  },

  'pdf-ocr': {
    intro:
      'PDF OCR uses open-source Tesseract.js to recognize printed English text inside scanned PDFs, receipts, and photographs directly in your browser. It helps turn non-selectable image documents into copyable text you can search, edit, or save as a .txt file.',
    whatItDoes:
      'The tool initializes an English Tesseract OCR worker (createWorker("eng")). Images are recognized directly; PDF pages are rendered via pdfjs-dist onto a canvas at 1.8× scale before recognition, up to the configured Max PDF pages limit (default 3 pages, range 1–10).',
    steps: [
      'Upload a scanned .pdf or an image file (.png, .jpg, .jpeg, or .webp) up to 25 MB.',
      'For PDFs, set Max PDF pages to scan (defaults to 3; adjustable from 1 to 10).',
      'Click Process File and wait for the browser OCR engine to recognize each page.',
      'Review the extracted text preview, copy it, or download the generated .txt file.',
    ],
    example: {
      title: 'Extracting text from a 2-page scanned invoice',
      input: 'scanned-invoice.pdf (Max PDF pages: 3)',
      output: 'scanned-invoice-ocr.txt with "--- Page 1 ---" and "--- Page 2 ---" sections plus on-page text preview.',
    },
    formats: {
      input: '.pdf, .png, .jpg, .jpeg, .webp',
      output: '.txt (plus on-page Copy preview)',
      maxSize: '25 MB per file',
    },
    limitations: [
      'Default PDF page limit is 3 pages (adjustable up to 10 pages max) because client-side OCR is CPU-intensive in browser tabs.',
      'Configured with the English Tesseract model ("eng") only — non-English scripts and heavy handwriting may produce inaccurate results.',
      'First run downloads Tesseract worker/language assets into the browser if not already cached, so an internet connection may be required on first load.',
    ],
    faqs: [
      {
        question: 'Why does PDF OCR default to 3 pages and cap at 10?',
        answer:
          'Running Tesseract OCR in browser memory requires significant CPU time per rendered page. Defaulting to 3 pages (adjustable between 1 and 10) keeps runs responsive; for longer PDFs, split the file first with Split PDF.',
      },
      {
        question: 'Which file types can I run OCR on?',
        answer:
          'You can upload a single .pdf, .png, .jpg, .jpeg, or .webp file up to 25 MB. Image files are recognized directly, while PDF pages are rendered at 1.8× scale first.',
      },
      {
        question: 'Which languages does PDF OCR recognize?',
        answer:
          'The worker is currently initialized with the English ("eng") Tesseract model. Printed, upright, high-contrast English text gives the most reliable results.',
      },
      {
        question: 'What output format does PDF OCR download?',
        answer:
          'It outputs an on-page extracted text preview with Copy and Save .txt actions, and packages the full text into a downloadable .txt file.',
      },
    ],
    relatedSlugs: ['pdf-to-word', 'pdf-to-excel', 'image-compressor', 'compress-pdf'],
  },
};
