import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
  Pressable,
  AppState,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { getAppTheme } from '@/constants/themes';
import { useAppTheme } from '@/context/ThemeContext';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { ReadingStoryModal } from '@/components/story/ReadingStoryModal';
import {
  activateFocusDnd,
  deactivateFocusDnd,
  getFocusDndStatus,
  openFocusDndSettings,
  FocusDndStatus,
} from '@/services/focusModeService';
import { FontSize, FontWeight } from '@/constants/typography';
import {
  Book,
  Bookmark,
  UserPreferences,
  BookLocation,
  PdfLocation,
  EpubLocation,
  TxtLocation,
  Annotation,
  parseLocation,
  serializeLocation,
} from '@/types';
import {
  getBookById,
  updateReadingProgress,
  getBookmarks,
  addBookmark,
  deleteBookmark,
  getAnnotations,
  addAnnotation,
  deleteAnnotation,
  updateAnnotationNote,
  recordReadingSession,
} from '@/services/libraryDatabaseService';
import { updateStoreBookProgress } from '@/context/LibraryContext';
import { loadPreferences, savePreferences, DEFAULT_PREFERENCES } from '@/services/preferencesService';
import { loadTxtBook, ParsedTxt } from '@/services/txtService';
import { parseEpub, ParsedEpub } from '@/services/epubService';
import { ReaderHeader } from '@/components/reader/ReaderHeader';
import { ReaderFooter } from '@/components/reader/ReaderFooter';
import { ReaderControlsModal } from '@/components/reader/ReaderControlsModal';
import { ReaderTocModal, TocItem } from '@/components/reader/ReaderTocModal';
import { ReaderSearchModal, BookSearchMatch } from '@/components/reader/ReaderSearchModal';
import { TxtReaderView } from '@/components/reader/TxtReaderView';
import { EpubReaderView } from '@/components/reader/EpubReaderView';
import { PdfReaderView } from '@/components/reader/PdfReaderView';

export default function ReaderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, page: targetPageParam } = useLocalSearchParams<{ id: string; page?: string }>();
  const { updateAppPreferences } = useAppTheme();

  // State
  const [book, setBook] = useState<Book | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState<boolean>(false);
  const [storyQuote, setStoryQuote] = useState<string | null>(null);

  // Reading Navigation State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [progressPercent, setProgressPercent] = useState<number>(0);

  // EPUB / TXT Specific Content
  const [epubData, setEpubData] = useState<ParsedEpub | null>(null);
  const [txtData, setTxtData] = useState<ParsedTxt | null>(null);
  const [currentChapterIndex, setCurrentChapterIndex] = useState<number>(0);

  // Overlay & Modals
  const [overlayVisible, setOverlayVisible] = useState<boolean>(true);
  const [isControlsOpen, setIsControlsOpen] = useState<boolean>(false);
  const [isTocOpen, setIsTocOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<BookSearchMatch[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [pdfSearchRequest, setPdfSearchRequest] = useState<{ id: number; query: string } | null>(
    null
  );
  const searchReqIdRef = useRef<number>(0);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [undoStack, setUndoStack] = useState<
    { kind: 'add' | 'delete'; annotation: Annotation }[]
  >([]);
  const [redoStack, setRedoStack] = useState<
    { kind: 'add' | 'delete'; annotation: Annotation }[]
  >([]);
  const [dndStatus, setDndStatus] = useState<FocusDndStatus>(() => getFocusDndStatus());
  const [dndBannerDismissed, setDndBannerDismissed] = useState<boolean>(false);

  // Session tracking timer, location references, and progress debounce
  const sessionStartRef = useRef<number>(0);
  const bookRef = useRef<Book | null>(null);
  const pageRef = useRef<number>(1);
  const totalRef = useRef<number>(1);
  const debounceTimerRef = useRef<any>(null);

  // Precision Location Tracking
  const locationRef = useRef<BookLocation | null>(null);
  const [initialScrollPercent, setInitialScrollPercent] = useState<number>(0);
  const [initialZoom, setInitialZoom] = useState<number>(1.0);
  const zoomRef = useRef<number>(1.0);
  const epubDataRef = useRef<ParsedEpub | null>(null);
  const txtDataRef = useRef<ParsedTxt | null>(null);
  const prefsRef = useRef<UserPreferences>(preferences);
  const annotationsRef = useRef<Annotation[]>(annotations);
  const undoStackRef = useRef(undoStack);
  const redoStackRef = useRef(redoStack);
  const historyBusyRef = useRef(false);

  // Initialize session start timestamp
  useEffect(() => {
    sessionStartRef.current = Date.now();
  }, []);

  // Sync refs in effect
  useEffect(() => {
    bookRef.current = book;
    pageRef.current = currentPage;
    totalRef.current = totalPages;
    epubDataRef.current = epubData;
    txtDataRef.current = txtData;
    prefsRef.current = preferences;
    annotationsRef.current = annotations;
    undoStackRef.current = undoStack;
    redoStackRef.current = redoStack;
  }, [book, currentPage, totalPages, epubData, txtData, preferences, annotations, undoStack, redoStack]);

  // Debounced progress saver
  const scheduleDebouncedProgressSave = useCallback(
    (curP: number, totP: number, percent: number, loc?: BookLocation) => {
      const currentBook = bookRef.current;
      if (!currentBook) return;

      if (loc) {
        locationRef.current = loc;
      }

      const activeLocationJson = locationRef.current
        ? serializeLocation(locationRef.current)
        : undefined;

      // Update in-memory reactive store immediately for instantaneous UI sync
      updateStoreBookProgress(currentBook.id, curP, totP, percent, activeLocationJson);

      // Debounce writes to SQLite and AsyncStorage
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        updateReadingProgress(currentBook.id, curP, totP, percent, activeLocationJson).catch(() => {});
      }, 500);
    },
    []
  );

  // Persist session minutes and reading progress immediately on unmount or exit
  const saveSessionAndProgress = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const currentBook = bookRef.current;
    if (!currentBook) return;

    const elapsedMs = Date.now() - sessionStartRef.current;
    const elapsedMinutes = Math.max(0.1, Number((elapsedMs / (1000 * 60)).toFixed(1)));
    const curP = pageRef.current;
    const totP = totalRef.current;
    const percent = totP > 0 ? Math.min(100, Math.round((curP / totP) * 100)) : 0;
    const activeLocationJson = locationRef.current
      ? serializeLocation(locationRef.current)
      : undefined;

    // Immediately flush progress and session to SQLite
    updateStoreBookProgress(currentBook.id, curP, totP, percent, activeLocationJson);
    recordReadingSession(currentBook.id, elapsedMinutes).catch(() => {});
    updateReadingProgress(currentBook.id, curP, totP, percent, activeLocationJson).catch(() => {});
  }, []);

  // Annotations CRUD & Undo/Redo History Handlers (Phase C)
  const handleAddAnnotation = useCallback(
    async (ann: Omit<Annotation, 'id' | 'createdAt'>) => {
      try {
        const created = await addAnnotation(ann);
        setAnnotations((prev) => [...prev, created]);
        setUndoStack((prev) => [...prev, { kind: 'add', annotation: created }]);
        setRedoStack([]);
        if (ann.color && ann.color !== prefsRef.current.lastHighlightColor) {
          updateAppPreferences({ lastHighlightColor: ann.color })
            .then((updated) => setPreferences(updated))
            .catch(() => {});
        }
      } catch (err) {
        console.warn('[Reader] Failed to add annotation:', err);
      }
    },
    [updateAppPreferences]
  );

  const handleDeleteAnnotation = useCallback(async (annId: string) => {
    try {
      const target = annotationsRef.current.find((a) => a.id === annId);
      await deleteAnnotation(annId);
      setAnnotations((prev) => prev.filter((a) => a.id !== annId));
      if (target) {
        setUndoStack((prev) => [...prev, { kind: 'delete', annotation: target }]);
        setRedoStack([]);
      }
    } catch (err) {
      console.warn('[Reader] Failed to delete annotation:', err);
    }
  }, []);

  const handleUpdateAnnotationNote = useCallback(async (annId: string, note: string) => {
    try {
      await updateAnnotationNote(annId, note);
      setAnnotations((prev) =>
        prev.map((a) => (a.id === annId ? { ...a, note: note || undefined } : a))
      );
    } catch (err) {
      console.warn('[Reader] Failed to update annotation note:', err);
    }
  }, []);

  const handleUndoAnnotation = useCallback(async () => {
    if (historyBusyRef.current) return;
    const currentUndo = undoStackRef.current;
    if (currentUndo.length === 0) return;

    const entry = currentUndo[currentUndo.length - 1];
    historyBusyRef.current = true;
    try {
      if (entry.kind === 'add') {
        await deleteAnnotation(entry.annotation.id);
        setAnnotations((prev) => prev.filter((a) => a.id !== entry.annotation.id));
        setUndoStack((prev) => prev.slice(0, -1));
        setRedoStack((prev) => [...prev, entry]);
      } else {
        const { id: _oldId, createdAt: _oldCreatedAt, ...payload } = entry.annotation;
        const restored = await addAnnotation(payload);
        setAnnotations((prev) => [...prev, restored]);
        setUndoStack((prev) => prev.slice(0, -1));
        setRedoStack((prev) => [...prev, { kind: 'delete', annotation: restored }]);
      }
    } catch (err) {
      console.warn('[Reader] Undo failed:', err);
    } finally {
      historyBusyRef.current = false;
    }
  }, []);

  const handleRedoAnnotation = useCallback(async () => {
    if (historyBusyRef.current) return;
    const currentRedo = redoStackRef.current;
    if (currentRedo.length === 0) return;

    const entry = currentRedo[currentRedo.length - 1];
    historyBusyRef.current = true;
    try {
      if (entry.kind === 'add') {
        const { id: _oldId, createdAt: _oldCreatedAt, ...payload } = entry.annotation;
        const recreated = await addAnnotation(payload);
        setAnnotations((prev) => [...prev, recreated]);
        setRedoStack((prev) => prev.slice(0, -1));
        setUndoStack((prev) => [...prev, { kind: 'add', annotation: recreated }]);
      } else {
        await deleteAnnotation(entry.annotation.id);
        setAnnotations((prev) => prev.filter((a) => a.id !== entry.annotation.id));
        setRedoStack((prev) => prev.slice(0, -1));
        setUndoStack((prev) => [...prev, entry]);
      }
    } catch (err) {
      console.warn('[Reader] Redo failed:', err);
    } finally {
      historyBusyRef.current = false;
    }
  }, []);

  // 1. Initial Load: Book metadata, user preferences, bookmarks, and annotations
  useEffect(() => {
    let isMounted = true;

    async function initializeReader() {
      if (!id) {
        setLoadError('No book specified.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setLoadError(null);

        const [bookRecord, savedPrefs, savedBookmarks, savedAnnotations] = await Promise.all([
          getBookById(id),
          loadPreferences(),
          getBookmarks(id),
          getAnnotations(id),
        ]);

        if (!bookRecord) {
          throw new Error('Book not found in library.');
        }

        if (!isMounted) return;

        setBook(bookRecord);
        setPreferences(savedPrefs);
        setBookmarks(savedBookmarks);
        setAnnotations(savedAnnotations);

        // Parse saved precision location if available
        const savedLocation = parseLocation(bookRecord.lastLocationJson);
        locationRef.current = savedLocation;

        const requestedPage = targetPageParam ? Number(targetPageParam) : NaN;
        const hasRequestedPage = Number.isFinite(requestedPage) && requestedPage >= 1;

        const initialPage = hasRequestedPage
          ? Math.floor(requestedPage)
          : Math.max(1, bookRecord.currentPage || 1);
        const initialTotal = Math.max(1, bookRecord.totalPages || 1);
        setCurrentPage(initialPage);
        setTotalPages(initialTotal);
        setProgressPercent(bookRecord.progressPercent || 0);

        // 2. Parse book content according to format
        if (bookRecord.format === 'TXT') {
          const parsed = await loadTxtBook(bookRecord.fileUri, bookRecord.id);
          if (isMounted) {
            setTxtData(parsed);
            setTotalPages(parsed.totalPages);

            let targetPage = initialPage;
            if (!hasRequestedPage && savedLocation && savedLocation.format === 'TXT') {
              if (typeof savedLocation.pageIndex === 'number') {
                targetPage = Math.max(1, Math.min(parsed.totalPages, savedLocation.pageIndex + 1));
              } else if (typeof savedLocation.charOffset === 'number' && parsed.pageOffsets.length > 0) {
                let matchedIdx = 0;
                for (let i = 0; i < parsed.pageOffsets.length; i++) {
                  if (savedLocation.charOffset >= parsed.pageOffsets[i]) {
                    matchedIdx = i;
                  } else {
                    break;
                  }
                }
                targetPage = matchedIdx + 1;
              }
            }

            const validPage = Math.min(targetPage, parsed.totalPages);
            setCurrentPage(validPage);
            const pct = Math.round((validPage / parsed.totalPages) * 100);
            setProgressPercent(pct);

            const pageIdx = validPage - 1;
            const charOff = parsed.pageOffsets[pageIdx] ?? pageIdx * 1400;
            const txtLoc: TxtLocation = {
              format: 'TXT',
              pageIndex: pageIdx,
              charOffset: charOff,
              totalPages: parsed.totalPages,
              readingMode: savedPrefs.readingMode,
            };
            locationRef.current = txtLoc;
          }
        } else if (bookRecord.format === 'EPUB') {
          const parsed = await parseEpub(bookRecord.fileUri, bookRecord.id);
          if (isMounted) {
            setEpubData(parsed);
            setTotalPages(parsed.chapters.length);

            let validChapter = parsed.firstStoryChapterIndex;
            let initialScroll = 0;

            if (hasRequestedPage) {
              validChapter = Math.min(
                Math.max(0, Math.floor(requestedPage) - 1),
                parsed.chapters.length - 1
              );
              initialScroll = 0;
            } else if (savedLocation && savedLocation.format === 'EPUB') {
              validChapter = Math.min(
                Math.max(0, savedLocation.chapterIndex),
                parsed.chapters.length - 1
              );
              initialScroll = Math.max(0, Math.min(100, savedLocation.scrollPercent || 0));
            } else {
              const hasStoryProgress =
                (bookRecord.currentPage ?? 0) > parsed.firstStoryChapterIndex;
              validChapter = hasStoryProgress
                ? Math.min(
                    Math.max(0, initialPage - 1),
                    parsed.chapters.length - 1
                  )
                : Math.min(parsed.firstStoryChapterIndex, parsed.chapters.length - 1);
            }

            setInitialScrollPercent(initialScroll);
            setCurrentChapterIndex(validChapter);
            setCurrentPage(validChapter + 1);

            const chapterBase = (validChapter / parsed.chapters.length) * 100;
            const chapterFraction = (initialScroll / 100) * (1 / parsed.chapters.length) * 100;
            const initialPercent = Math.min(100, Math.round(chapterBase + chapterFraction));
            setProgressPercent(initialPercent);

            const epubLoc: EpubLocation = {
              format: 'EPUB',
              chapterIndex: validChapter,
              scrollPercent: initialScroll,
              totalChapters: parsed.chapters.length,
              chapterHref: parsed.chapters[validChapter]?.href,
              chapterId: parsed.chapters[validChapter]?.id,
            };
            locationRef.current = epubLoc;
          }
        } else if (bookRecord.format === 'PDF') {
          if (hasRequestedPage) {
            setCurrentPage(Math.floor(requestedPage));
          } else if (savedLocation && savedLocation.format === 'PDF' && savedLocation.pageNumber) {
            setCurrentPage(savedLocation.pageNumber);
          }
          if (savedLocation && savedLocation.format === 'PDF' && savedLocation.zoom) {
            setInitialZoom(savedLocation.zoom);
            zoomRef.current = savedLocation.zoom;
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Failed to load book.';
          setLoadError(msg);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initializeReader();

    return () => {
      isMounted = false;
      // Record reading time and save progress on unmount
      saveSessionAndProgress();
    };
  }, [id, targetPageParam, saveSessionAndProgress]);

  // Safe navigation back handler (handles direct URL/refreshed page with empty stack)
  const handleSafeBack = useCallback(() => {
    deactivateFocusDnd();
    deactivateKeepAwake('ereader-focus').catch(() => {});
    saveSessionAndProgress();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/library');
    }
  }, [router, saveSessionAndProgress]);

  const isFocusMode = preferences.focusModeEnabled ?? true;
  const isDndShield = preferences.dndShieldEnabled ?? true;
  const hideSystemChrome =
    isFocusMode && !overlayVisible && !isControlsOpen && !isTocOpen && !isStoryModalOpen;

  // Keep screen gently awake while Focus Reading Mode is enabled
  useEffect(() => {
    if (isFocusMode) {
      activateKeepAwakeAsync('ereader-focus').catch(() => {});
    } else {
      deactivateKeepAwake('ereader-focus').catch(() => {});
    }
    return () => {
      deactivateKeepAwake('ereader-focus').catch(() => {});
    };
  }, [isFocusMode]);

  // Automatic Android OS Do Not Disturb shield when actively reading (restores on exit/background)
  useEffect(() => {
    let cancelled = false;

    const syncDnd = (shouldMute: boolean) => {
      if (shouldMute) {
        const res = activateFocusDnd();
        setTimeout(() => {
          if (!cancelled) setDndStatus(res);
        }, 0);
      } else {
        deactivateFocusDnd();
        setTimeout(() => {
          if (!cancelled) setDndStatus(getFocusDndStatus());
        }, 0);
      }
    };

    const shouldMuteInitial = isFocusMode && isDndShield && AppState.currentState === 'active';
    syncDnd(shouldMuteInitial);

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncDnd(isFocusMode && isDndShield);
      } else {
        syncDnd(false);
      }
    });

    return () => {
      cancelled = true;
      sub.remove();
      deactivateFocusDnd();
    };
  }, [isFocusMode, isDndShield]);

  // Android hardware back handler
  useEffect(() => {
    const onBackPress = () => {
      handleSafeBack();
      return true;
    };

    const handler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => handler.remove();
  }, [handleSafeBack]);

  // Handle Page Change
  const handlePageChange = useCallback(
    (newPage: number) => {
      const validPage = Math.max(1, Math.min(totalPages, newPage));
      setCurrentPage(validPage);

      const calculatedPercent =
        totalPages > 0 ? Math.min(100, Math.round((validPage / totalPages) * 100)) : 0;
      setProgressPercent(calculatedPercent);

      let newLoc: BookLocation | undefined = undefined;

      if (book?.format === 'EPUB') {
        const chapIdx = validPage - 1;
        setCurrentChapterIndex(chapIdx);
        setInitialScrollPercent(0);
        newLoc = {
          format: 'EPUB',
          chapterIndex: chapIdx,
          scrollPercent: 0,
          totalChapters: totalPages,
          chapterHref: epubDataRef.current?.chapters[chapIdx]?.href,
          chapterId: epubDataRef.current?.chapters[chapIdx]?.id,
        };
      } else if (book?.format === 'TXT') {
        const pageIdx = validPage - 1;
        const charOff = txtDataRef.current?.pageOffsets?.[pageIdx] ?? pageIdx * 1400;
        newLoc = {
          format: 'TXT',
          pageIndex: pageIdx,
          charOffset: charOff,
          totalPages,
          readingMode: prefsRef.current.readingMode,
        };
      } else if (book?.format === 'PDF') {
        newLoc = {
          format: 'PDF',
          pageNumber: validPage,
          totalPages,
          zoom: zoomRef.current,
        };
      }

      scheduleDebouncedProgressSave(validPage, totalPages, calculatedPercent, newLoc);
    },
    [totalPages, book, scheduleDebouncedProgressSave]
  );

  // Toggle Bookmark
  const handleToggleBookmark = async () => {
    if (!book) return;

    const existing = bookmarks.find((b) => b.page === currentPage);
    if (existing) {
      await deleteBookmark(existing.id);
      setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
    } else {
      let snippet = `Page ${currentPage}`;
      if (book.format === 'EPUB' && epubData?.chapters[currentChapterIndex]) {
        snippet = epubData.chapters[currentChapterIndex].title;
      }
      const newBm = await addBookmark(book.id, currentPage, snippet);
      setBookmarks((prev) => [...prev, newBm]);
    }
  };

  // Update Reading & Whole-App Preferences
  const handleUpdatePreferences = async (updates: Partial<UserPreferences>) => {
    try {
      const updated = await updateAppPreferences(updates);
      setPreferences(updated);
    } catch {
      try {
        const updated = await savePreferences(updates);
        setPreferences(updated);
      } catch {
        // ignore
      }
    }
  };

  // Build TOC Items for modal
  const tocItems: TocItem[] = React.useMemo(() => {
    if (book?.format === 'EPUB' && epubData) {
      return epubData.chapters.map((ch, idx) => ({
        title: ch.title,
        pageIndex: idx,
        isFrontMatter: ch.isFrontMatter,
      }));
    }
    if (book?.format === 'TXT' && txtData) {
      return txtData.sections;
    }
    // PDF: generate intervals
    const items: TocItem[] = [];
    const step = Math.max(1, Math.floor(totalPages / 10));
    for (let p = 0; p < totalPages; p += step) {
      items.push({
        title: `Page ${p + 1}`,
        pageIndex: p,
      });
    }
    return items;
  }, [book, epubData, txtData, totalPages]);

  const handleRunBookSearch = useCallback(
    (query: string) => {
      if (!book) return;
      const needle = query.trim().toLowerCase();
      if (needle.length < 2) return;

      setHasSearched(true);

      if (book.format === 'PDF') {
        searchReqIdRef.current += 1;
        setIsSearching(true);
        setPdfSearchRequest({ id: searchReqIdRef.current, query: query.trim() });
        return;
      }

      const matches: BookSearchMatch[] = [];
      const maxMatches = 40;

      if (book.format === 'TXT' && txtData) {
        for (let i = 0; i < txtData.pages.length && matches.length < maxMatches; i++) {
          const text = txtData.pages[i];
          const normalized = text.replace(/\s+/g, ' ');
          const idx = normalized.toLowerCase().indexOf(needle);
          if (idx !== -1) {
            const start = Math.max(0, idx - 42);
            const end = Math.min(normalized.length, idx + needle.length + 68);
            matches.push({
              pageNumber: i + 1,
              title: `Page ${i + 1}`,
              snippet: `${start > 0 ? '...' : ''}${normalized.slice(start, end).trim()}${
                end < normalized.length ? '...' : ''
              }`,
            });
          }
        }
      } else if (book.format === 'EPUB' && epubData) {
        for (let i = 0; i < epubData.chapters.length && matches.length < maxMatches; i++) {
          const ch = epubData.chapters[i];
          const plain = (ch.contentHtml || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/\s+/g, ' ');
          const idx = plain.toLowerCase().indexOf(needle);
          if (idx !== -1) {
            const start = Math.max(0, idx - 42);
            const end = Math.min(plain.length, idx + needle.length + 68);
            matches.push({
              pageNumber: i + 1,
              title: ch.title || `Chapter ${i + 1}`,
              snippet: `${start > 0 ? '...' : ''}${plain.slice(start, end).trim()}${
                end < plain.length ? '...' : ''
              }`,
            });
          }
        }
      }

      setSearchResults(matches);
      setIsSearching(false);
    },
    [book, txtData, epubData]
  );

  // Determine active theme colors for root screen
  const activeReaderTheme = getAppTheme(preferences.themeMode);
  const isDarkTheme = activeReaderTheme.isDark;
  const rootBgColor = activeReaderTheme.reader.bg;

  const isBookmarked = bookmarks.some((b) => b.page === currentPage);

  if (isLoading) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: activeReaderTheme.bg.background }]}>
        <ActivityIndicator size="large" color={activeReaderTheme.accent.primary} />
        <Text style={[styles.loadingScreenText, { color: activeReaderTheme.text.secondary }]}>
          Opening book...
        </Text>
      </View>
    );
  }

  if (loadError || !book) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: activeReaderTheme.bg.background }]}>
        <Text style={[styles.errorScreenTitle, { color: activeReaderTheme.status.error }]}>
          Unable to Open Book
        </Text>
        <Text style={[styles.errorScreenMessage, { color: activeReaderTheme.text.secondary }]}>
          {loadError || 'Book record not found.'}
        </Text>
        <Pressable
          style={[
            styles.errorBackBtn,
            {
              backgroundColor: activeReaderTheme.bg.surfaceElevated,
              borderColor: activeReaderTheme.accent.primary,
            },
          ]}
          onPress={handleSafeBack}
        >
          <Text style={[styles.errorBackText, { color: activeReaderTheme.accent.primary }]}>
            Return to Library
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.rootContainer, { backgroundColor: rootBgColor }]}>
      <StatusBar hidden={hideSystemChrome} style={isDarkTheme ? 'light' : 'dark'} animated />
      {Platform.OS === 'android' ? (
        <NavigationBar hidden={hideSystemChrome} style={isDarkTheme ? 'dark' : 'light'} />
      ) : null}

      {/* Top Header Overlay */}
      {overlayVisible && (
        <ReaderHeader
          title={book.title}
          subtitle={
            book.format === 'EPUB' && epubData?.chapters[currentChapterIndex]
              ? epubData.chapters[currentChapterIndex].title
              : book.format === 'TXT' && txtData?.sections
              ? txtData.sections.find((s) => s.pageIndex <= currentPage - 1)?.title
              : book.format === 'PDF' && totalPages > 1
              ? `Page ${currentPage} of ${totalPages}`
              : undefined
          }
          themeMode={preferences.themeMode}
          isBookmarked={isBookmarked}
          focusActive={isFocusMode}
          dndActive={dndStatus.active}
          onToggleFocus={() => {
            const next = !isFocusMode;
            handleUpdatePreferences({ focusModeEnabled: next });
          }}
          onBack={handleSafeBack}
          onToggleBookmark={handleToggleBookmark}
          onOpenControls={() => setIsControlsOpen(true)}
          onOpenToc={() => setIsTocOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onShareStory={() => {
            setStoryQuote(null);
            setIsStoryModalOpen(true);
          }}
        />
      )}

      {/* Optional Non-Blocking Prompt to Grant One-Time Android DND Access */}
      {overlayVisible &&
      isFocusMode &&
      isDndShield &&
      dndStatus.nativeAvailable &&
      dndStatus.supported &&
      !dndStatus.granted &&
      !dndBannerDismissed ? (
        <View
          style={[
            styles.dndBanner,
            {
              backgroundColor: activeReaderTheme.bg.surfaceElevated,
              borderColor: activeReaderTheme.accent.border,
            },
          ]}
        >
          <Ionicons
            name="notifications-off-outline"
            size={18}
            color={activeReaderTheme.accent.primary}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.dndBannerTitle, { color: activeReaderTheme.text.primary }]}>
              Silence Notifications While Reading
            </Text>
            <Text style={[styles.dndBannerSub, { color: activeReaderTheme.text.secondary }]}>
              Allow Do Not Disturb access so incoming alerts never interrupt your book.
            </Text>
          </View>
          <Pressable
            onPress={() => openFocusDndSettings()}
            style={[
              styles.dndEnableBtn,
              { backgroundColor: activeReaderTheme.accent.primary },
            ]}
          >
            <Text style={styles.dndEnableBtnText}>Allow</Text>
          </Pressable>
          <Pressable
            onPress={() => setDndBannerDismissed(true)}
            hitSlop={8}
            accessibilityLabel="Dismiss notification shield prompt"
          >
            <Ionicons name="close" size={16} color={activeReaderTheme.text.tertiary} />
          </Pressable>
        </View>
      ) : null}

      {/* Reader Content Body */}
      <View style={styles.readerArea}>
        {book.format === 'TXT' && txtData && (
          <TxtReaderView
            bookId={book.id}
            pages={txtData.pages}
            currentPage={currentPage}
            preferences={preferences}
            annotations={annotations}
            pageOffsets={txtData.pageOffsets}
            onPageChange={handlePageChange}
            onToggleOverlay={() => setOverlayVisible((prev) => !prev)}
            onAddAnnotation={handleAddAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
          />
        )}

        {book.format === 'EPUB' && epubData && (
          <EpubReaderView
            bookId={book.id}
            chapters={epubData.chapters}
            currentChapterIndex={currentChapterIndex}
            preferences={preferences}
            annotations={annotations}
            firstStoryChapterIndex={epubData.firstStoryChapterIndex}
            initialScrollPercent={initialScrollPercent}
            onPrevChapter={() => handlePageChange(currentPage - 1)}
            onNextChapter={() => handlePageChange(currentPage + 1)}
            onJumpToChapter={(idx) => handlePageChange(idx + 1)}
            onAddAnnotation={handleAddAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
            onToggleOverlay={() => setOverlayVisible((prev) => !prev)}
            onScrollProgress={(percent) => {
              // Smooth progress update for chapter
              const chapterBase = (currentChapterIndex / totalPages) * 100;
              const chapterFraction = (percent / 100) * (1 / totalPages) * 100;
              const smoothPercent = Math.min(100, Math.round(chapterBase + chapterFraction));
              setProgressPercent(smoothPercent);

              const epubLoc: EpubLocation = {
                format: 'EPUB',
                chapterIndex: currentChapterIndex,
                scrollPercent: percent,
                totalChapters: totalPages,
                chapterHref: epubData.chapters[currentChapterIndex]?.href,
                chapterId: epubData.chapters[currentChapterIndex]?.id,
              };
              scheduleDebouncedProgressSave(currentPage, totalPages, smoothPercent, epubLoc);
            }}
          />
        )}

        {book.format === 'PDF' && (
          <PdfReaderView
            bookId={book.id}
            fileUri={book.fileUri}
            currentPage={currentPage}
            initialZoom={initialZoom}
            preferences={preferences}
            annotations={annotations}
            onTotalPagesDetected={(total) => {
              setTotalPages(total);
              const calculated = Math.min(100, Math.round((currentPage / total) * 100));
              setProgressPercent(calculated);
              const pdfLoc: PdfLocation = {
                format: 'PDF',
                pageNumber: currentPage,
                totalPages: total,
                zoom: zoomRef.current,
              };
              scheduleDebouncedProgressSave(currentPage, total, calculated, pdfLoc);
            }}
            onPageChange={handlePageChange}
            onZoomChange={(newZoom) => {
              zoomRef.current = newZoom;
              const pdfLoc: PdfLocation = {
                format: 'PDF',
                pageNumber: currentPage,
                totalPages,
                zoom: newZoom,
              };
              scheduleDebouncedProgressSave(currentPage, totalPages, progressPercent, pdfLoc);
            }}
            onAddAnnotation={handleAddAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
            onHighlightColorChange={(hex) => handleUpdatePreferences({ lastHighlightColor: hex })}
            searchRequest={pdfSearchRequest}
            onSearchResults={(payload) => {
              if (payload.requestId === searchReqIdRef.current) {
                setSearchResults(payload.results);
                setIsSearching(false);
              }
            }}
            onToggleOverlay={() => setOverlayVisible((prev) => !prev)}
            onBack={handleSafeBack}
          />
        )}
      </View>

      {/* Floating Highlight Undo / Redo Pill */}
      {(undoStack.length > 0 || redoStack.length > 0) && (
        <View
          style={[
            styles.undoRedoPill,
            {
              top: overlayVisible
                ? insets.top + 68 + (isFocusMode && isDndShield && dndStatus.nativeAvailable && dndStatus.supported && !dndStatus.granted && !dndBannerDismissed ? 68 : 0)
                : Math.max(insets.top, 12) + 8,
              backgroundColor: activeReaderTheme.reader.headerBg,
              borderColor: activeReaderTheme.accent.border,
            },
          ]}
        >
          <Pressable
            onPress={handleUndoAnnotation}
            disabled={undoStack.length === 0}
            style={({ pressed }) => [
              styles.undoRedoBtn,
              undoStack.length === 0 && styles.undoRedoBtnDisabled,
              pressed && styles.undoRedoBtnPressed,
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Undo highlight"
          >
            <Ionicons
              name="arrow-undo"
              size={16}
              color={undoStack.length > 0 ? activeReaderTheme.accent.primary : activeReaderTheme.text.disabled}
            />
            <Text
              style={[
                styles.undoRedoText,
                {
                  color:
                    undoStack.length > 0
                      ? activeReaderTheme.reader.text
                      : activeReaderTheme.text.disabled,
                },
              ]}
            >
              Undo
            </Text>
          </Pressable>

          <View style={[styles.undoRedoSep, { backgroundColor: activeReaderTheme.reader.border }]} />

          <Pressable
            onPress={handleRedoAnnotation}
            disabled={redoStack.length === 0}
            style={({ pressed }) => [
              styles.undoRedoBtn,
              redoStack.length === 0 && styles.undoRedoBtnDisabled,
              pressed && styles.undoRedoBtnPressed,
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Redo highlight"
          >
            <Ionicons
              name="arrow-redo"
              size={16}
              color={redoStack.length > 0 ? activeReaderTheme.accent.primary : activeReaderTheme.text.disabled}
            />
            <Text
              style={[
                styles.undoRedoText,
                {
                  color:
                    redoStack.length > 0
                      ? activeReaderTheme.reader.text
                      : activeReaderTheme.text.disabled,
                },
              ]}
            >
              Redo
            </Text>
          </Pressable>
        </View>
      )}

      {/* Bottom Footer Overlay */}
      {overlayVisible && (
        <ReaderFooter
          currentPage={currentPage}
          totalPages={totalPages}
          progressPercent={progressPercent}
          themeMode={preferences.themeMode}
          isChapterBased={book.format === 'EPUB'}
          onPrevPage={() => handlePageChange(currentPage - 1)}
          onNextPage={() => handlePageChange(currentPage + 1)}
          onSelectPage={handlePageChange}
        />
      )}

      {/* Reading Controls Modal */}
      <ReaderControlsModal
        visible={isControlsOpen}
        preferences={preferences}
        format={book.format}
        onClose={() => setIsControlsOpen(false)}
        onUpdatePreferences={handleUpdatePreferences}
      />

      {/* Table of Contents, Bookmarks & Highlights Modal */}
      <ReaderTocModal
        visible={isTocOpen}
        bookTitle={book.title}
        tocItems={tocItems}
        currentPage={currentPage}
        bookmarks={bookmarks}
        annotations={annotations}
        onClose={() => setIsTocOpen(false)}
        onSelectPage={handlePageChange}
        onDeleteBookmark={async (bmId) => {
          await deleteBookmark(bmId);
          setBookmarks((prev) => prev.filter((b) => b.id !== bmId));
        }}
        onDeleteAnnotation={handleDeleteAnnotation}
        onUpdateAnnotationNote={handleUpdateAnnotationNote}
        onShareQuote={(ann) => {
          setStoryQuote(ann.selectedText);
          setIsStoryModalOpen(true);
        }}
      />

      {/* Share Reading Status Story Modal */}
      <ReadingStoryModal
        visible={isStoryModalOpen}
        initialBook={book}
        initialQuote={storyQuote}
        onClose={() => {
          setIsStoryModalOpen(false);
          setStoryQuote(null);
        }}
      />

      {/* In-Book Offline Search Modal */}
      <ReaderSearchModal
        visible={isSearchOpen}
        bookTitle={book.title}
        query={searchQuery}
        results={searchResults}
        isSearching={isSearching}
        hasSearched={hasSearched}
        onQueryChange={setSearchQuery}
        onSubmitSearch={handleRunBookSearch}
        onSelectMatch={(p) => handlePageChange(p)}
        onClose={() => setIsSearchOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  readerArea: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  loadingScreenText: {
    color: Colors.text.secondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.md,
  },
  errorScreenTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.status.error,
    marginBottom: Spacing.xs,
  },
  errorScreenMessage: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  errorBackBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.midnight.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.gold.primary,
  },
  errorBackText: {
    color: Colors.gold.primary,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
  dndBanner: {
    position: 'absolute',
    top: 94,
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 98,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  dndBannerTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  dndBannerSub: {
    fontSize: 11,
    marginTop: 1,
  },
  dndEnableBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
  },
  dndEnableBtnText: {
    color: '#0B0E14',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  undoRedoPill: {
    position: 'absolute',
    right: 14,
    zIndex: 96,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 6,
  },
  undoRedoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  undoRedoBtnDisabled: {
    opacity: 0.4,
  },
  undoRedoBtnPressed: {
    opacity: 0.6,
  },
  undoRedoText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  undoRedoSep: {
    width: 1,
    height: 16,
    marginHorizontal: 6,
  },
});
