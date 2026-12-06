/**
 * ReadOra TypeScript Definitions
 */

export type BookFormat = 'PDF' | 'EPUB' | 'TXT';

export interface Book {
  id: string;
  title: string;
  author: string;
  originalFilename: string;
  format: BookFormat;
  fileSizeBytes: number;
  fileUri: string;
  relativePath: string;
  addedAt: string;
  lastReadAt?: string;
  coverUri?: string;
  totalPages?: number;
  currentPage?: number;
  progressPercent: number;
  lastLocationJson?: string;
}

export type SortOption = 'recent' | 'title' | 'size';

export interface PickedDocument {
  name: string;
  uri: string;
  size: number;
  mimeType?: string;
  rawFile?: any;
}

export type ImportResult =
  | { success: true; book: Book; isDuplicate?: boolean }
  | { success: false; canceled?: boolean; error?: string; reason?: string };

export interface Bookmark {
  id: string;
  bookId: string;
  page: number;
  title?: string;
  createdAt: string;
}

export interface Chapter {
  id: string;
  title: string;
  href?: string;
  contentHtml?: string;
  isFrontMatter?: boolean;
}

export type ReadingMode = 'paged' | 'scroll';

export interface ReadingSessionStats {
  readingStreakDays: number;
  totalReadingMinutes: number;
  booksCompletedCount: number;
  weeklyActivity: { day: string; minutes: number; completed: boolean }[];
  currentBook?: {
    id: string;
    title: string;
    progressPercent: number;
    format: BookFormat;
    coverUri?: string;
  };
}

export type ThemeMode = 'midnight' | 'obsidian' | 'forest' | 'sepia' | 'ivory';

export type StoryCardThemeId = 'midnight' | 'forest' | 'crimson' | 'sepia' | 'ivory';

export type ReadingStatusTag = 'reading' | 'finished' | 'streak' | 'quote';

export interface UserPreferences {
  themeMode: ThemeMode;
  fontSize: number;
  fontFamily: 'serif' | 'sans' | 'default' | 'mono';
  lineSpacing: 'compact' | 'normal' | 'relaxed' | 'loose';
  readingMode: ReadingMode;
  focusModeEnabled?: boolean;
  dndShieldEnabled?: boolean;
  lastHighlightColor?: string;
}

// ==========================================
// Standardized Location Indexing (Phase A)
// ==========================================

export interface PdfLocation {
  format: 'PDF';
  pageNumber: number; // 1-based page index (PDF.js standard)
  totalPages: number;
  zoom?: number;
}

export interface EpubLocation {
  format: 'EPUB';
  chapterIndex: number; // 0-based chapter index
  scrollPercent: number; // 0-100 float vertical scroll progress within chapter
  totalChapters: number;
  chapterHref?: string;
  chapterId?: string;
}

export interface TxtLocation {
  format: 'TXT';
  pageIndex: number; // 0-based page chunk index
  charOffset: number; // 0-based absolute character offset in normalized text
  totalPages: number;
  readingMode: ReadingMode;
}

export type BookLocation = PdfLocation | EpubLocation | TxtLocation;

export function serializeLocation(location: BookLocation): string {
  return JSON.stringify(location);
}

export function parseLocation(rawJson?: string | null): BookLocation | null {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed && typeof parsed === 'object' && parsed.format) {
      return parsed as BookLocation;
    }
  } catch {
    // Return null if invalid JSON
  }
  return null;
}

// ==========================================
// Text Highlights & Underlines (Phase C)
// ==========================================

export type AnnotationType = 'highlight' | 'underline';

export const HIGHLIGHT_COLORS = [
  { name: 'Gold', hex: '#F5D061', darkHex: '#C59A3D' },
  { name: 'Emerald', hex: '#86EFAC', darkHex: '#10B981' },
  { name: 'Sky', hex: '#93C5FD', darkHex: '#3B82F6' },
  { name: 'Rose', hex: '#F472B6', darkHex: '#EC4899' },
  { name: 'Purple', hex: '#C084FC', darkHex: '#A855F7' },
  { name: 'Coral', hex: '#FB923C', darkHex: '#EA580C' },
  { name: 'Teal', hex: '#5EEAD4', darkHex: '#0D9488' },
  { name: 'Amber', hex: '#FCD34D', darkHex: '#D97706' },
  { name: 'Crimson', hex: '#FCA5A5', darkHex: '#DC2626' },
  { name: 'Mint', hex: '#A3E635', darkHex: '#65A30D' },
];

export interface Annotation {
  id: string;
  bookId: string;
  type: AnnotationType;
  color: string; // hex color e.g. '#F5D061'
  selectedText: string;
  note?: string;
  pageNumber?: number; // 1-based page index (PDF/TXT)
  chapterIndex?: number; // 0-based chapter index (EPUB)
  locationJson: string; // format-specific anchor data
  createdAt: string;
}

export interface PdfAnnotationLocation {
  format: 'PDF';
  pageNumber: number;
  rects: {
    left: number; // percentage of page width (0 to 1)
    top: number; // percentage of page height (0 to 1)
    width: number; // percentage of page width (0 to 1)
    height: number; // percentage of page height (0 to 1)
  }[];
}

export interface EpubAnnotationLocation {
  format: 'EPUB';
  chapterIndex: number;
  textSnippet: string;
  startOffset?: number;
  endOffset?: number;
  containerSelector?: string;
}

export interface TxtAnnotationLocation {
  format: 'TXT';
  startChar: number; // absolute 0-based character offset in book
  endChar: number;
  pageIndex: number;
}
