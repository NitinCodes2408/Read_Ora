import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, Platform, Pressable } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { getAppTheme } from '@/constants/themes';
import { UserPreferences, ThemeMode, Annotation, HIGHLIGHT_COLORS } from '@/types';
import { readBookAsBase64 } from '@/services/bookStorageService';
import { updateBookCover, updateBookAuthor } from '@/services/libraryDatabaseService';
import { updateStoreBookCover, updateStoreBookAuthor } from '@/context/LibraryContext';
import { formatAuthorName } from '@/utils/fileUtils';
import { PDF_JS_CODE, PDF_WORKER_JS_CODE } from '@/services/pdfjsBundle';

interface PdfReaderViewProps {
  bookId?: string;
  fileUri: string;
  currentPage: number; // 1-based
  initialZoom?: number;
  preferences: UserPreferences;
  annotations?: Annotation[];
  onTotalPagesDetected: (total: number) => void;
  onPageChange: (newPage: number) => void;
  onZoomChange?: (newZoom: number) => void;
  onAddAnnotation?: (annotation: Omit<Annotation, 'id' | 'createdAt'>) => void;
  onDeleteAnnotation?: (annotationId: string) => void;
  onHighlightColorChange?: (hex: string) => void;
  searchRequest?: { id: number; query: string } | null;
  onSearchResults?: (payload: {
    requestId: number;
    results: { pageNumber: number; title: string; snippet: string }[];
  }) => void;
  onToggleOverlay: () => void;
  onBack?: () => void;
}

export const PdfReaderView: React.FC<PdfReaderViewProps> = ({
  bookId,
  fileUri,
  currentPage,
  initialZoom,
  preferences,
  annotations = [],
  onTotalPagesDetected,
  onPageChange,
  onZoomChange,
  onAddAnnotation,
  onDeleteAnnotation,
  onHighlightColorChange,
  searchRequest,
  onSearchResults,
  onToggleOverlay,
  onBack,
}) => {
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(
    initialZoom && initialZoom >= 0.6 ? initialZoom : 1.0
  );

  // Interactive Line / Text Highlighter Pen Dock state
  const [highlighterActive, setHighlighterActive] = useState(false);
  const [highlighterStyle, setHighlighterStyle] = useState<'highlight' | 'underline'>('highlight');
  const [highlighterColor, setHighlighterColor] = useState<string>(
    preferences.lastHighlightColor || HIGHLIGHT_COLORS[0].hex
  );

  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);

  const themeMode: ThemeMode = preferences.themeMode;
  const activeReaderTheme = getAppTheme(themeMode);
  const bgColor = activeReaderTheme.reader.bg;

  // Capture initial bootstrap config once so changing pages/themes/annotations
  // does NOT reload the entire WebView HTML document.
  const [bootConfig] = useState(() => ({
    bookId: bookId || '',
    page: currentPage,
    zoom: initialZoom && initialZoom >= 0.6 ? initialZoom : 1.0,
    theme: themeMode,
    bgColor,
    annotations: annotations || [],
  }));

  const injectScript = useCallback((jsCode: string, webMsg?: Record<string, unknown>) => {
    if (Platform.OS === 'web') {
      try {
        if (webMsg && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(JSON.stringify(webMsg), '*');
        }
      } catch {
        // ignore cross-origin error if any
      }
    } else if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`${jsCode}\ntrue;`);
    }
  }, []);

  const handleZoomIn = () => {
    setZoomLevel((prev) => {
      const next = Math.min(2.5, Number((prev + 0.25).toFixed(2)));
      onZoomChange?.(next);
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => {
      const next = Math.max(0.75, Number((prev - 0.25).toFixed(2)));
      onZoomChange?.(next);
      return next;
    });
  };

  const handleResetZoom = () => {
    setZoomLevel(1.0);
    onZoomChange?.(1.0);
  };

  // Read PDF as base64 on mount (supporting Web IndexedDB and Native FileSystem)
  useEffect(() => {
    let isMounted = true;
    async function loadPdf() {
      try {
        setIsLoading(true);
        setLoadError(null);
        const base64 = await readBookAsBase64(fileUri, bookId);
        if (isMounted) {
          setPdfBase64(base64);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Failed to read PDF file';
          setLoadError(msg);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPdf();
    return () => {
      isMounted = false;
    };
  }, [fileUri, bookId]);

  const handleMessage = useCallback(
    (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'DOC_LOADED') {
          onTotalPagesDetected(data.totalPages);
        } else if (data.type === 'PAGE_CHANGE') {
          onPageChange(data.page);
        } else if (data.type === 'TOGGLE_OVERLAY') {
          onToggleOverlay();
        } else if (data.type === 'ZOOM_CHANGE' && typeof data.zoom === 'number') {
          setZoomLevel(data.zoom);
          onZoomChange?.(data.zoom);
        } else if (data.type === 'COVER_CAPTURED' && data.coverUri && bookId) {
          updateBookCover(bookId, data.coverUri)
            .then(() => updateStoreBookCover(bookId, data.coverUri))
            .catch(() => {});
        } else if (data.type === 'AUTHOR_CAPTURED' && data.author && bookId) {
          const formatted = formatAuthorName(data.author);
          if (formatted !== 'Unknown Author') {
            updateBookAuthor(bookId, formatted)
              .then(() => updateStoreBookAuthor(bookId, formatted))
              .catch(() => {});
          }
        } else if (data.type === 'CREATE_ANNOTATION' && data.annotation && onAddAnnotation) {
          onAddAnnotation(data.annotation);
        } else if (data.type === 'DELETE_ANNOTATION' && data.annotationId && onDeleteAnnotation) {
          onDeleteAnnotation(data.annotationId);
        } else if (data.type === 'SEARCH_RESULTS' && onSearchResults) {
          onSearchResults({
            requestId: Number(data.requestId || 0),
            results: Array.isArray(data.results) ? data.results : [],
          });
        }
      } catch {
        // ignore malformed bridge payloads
      }
    },
    [
      bookId,
      onTotalPagesDetected,
      onPageChange,
      onZoomChange,
      onAddAnnotation,
      onDeleteAnnotation,
      onSearchResults,
      onToggleOverlay,
    ]
  );

  // Synchronize annotations to WebView or iframe
  useEffect(() => {
    injectScript(
      `if (typeof window.updateAnnotations === 'function') { window.updateAnnotations(${JSON.stringify(annotations)}); }`,
      { action: 'UPDATE_ANNOTATIONS', annotations }
    );
  }, [annotations, injectScript]);

  // Synchronize zoom level to WebView or iframe
  useEffect(() => {
    injectScript(
      `if (typeof window.setZoom === 'function') { window.setZoom(${zoomLevel}); }`,
      { action: 'SET_ZOOM', zoom: zoomLevel }
    );
  }, [zoomLevel, injectScript]);

  // When currentPage changes externally (footer buttons, TOC), sync smoothly
  useEffect(() => {
    if (!pdfBase64) return;
    injectScript(
      `if (typeof window.goToPage === 'function') { window.goToPage(${currentPage}); }`,
      { action: 'GO_TO_PAGE', page: currentPage }
    );
  }, [currentPage, pdfBase64, injectScript]);

  // Synchronize theme dynamically
  useEffect(() => {
    injectScript(
      `if (typeof window.setTheme === 'function') { window.setTheme('${themeMode}'); }`,
      { action: 'SET_THEME', theme: themeMode }
    );
  }, [themeMode, injectScript]);

  // Synchronize Line Highlighter Pen state
  useEffect(() => {
    injectScript(
      `if (typeof window.setHighlightMode === 'function') { window.setHighlightMode(${highlighterActive}, '${highlighterStyle}', '${highlighterColor}'); }`,
      {
        action: 'SET_HIGHLIGHT_MODE',
        active: highlighterActive,
        style: highlighterStyle,
        color: highlighterColor,
      }
    );
  }, [highlighterActive, highlighterStyle, highlighterColor, injectScript]);

  // Execute offline PDF keyword search inside WebView
  useEffect(() => {
    if (!searchRequest || !pdfBase64) return;
    const escapedQuery = JSON.stringify(searchRequest.query);
    injectScript(
      `if (typeof window.searchPdfText === 'function') { window.searchPdfText(${escapedQuery}, ${searchRequest.id}); }`,
      {
        action: 'SEARCH_PDF',
        query: searchRequest.query,
        requestId: searchRequest.id,
      }
    );
  }, [searchRequest, pdfBase64, injectScript]);

  // Handle messages on Web (from iframe parent window)
  useEffect(() => {
    if (Platform.OS === 'web') {
      const handleWebMsg = (e: MessageEvent) => {
        try {
          const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
          if (data && data.type) {
            handleMessage({ nativeEvent: { data: JSON.stringify(data) } });
          }
        } catch {
          // ignore non-JSON messages
        }
      };
      window.addEventListener('message', handleWebMsg);
      return () => window.removeEventListener('message', handleWebMsg);
    }
  }, [handleMessage]);

  const cleanBase64 = useMemo(() => (pdfBase64 || '').replace(/\s+/g, ''), [pdfBase64]);

  const htmlContent = useMemo(() => {
    if (!cleanBase64) return '';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
  <!-- Embedded Mozilla PDF.js v3.11.174 & worker for 100% offline standalone operation -->
  <script>
    ${PDF_WORKER_JS_CODE}
  </script>
  <script>
    ${PDF_JS_CODE}
  </script>
  <style>
    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background-color: ${bootConfig.bgColor};
      overflow-x: auto;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      user-select: none;
      overscroll-behavior-x: none;
    }
    #container {
      width: 100%;
      min-height: 100%;
      padding: 56px 8px 88px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      perspective: 1800px;
    }
    /* Physical Book Stage */
    #book-stage {
      position: relative;
      display: inline-block;
      margin: 0 auto;
      border-radius: 3px 8px 8px 3px;
      box-shadow:
        6px 10px 26px rgba(0, 0, 0, 0.45),
        2px 0 0 rgba(255, 255, 255, 0.08),
        5px 3px 0 rgba(140, 130, 115, 0.22),
        8px 6px 0 rgba(90, 82, 72, 0.16);
    }
    #book-stage.is-flipping {
      transform-style: preserve-3d;
    }
    #book-stage.pen-active {
      touch-action: none;
    }
    #under-sheet {
      position: absolute;
      inset: 0;
      z-index: 1;
      overflow: hidden;
      border-radius: 3px 8px 8px 3px;
      pointer-events: none;
      opacity: 0;
    }
    #under-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    #fold-shadow {
      position: absolute;
      inset: 0;
      z-index: 2;
      pointer-events: none;
      opacity: 0;
      background: linear-gradient(
        to right,
        rgba(0, 0, 0, 0.55) 0%,
        rgba(0, 0, 0, 0.28) 22%,
        rgba(0, 0, 0, 0.0) 65%
      );
    }
    #page-flipper {
      position: relative;
      z-index: 4;
      transform-origin: left center;
      border-radius: 3px 8px 8px 3px;
    }
    #book-stage.is-flipping #page-flipper {
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      will-change: transform;
    }
    #prev-flipper {
      position: absolute;
      inset: 0;
      z-index: 7;
      transform-origin: left center;
      pointer-events: none;
      opacity: 0;
      border-radius: 3px 8px 8px 3px;
      overflow: hidden;
    }
    #book-stage.is-flipping #prev-flipper {
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      will-change: transform;
    }
    #prev-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    #curl-edge {
      position: absolute;
      top: 0;
      bottom: 0;
      right: 0;
      width: 28px;
      z-index: 6;
      pointer-events: none;
      opacity: 0;
      background: linear-gradient(
        to left,
        rgba(0, 0, 0, 0.28) 0%,
        rgba(255, 255, 255, 0.18) 38%,
        rgba(0, 0, 0, 0.08) 72%,
        rgba(0, 0, 0, 0) 100%
      );
    }
    /* Subtle Physical Book Spine Crease on left edge */
    #spine-crease {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: 22px;
      z-index: 5;
      pointer-events: none;
      background: linear-gradient(
        to right,
        rgba(0, 0, 0, 0.30) 0%,
        rgba(0, 0, 0, 0.12) 45%,
        rgba(0, 0, 0, 0.0) 100%
      );
      border-top-left-radius: 3px;
      border-bottom-left-radius: 3px;
    }
    /* Subtle bottom-right tactile page-corner dog-ear */
    #page-corner-cue {
      position: absolute;
      right: 0;
      bottom: 0;
      width: 28px;
      height: 28px;
      z-index: 8;
      pointer-events: auto;
      background: linear-gradient(
        135deg,
        transparent 50%,
        rgba(229, 186, 88, 0.25) 51%,
        rgba(229, 186, 88, 0.55) 100%
      );
      border-bottom-right-radius: 8px;
      box-shadow: -2px -2px 6px rgba(0, 0, 0, 0.2);
      transition: transform 0.2s ease, opacity 0.2s ease;
    }
    #page-wrapper {
      position: relative;
      display: inline-block;
      margin: 0 auto;
      user-select: text;
      -webkit-user-select: text;
      border-radius: 3px 8px 8px 3px;
      background-color: #FFFFFF;
    }
    canvas#pdf-canvas,
    canvas#under-canvas,
    canvas#prev-canvas {
      display: block;
      max-width: 100%;
      height: auto;
      border-radius: 3px 8px 8px 3px;
      transition: filter 0.25s ease;
    }
    .theme-midnight canvas,
    .theme-obsidian canvas,
    .theme-forest canvas {
      filter: invert(0.92) hue-rotate(180deg) contrast(1.1) brightness(0.95);
    }
    .theme-sepia canvas {
      filter: sepia(0.35) contrast(1.05) brightness(0.94);
    }
    .theme-ivory canvas {
      filter: none;
    }
    body.theme-midnight { background-color: #0B0E14; }
    body.theme-obsidian { background-color: #000000; }
    body.theme-forest { background-color: #081813; }
    body.theme-sepia { background-color: #EFE7D3; }
    body.theme-ivory { background-color: #FAF6EE; }

    #text-layer {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      overflow: hidden;
      opacity: 0.22;
      line-height: 1.0;
      user-select: text;
      -webkit-user-select: text;
      -webkit-touch-callout: default;
      pointer-events: auto;
      z-index: 2;
    }
    #text-layer span {
      color: transparent;
      position: absolute;
      white-space: pre;
      cursor: text;
      transform-origin: 0% 0%;
      user-select: text;
      -webkit-user-select: text;
    }
    #text-layer ::selection {
      background: rgba(229, 186, 88, 0.5);
      color: transparent;
    }
    #annotations-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 3;
    }
    .pdf-highlight {
      position: absolute;
      mix-blend-mode: multiply;
      border-radius: 3px;
      pointer-events: auto;
      cursor: pointer;
    }
    .theme-midnight .pdf-highlight,
    .theme-obsidian .pdf-highlight,
    .theme-forest .pdf-highlight {
      mix-blend-mode: screen;
    }
    .pdf-underline {
      position: absolute;
      border-bottom-width: 3px;
      border-bottom-style: solid;
      pointer-events: auto;
      cursor: pointer;
    }
    #line-draw-preview {
      position: absolute;
      display: none;
      pointer-events: none;
      z-index: 9;
      border-radius: 3px;
    }
    #spinner {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #E5BA58;
      font-family: sans-serif;
      font-size: 13px;
      background: rgba(11, 14, 20, 0.85);
      padding: 8px 14px;
      border-radius: 16px;
      border: 1px solid rgba(229, 186, 88, 0.35);
      z-index: 20;
    }
    #selection-toolbar {
      position: fixed;
      display: none;
      background: #121620;
      border: 1px solid rgba(229, 186, 88, 0.55);
      border-radius: 18px;
      padding: 8px 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
      z-index: 10000;
      flex-direction: row;
      flex-wrap: wrap;
      justify-content: center;
      max-width: calc(100vw - 24px);
      align-items: center;
      gap: 7px;
      transform: translate(-50%, -115%);
    }
    #selection-toolbar.below {
      transform: translate(-50%, 0%);
    }
    .swatch {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      cursor: pointer;
      border: 1.5px solid rgba(255, 255, 255, 0.6);
      transition: transform 0.15s ease;
    }
    .swatch:active {
      transform: scale(1.18);
    }
    .tool-sep {
      width: 1px;
      height: 16px;
      background: rgba(255, 255, 255, 0.18);
      margin: 0 3px;
    }
    .underline-btn {
      background: rgba(229, 186, 88, 0.18);
      color: #E5BA58;
      border: 1px solid rgba(229, 186, 88, 0.4);
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      padding: 5px 9px;
      cursor: pointer;
    }
    #annotation-popover {
      position: fixed;
      display: none;
      background: #121620;
      border: 1px solid rgba(239, 68, 68, 0.5);
      border-radius: 20px;
      padding: 6px 10px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
      z-index: 10001;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      transform: translate(-50%, -120%);
    }
    .del-ann-btn {
      background: rgba(239, 68, 68, 0.2);
      color: #FCA5A5;
      border: 1px solid rgba(239, 68, 68, 0.45);
      border-radius: 12px;
      font-size: 11px;
      font-weight: 700;
      padding: 5px 10px;
      cursor: pointer;
    }
    .cancel-ann-btn {
      background: transparent;
      color: #9CA3AF;
      border: none;
      font-size: 11px;
      font-weight: 600;
      padding: 5px 8px;
      cursor: pointer;
    }
  </style>
</head>
<body class="theme-${bootConfig.theme}">
  <div id="spinner">Opening book page...</div>

  <div id="container">
    <div id="book-stage">
      <!-- Revealed underlying page during forward page turn -->
      <div id="under-sheet">
        <canvas id="under-canvas"></canvas>
        <div id="fold-shadow"></div>
      </div>

      <!-- Current interactive physical page leaf -->
      <div id="page-flipper">
        <div id="page-wrapper">
          <canvas id="pdf-canvas"></canvas>
          <div id="annotations-layer"></div>
          <div id="text-layer" class="textLayer"></div>
          <div id="line-draw-preview"></div>
          <div id="spine-crease"></div>
          <div id="curl-edge"></div>
          <div id="page-corner-cue" title="Tap or drag left to turn page"></div>
        </div>
      </div>

      <!-- Swinging previous page when turning backwards -->
      <div id="prev-flipper">
        <canvas id="prev-canvas"></canvas>
      </div>
    </div>
  </div>

  <!-- Text Selection Floating Highlight Toolbar -->
  <div id="selection-toolbar">
    ${HIGHLIGHT_COLORS.map(
      (c) =>
        `<div class="swatch" style="background:${c.hex};" onclick="applyPdfAnnotation('highlight', '${c.hex}')" title="${c.name} Highlight"></div>`
    ).join('\n    ')}
    <div class="tool-sep"></div>
    <button type="button" class="underline-btn" onclick="applyPdfAnnotation('underline', '${HIGHLIGHT_COLORS[0].hex}')">Underline</button>
  </div>

  <!-- Tap-to-Delete Existing Highlight Popover -->
  <div id="annotation-popover">
    <button type="button" class="del-ann-btn" id="confirm-del-btn">Remove Highlight</button>
    <button type="button" class="cancel-ann-btn" id="cancel-del-btn">Cancel</button>
  </div>

  <script>
    let pdfDoc = null;
    let pageNum = ${bootConfig.page};
    let currentZoom = ${bootConfig.zoom};
    let pageRendering = false;
    let pageNumPending = null;
    let isFlipping = false;

    // Pre-rendered adjacent page cache for seamless physical book turns
    let cachedNextPage = null;
    let cachedPrevPage = null;
    let prefetchToken = 0;

    // Highlighter Pen Mode state (controlled from React Native dock)
    let penModeActive = false;
    let penModeStyle = 'highlight';
    let penModeColor = '#F5D061';

    window.allAnnotations = ${JSON.stringify(bootConfig.annotations)};

    const canvas = document.getElementById('pdf-canvas');
    const ctx = canvas.getContext('2d');
    const underCanvas = document.getElementById('under-canvas');
    const underCtx = underCanvas.getContext('2d');
    const prevCanvas = document.getElementById('prev-canvas');
    const prevCtx = prevCanvas.getContext('2d');

    const spinner = document.getElementById('spinner');
    const bookStage = document.getElementById('book-stage');
    const underSheet = document.getElementById('under-sheet');
    const foldShadow = document.getElementById('fold-shadow');
    const pageFlipper = document.getElementById('page-flipper');
    const prevFlipper = document.getElementById('prev-flipper');
    const curlEdge = document.getElementById('curl-edge');
    const cornerCue = document.getElementById('page-corner-cue');

    const pageWrapper = document.getElementById('page-wrapper');
    const textLayer = document.getElementById('text-layer');
    const annotationsLayer = document.getElementById('annotations-layer');
    const lineDrawPreview = document.getElementById('line-draw-preview');
    const toolbar = document.getElementById('selection-toolbar');
    const annPopover = document.getElementById('annotation-popover');
    const confirmDelBtn = document.getElementById('confirm-del-btn');
    const cancelDelBtn = document.getElementById('cancel-del-btn');

    let activeSelectedText = '';
    let activeSelectionRects = [];
    let pendingDeleteId = null;

    function sendMessage(msgObj) {
      const json = JSON.stringify(msgObj);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(json);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(json, '*');
      }
    }

    function hideAnnotationPopover() {
      pendingDeleteId = null;
      annPopover.style.display = 'none';
    }

    confirmDelBtn.onclick = function(e) {
      e.stopPropagation();
      if (pendingDeleteId) {
        sendMessage({ type: 'DELETE_ANNOTATION', annotationId: pendingDeleteId });
      }
      hideAnnotationPopover();
    };
    cancelDelBtn.onclick = function(e) {
      e.stopPropagation();
      hideAnnotationPopover();
    };

    function initPdf() {
      if (!window.pdfjsLib) {
        setTimeout(initPdf, 100);
        return;
      }
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerPort && typeof window.pdfjsWorker === 'object') {
          // Offline fake worker active
        }
        const raw = atob("${cleanBase64}");
        const uint8 = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) {
          uint8[i] = raw.charCodeAt(i);
        }

        pdfjsLib.getDocument({ data: uint8 }).promise.then(function(doc) {
          pdfDoc = doc;
          spinner.style.display = 'none';
          sendMessage({
            type: 'DOC_LOADED',
            totalPages: doc.numPages
          });

          doc.getMetadata().then(function(metaData) {
            let docAuthor = metaData && metaData.info ? metaData.info.Author : null;
            if (!docAuthor && metaData && metaData.metadata) {
              docAuthor = metaData.metadata.get('dc:creator');
            }
            if (docAuthor) {
              sendMessage({
                type: 'AUTHOR_CAPTURED',
                author: docAuthor
              });
            }
          }).catch(function() {});

          renderPage(pageNum);
        }).catch(function(err) {
          spinner.innerText = 'PDF rendering error: ' + err.message;
        });
      } catch (e) {
        spinner.innerText = 'PDF load error: ' + e.message;
      }
    }

    if (document.readyState === 'complete') {
      initPdf();
    } else {
      window.addEventListener('load', initPdf);
    }

    function renderAnnotations(pageNumber) {
      if (!annotationsLayer) return;
      annotationsLayer.innerHTML = '';

      const w = parseFloat(canvas.style.width) || canvas.width;
      const h = parseFloat(canvas.style.height) || canvas.height;

      const pageAnnotations = (window.allAnnotations || []).filter(function(a) {
        return Number(a.pageNumber) === Number(pageNumber);
      });

      pageAnnotations.forEach(function(ann) {
        let loc = null;
        try {
          loc = typeof ann.locationJson === 'string' ? JSON.parse(ann.locationJson) : ann.locationJson;
        } catch (e) {}

        if (!loc || !Array.isArray(loc.rects)) return;

        loc.rects.forEach(function(r) {
          const div = document.createElement('div');
          div.className = ann.type === 'underline' ? 'pdf-underline' : 'pdf-highlight';
          div.style.left = (r.left * w) + 'px';
          div.style.top = (r.top * h) + 'px';
          div.style.width = Math.max(8, r.width * w) + 'px';
          div.style.height = Math.max(8, r.height * h) + 'px';

          if (ann.type === 'underline') {
            div.style.borderBottomColor = ann.color || '#F5D061';
          } else {
            div.style.backgroundColor = ann.color || '#F5D061';
            div.style.opacity = '0.42';
          }

          div.setAttribute('data-id', ann.id);
          div.onclick = function(e) {
            e.stopPropagation();
            if (penModeActive) return;
            const rect = div.getBoundingClientRect();
            pendingDeleteId = ann.id;
            annPopover.style.display = 'flex';
            annPopover.style.left = Math.min(window.innerWidth - 110, Math.max(110, rect.left + rect.width / 2)) + 'px';
            annPopover.style.top = Math.max(68, rect.top - 8) + 'px';
          };

          annotationsLayer.appendChild(div);
        });
      });
    }

    window.updateAnnotations = function(newAnnotations) {
      window.allAnnotations = newAnnotations || [];
      renderAnnotations(pageNum);
    };

    window.setHighlightMode = function(active, style, color) {
      penModeActive = Boolean(active);
      if (style) penModeStyle = style;
      if (color) penModeColor = color;
      if (penModeActive) {
        bookStage.classList.add('pen-active');
        textLayer.style.pointerEvents = 'none';
      } else {
        bookStage.classList.remove('pen-active');
        textLayer.style.pointerEvents = 'auto';
      }
      hideAnnotationPopover();
    };

    function computePageGeometry(page) {
      const viewport = page.getViewport({ scale: 1.0 });
      const screenWidth = Math.max(240, window.innerWidth - 20);
      const baseScale = screenWidth / viewport.width;
      const effectiveScale = baseScale * currentZoom;
      const dpr = Math.min(2.0, window.devicePixelRatio || 1.5);

      const displayViewport = page.getViewport({ scale: effectiveScale });
      const renderViewport = page.getViewport({ scale: effectiveScale * dpr });

      return {
        effectiveScale: effectiveScale,
        dpr: dpr,
        displayViewport: displayViewport,
        renderViewport: renderViewport,
        cssWidth: Math.floor(displayViewport.width),
        cssHeight: Math.floor(displayViewport.height)
      };
    }

    function applyWrapperCssDimensions(cssWidth, cssHeight) {
      const displayWidth = cssWidth + 'px';
      const displayHeight = cssHeight + 'px';

      canvas.style.width = displayWidth;
      canvas.style.height = displayHeight;

      bookStage.style.width = displayWidth;
      bookStage.style.height = displayHeight;
      pageWrapper.style.width = displayWidth;
      pageWrapper.style.height = displayHeight;
      textLayer.style.width = displayWidth;
      textLayer.style.height = displayHeight;
      annotationsLayer.style.width = displayWidth;
      annotationsLayer.style.height = displayHeight;
    }

    function applyPageDimensions(cssWidth, cssHeight, bitmapW, bitmapH) {
      canvas.height = bitmapH;
      canvas.width = bitmapW;
      applyWrapperCssDimensions(cssWidth, cssHeight);
    }

    function buildTextAndAnnotations(page, num, geo) {
      page.getTextContent().then(function(textContent) {
        textLayer.innerHTML = '';
        textLayer.style.setProperty('--scale-factor', String(geo.effectiveScale));
        if (pdfjsLib.renderTextLayer) {
          pdfjsLib.renderTextLayer({
            textContentSource: textContent,
            container: textLayer,
            viewport: geo.displayViewport,
            textDivs: []
          });
        } else {
          textContent.items.forEach(function(item) {
            const tx = pdfjsLib.Util.transform(geo.displayViewport.transform, item.transform);
            const span = document.createElement('span');
            span.textContent = item.str;
            span.style.left = Math.floor(tx[4]) + 'px';
            span.style.top = Math.floor(tx[5] - item.height * geo.displayViewport.scale) + 'px';
            span.style.fontSize = Math.floor(item.height * geo.displayViewport.scale) + 'px';
            textLayer.appendChild(span);
          });
        }
      }).catch(function() {});

      renderAnnotations(num);
      cornerCue.style.display = pdfDoc && num < pdfDoc.numPages ? 'block' : 'none';
    }

    // Silently pre-render N+1 and N-1 offscreen so manual page drag reveals real pages!
    function prefetchAdjacentPages(centerNum) {
      if (!pdfDoc) return;
      const myToken = ++prefetchToken;
      cachedNextPage = null;
      cachedPrevPage = null;

      if (centerNum + 1 <= pdfDoc.numPages) {
        pdfDoc.getPage(centerNum + 1).then(function(nextPage) {
          if (myToken !== prefetchToken) return;
          const geo = computePageGeometry(nextPage);
          underCanvas.width = geo.renderViewport.width;
          underCanvas.height = geo.renderViewport.height;
          underCtx.fillStyle = '#FFFFFF';
          underCtx.fillRect(0, 0, underCanvas.width, underCanvas.height);
          nextPage.render({ canvasContext: underCtx, viewport: geo.renderViewport }).promise.then(function() {
            if (myToken === prefetchToken) {
              cachedNextPage = centerNum + 1;
            }
          }).catch(function() {});
        }).catch(function() {});
      }

      if (centerNum - 1 >= 1) {
        pdfDoc.getPage(centerNum - 1).then(function(prevPage) {
          if (myToken !== prefetchToken) return;
          const geo = computePageGeometry(prevPage);
          prevCanvas.width = geo.renderViewport.width;
          prevCanvas.height = geo.renderViewport.height;
          prevCtx.fillStyle = '#FFFFFF';
          prevCtx.fillRect(0, 0, prevCanvas.width, prevCanvas.height);
          prevPage.render({ canvasContext: prevCtx, viewport: geo.renderViewport }).promise.then(function() {
            if (myToken === prefetchToken) {
              cachedPrevPage = centerNum - 1;
            }
          }).catch(function() {});
        }).catch(function() {});
      }
    }

    function renderPage(num) {
      if (!pdfDoc) return;
      pageRendering = true;
      spinner.style.display = 'block';
      hideAnnotationPopover();
      toolbar.style.display = 'none';

      pdfDoc.getPage(num).then(function(page) {
        const geo = computePageGeometry(page);
        applyPageDimensions(geo.cssWidth, geo.cssHeight, geo.renderViewport.width, geo.renderViewport.height);

        // Paint opaque white paper surface before rendering PDF content
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const renderContext = {
          canvasContext: ctx,
          viewport: geo.renderViewport
        };

        page.render(renderContext).promise.then(function() {
          pageRendering = false;
          spinner.style.display = 'none';

          buildTextAndAnnotations(page, num, geo);

          // Capture Page 1 cover thumbnail & inspect author metadata
          if (num === 1 && canvas) {
            try {
              const coverData = canvas.toDataURL('image/jpeg', 0.82);
              sendMessage({ type: 'COVER_CAPTURED', coverUri: coverData });
            } catch (err) {}

            page.getTextContent().then(function(tc) {
              const items = tc.items.map(function(it) { return it.str ? it.str.trim() : ''; }).filter(Boolean);
              for (let i = 0; i < items.length; i++) {
                const line = items[i];
                const byMatch = line.match(/^(?:by|written by|author[:\s])\s+([A-Z][A-Za-z\s.'’\-]+)$/i);
                if (byMatch && byMatch[1]) {
                  sendMessage({ type: 'AUTHOR_CAPTURED', author: byMatch[1] });
                  break;
                }
                if (/^(?:by|written by)$/i.test(line) && i + 1 < items.length) {
                  sendMessage({ type: 'AUTHOR_CAPTURED', author: items[i + 1] });
                  break;
                }
              }
            }).catch(function() {});
          }

          if (pageNumPending !== null) {
            const nextTarget = pageNumPending;
            pageNumPending = null;
            renderPage(nextTarget);
          } else {
            prefetchAdjacentPages(num);
          }
        }).catch(function() {
          pageRendering = false;
          spinner.style.display = 'none';
        });
      }).catch(function() {
        pageRendering = false;
        spinner.style.display = 'none';
      });
    }

    function queueRenderPage(num) {
      if (pageRendering) {
        pageNumPending = num;
      } else {
        renderPage(num);
      }
    }

    function resetBookTransformVisuals() {
      bookStage.classList.remove('is-flipping');
      pageFlipper.style.transition = 'none';
      pageFlipper.style.transform = '';
      pageFlipper.style.opacity = '1';
      prevFlipper.style.transition = 'none';
      prevFlipper.style.transform = 'rotateY(-115deg)';
      prevFlipper.style.opacity = '0';
      underSheet.style.opacity = '0';
      foldShadow.style.opacity = '0';
      curlEdge.style.opacity = '0';
      isFlipping = false;
    }

    // Complete animated forward or backward turn and swap buffer instantaneously
    function commitAnimatedPageTurn(direction) {
      if (!pdfDoc || isFlipping) return;
      const targetPage = direction === 'next' ? pageNum + 1 : pageNum - 1;
      if (targetPage < 1 || targetPage > pdfDoc.numPages) {
        resetBookTransformVisuals();
        return;
      }

      isFlipping = true;
      bookStage.classList.add('is-flipping');
      hideAnnotationPopover();
      toolbar.style.display = 'none';

      if (direction === 'next') {
        underSheet.style.opacity = '1';
        foldShadow.style.transition = 'opacity 0.28s ease-out';
        foldShadow.style.opacity = '0';
        curlEdge.style.opacity = '0.85';
        pageFlipper.style.transition = 'transform 0.28s cubic-bezier(0.25, 0.85, 0.35, 1), opacity 0.26s ease-in';
        pageFlipper.style.transform = 'rotateY(-102deg) translateZ(16px)';
        pageFlipper.style.opacity = '0';

        setTimeout(function() {
          pageNum = targetPage;
          if (cachedNextPage === targetPage && underCanvas.width > 0 && underCanvas.height > 0) {
            if (canvas.width !== underCanvas.width || canvas.height !== underCanvas.height) {
              canvas.width = underCanvas.width;
              canvas.height = underCanvas.height;
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(underCanvas, 0, 0);
            resetBookTransformVisuals();
            pdfDoc.getPage(targetPage).then(function(page) {
              const geo = computePageGeometry(page);
              applyWrapperCssDimensions(geo.cssWidth, geo.cssHeight);
              buildTextAndAnnotations(page, targetPage, geo);
              prefetchAdjacentPages(targetPage);
            });
          } else {
            resetBookTransformVisuals();
            queueRenderPage(targetPage);
          }
          sendMessage({ type: 'PAGE_CHANGE', page: pageNum });
        }, 280);
      } else {
        prevFlipper.style.opacity = '1';
        foldShadow.style.transition = 'opacity 0.28s ease-out';
        foldShadow.style.opacity = '0';
        prevFlipper.style.transition = 'transform 0.28s cubic-bezier(0.25, 0.85, 0.35, 1)';
        prevFlipper.style.transform = 'rotateY(0deg)';

        setTimeout(function() {
          pageNum = targetPage;
          if (cachedPrevPage === targetPage && prevCanvas.width > 0 && prevCanvas.height > 0) {
            if (canvas.width !== prevCanvas.width || canvas.height !== prevCanvas.height) {
              canvas.width = prevCanvas.width;
              canvas.height = prevCanvas.height;
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(prevCanvas, 0, 0);
            resetBookTransformVisuals();
            pdfDoc.getPage(targetPage).then(function(page) {
              const geo = computePageGeometry(page);
              applyWrapperCssDimensions(geo.cssWidth, geo.cssHeight);
              buildTextAndAnnotations(page, targetPage, geo);
              prefetchAdjacentPages(targetPage);
            });
          } else {
            resetBookTransformVisuals();
            queueRenderPage(targetPage);
          }
          sendMessage({ type: 'PAGE_CHANGE', page: pageNum });
        }, 280);
      }
    }

    function cancelPageDrag(direction) {
      isFlipping = true;
      foldShadow.style.transition = 'opacity 0.22s ease';
      foldShadow.style.opacity = '0';
      curlEdge.style.opacity = '0';

      if (direction === 'next') {
        pageFlipper.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
        pageFlipper.style.transform = 'rotateY(0deg)';
      } else {
        prevFlipper.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
        prevFlipper.style.transform = 'rotateY(-115deg)';
        prevFlipper.style.opacity = '0';
      }

      setTimeout(function() {
        resetBookTransformVisuals();
      }, 225);
    }

    window.goToPage = function(num) {
      if (typeof num !== 'number' || num < 1) return;
      if (!pdfDoc) {
        pageNum = num;
        return;
      }
      if (num > pdfDoc.numPages || num === pageNum) return;

      if (num === pageNum + 1 && cachedNextPage === num) {
        commitAnimatedPageTurn('next');
      } else if (num === pageNum - 1 && cachedPrevPage === num) {
        prevFlipper.style.transform = 'rotateY(-95deg)';
        prevFlipper.style.opacity = '1';
        requestAnimationFrame(function() {
          commitAnimatedPageTurn('prev');
        });
      } else {
        pageNum = num;
        queueRenderPage(pageNum);
      }
    };

    window.setZoom = function(z) {
      const clamped = Math.max(0.6, Math.min(3.0, z));
      if (Math.abs(clamped - currentZoom) < 0.01) return;
      currentZoom = clamped;
      if (pdfDoc) renderPage(pageNum);
    };

    window.setTheme = function(theme) {
      document.body.className = 'theme-' + theme;
      var map = {
        midnight: '#0B0E14',
        obsidian: '#000000',
        forest: '#081813',
        sepia: '#EFE7D3',
        ivory: '#FAF6EE',
      };
      var bg = map[theme] || '#0B0E14';
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
    };

    // Text Selection & Floating Annotation Menu
    let selectionTimer = null;
    function scheduleSelectionCheck() {
      if (penModeActive) return;
      if (selectionTimer) clearTimeout(selectionTimer);
      selectionTimer = setTimeout(checkTextSelection, 65);
    }

    function checkTextSelection() {
      if (penModeActive) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        toolbar.style.display = 'none';
        return;
      }

      const text = sel.toString().trim();
      if (!text) {
        toolbar.style.display = 'none';
        return;
      }

      const range = sel.getRangeAt(0);
      const clientRects = range.getClientRects();
      const pageRect = canvas.getBoundingClientRect();
      if (clientRects.length === 0 || pageRect.width === 0) return;

      const normalizedRects = [];
      for (let i = 0; i < clientRects.length; i++) {
        const r = clientRects[i];
        if (r.width < 1 || r.height < 1) continue;
        normalizedRects.push({
          left: Math.max(0, (r.left - pageRect.left) / pageRect.width),
          top: Math.max(0, (r.top - pageRect.top) / pageRect.height),
          width: Math.min(1, r.width / pageRect.width),
          height: Math.min(1, r.height / pageRect.height),
        });
      }

      if (normalizedRects.length === 0) return;

      activeSelectedText = text;
      activeSelectionRects = normalizedRects;

      const firstRect = clientRects[0];
      const lastRect = clientRects[clientRects.length - 1];
      toolbar.style.display = 'flex';
      toolbar.style.left = Math.min(window.innerWidth - 130, Math.max(130, firstRect.left + firstRect.width / 2)) + 'px';

      // Place cleanly below selection if near top bar so never clipped
      if (firstRect.top < 86) {
        toolbar.classList.add('below');
        toolbar.style.top = Math.min(window.innerHeight - 60, lastRect.bottom + 14) + 'px';
      } else {
        toolbar.classList.remove('below');
        toolbar.style.top = Math.max(24, firstRect.top - 10) + 'px';
      }
    }

    function applyPdfAnnotation(type, color) {
      if (!activeSelectedText || !activeSelectionRects || activeSelectionRects.length === 0) return;

      const locObj = {
        format: 'PDF',
        pageNumber: pageNum,
        rects: activeSelectionRects
      };

      sendMessage({
        type: 'CREATE_ANNOTATION',
        annotation: {
          bookId: "${bootConfig.bookId}",
          type: type,
          color: color,
          selectedText: activeSelectedText,
          pageNumber: pageNum,
          locationJson: JSON.stringify(locObj)
        }
      });

      toolbar.style.display = 'none';
      activeSelectedText = '';
      activeSelectionRects = [];
      window.getSelection()?.removeAllRanges();
    }

    document.addEventListener('selectionchange', scheduleSelectionCheck);
    document.addEventListener('mouseup', scheduleSelectionCheck);

    window.searchPdfText = async function(query, requestId) {
      if (!pdfDoc || !query || query.trim().length < 2) {
        sendMessage({ type: 'SEARCH_RESULTS', requestId: requestId, results: [] });
        return;
      }
      const needle = query.trim().toLowerCase();
      const matches = [];
      const maxMatches = 40;
      for (let p = 1; p <= pdfDoc.numPages && matches.length < maxMatches; p++) {
        try {
          const page = await pdfDoc.getPage(p);
          const tc = await page.getTextContent();
          const fullText = tc.items
            .map(function(it) { return it.str || ''; })
            .join(' ')
            .replace(/\\s+/g, ' ');
          const lower = fullText.toLowerCase();
          const idx = lower.indexOf(needle);
          if (idx !== -1) {
            const start = Math.max(0, idx - 42);
            const end = Math.min(fullText.length, idx + needle.length + 68);
            const prefix = start > 0 ? '...' : '';
            const suffix = end < fullText.length ? '...' : '';
            matches.push({
              pageNumber: p,
              title: 'Page ' + p,
              snippet: prefix + fullText.slice(start, end).trim() + suffix
            });
          }
        } catch (err) {}
      }
      sendMessage({ type: 'SEARCH_RESULTS', requestId: requestId, results: matches });
    };

    // Listen for messages from web parent iframe
    window.addEventListener('message', function(e) {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data && data.action === 'GO_TO_PAGE' && typeof data.page === 'number') {
          window.goToPage(data.page);
        } else if (data && data.action === 'SET_THEME' && typeof data.theme === 'string') {
          window.setTheme(data.theme);
        } else if (data && data.action === 'SET_ZOOM' && typeof data.zoom === 'number') {
          window.setZoom(data.zoom);
        } else if (data && data.action === 'UPDATE_ANNOTATIONS' && Array.isArray(data.annotations)) {
          window.updateAnnotations(data.annotations);
        } else if (data && data.action === 'SET_HIGHLIGHT_MODE') {
          window.setHighlightMode(data.active, data.style, data.color);
        } else if (data && data.action === 'SEARCH_PDF' && typeof data.query === 'string') {
          window.searchPdfText(data.query, data.requestId || 0);
        }
      } catch (err) {}
    });

    function extractTextUnderRect(clientLeft, clientTop, clientRight, clientBottom) {
      const spans = textLayer.querySelectorAll('span');
      const matched = [];
      for (let i = 0; i < spans.length; i++) {
        const s = spans[i];
        if (!s.textContent || !s.textContent.trim()) continue;
        const sr = s.getBoundingClientRect();
        const overlapX = Math.min(clientRight, sr.right) - Math.max(clientLeft, sr.left);
        const overlapY = Math.min(clientBottom, sr.bottom) - Math.max(clientTop, sr.top);
        if (overlapX > 3 && overlapY > 2) {
          matched.push(s.textContent.trim());
        }
      }
      return matched.join(' ').replace(/\\s+/g, ' ').trim();
    }

    // Physical Page-Turn Drag + Tap Navigation + Highlighter Pen Drag
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let gestureMode = 'none'; // 'none' | 'tap' | 'flip-next' | 'flip-prev' | 'pen'
    let dragProgress = 0;
    let penStartRelX = 0;
    let penStartRelY = 0;
    let penCurRelX = 0;
    let penCurRelY = 0;
    let lastTapTime = 0;
    let lastTouchHandledAt = 0;

    cornerCue.addEventListener('click', function(e) {
      e.stopPropagation();
      if (!penModeActive && pdfDoc && pageNum < pdfDoc.numPages && !isFlipping) {
        commitAnimatedPageTurn('next');
      }
    });

    window.addEventListener('touchstart', function(e) {
      if (isFlipping || e.touches.length !== 1) return;
      const target = e.target;
      if (target && (target.closest('#selection-toolbar') || target.closest('#annotation-popover'))) {
        return;
      }

      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchStartTime = Date.now();
      dragProgress = 0;

      if (penModeActive) {
        const pageRect = canvas.getBoundingClientRect();
        if (
          touch.clientX >= pageRect.left &&
          touch.clientX <= pageRect.right &&
          touch.clientY >= pageRect.top &&
          touch.clientY <= pageRect.bottom
        ) {
          gestureMode = 'pen';
          penStartRelX = touch.clientX - pageRect.left;
          penStartRelY = touch.clientY - pageRect.top;
          penCurRelX = penStartRelX;
          penCurRelY = penStartRelY;

          lineDrawPreview.style.display = 'block';
          lineDrawPreview.style.left = penStartRelX + 'px';
          lineDrawPreview.style.top = (penStartRelY - 9) + 'px';
          lineDrawPreview.style.width = '4px';
          lineDrawPreview.style.height = '18px';
          if (penModeStyle === 'underline') {
            lineDrawPreview.style.backgroundColor = 'transparent';
            lineDrawPreview.style.borderBottom = '3.5px solid ' + penModeColor;
          } else {
            lineDrawPreview.style.borderBottom = 'none';
            lineDrawPreview.style.backgroundColor = penModeColor;
            lineDrawPreview.style.opacity = '0.45';
          }
        }
        return;
      }

      gestureMode = 'tap';
    }, { passive: true });

    window.addEventListener('touchmove', function(e) {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;

      if (gestureMode === 'pen' && penModeActive) {
        const pageRect = canvas.getBoundingClientRect();
        penCurRelX = Math.max(0, Math.min(pageRect.width, touch.clientX - pageRect.left));
        penCurRelY = Math.max(0, Math.min(pageRect.height, touch.clientY - pageRect.top));

        const minX = Math.min(penStartRelX, penCurRelX);
        const maxX = Math.max(penStartRelX, penCurRelX);
        const rawH = Math.abs(penCurRelY - penStartRelY);
        const snappedH = Math.max(18, rawH);
        const topY = rawH < 18
          ? ((penStartRelY + penCurRelY) / 2) - 9
          : Math.min(penStartRelY, penCurRelY);

        lineDrawPreview.style.left = minX + 'px';
        lineDrawPreview.style.top = Math.max(0, topY) + 'px';
        lineDrawPreview.style.width = Math.max(6, maxX - minX) + 'px';
        lineDrawPreview.style.height = snappedH + 'px';
        return;
      }

      if (gestureMode === 'none') return;

      // Do not turn page if user is selecting text with native handles
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        gestureMode = 'none';
        return;
      }

      // Engage physical drag-to-turn only at normal book scale when swipe is predominantly horizontal
      if (gestureMode === 'tap') {
        if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx)) {
          gestureMode = 'none';
          return;
        }
        if (currentZoom <= 1.08 && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          if (dx < 0 && pdfDoc && pageNum < pdfDoc.numPages) {
            gestureMode = 'flip-next';
            bookStage.classList.add('is-flipping');
            pageFlipper.style.transition = 'none';
            underSheet.style.opacity = '1';
          } else if (dx > 0 && pdfDoc && pageNum > 1) {
            gestureMode = 'flip-prev';
            bookStage.classList.add('is-flipping');
            prevFlipper.style.transition = 'none';
            prevFlipper.style.opacity = '1';
          } else {
            gestureMode = 'none';
          }
        }
      }

      const stageW = Math.max(260, bookStage.offsetWidth || window.innerWidth);
      if (gestureMode === 'flip-next') {
        dragProgress = Math.max(0, Math.min(1, -dx / stageW));
        const angle = -dragProgress * 100;
        pageFlipper.style.transform = 'rotateY(' + angle + 'deg) translateZ(' + (Math.sin(dragProgress * Math.PI) * 14) + 'px)';
        foldShadow.style.opacity = String(Math.max(0, 0.55 * (1 - dragProgress * 0.65)));
        curlEdge.style.opacity = String(Math.min(1, dragProgress * 2.2));
      } else if (gestureMode === 'flip-prev') {
        dragProgress = Math.max(0, Math.min(1, dx / stageW));
        const angle = -115 * (1 - dragProgress);
        prevFlipper.style.transform = 'rotateY(' + angle + 'deg)';
        foldShadow.style.opacity = String(dragProgress * 0.35);
      }
    }, { passive: true });

    window.addEventListener('touchend', function(e) {
      lastTouchHandledAt = Date.now();
      const target = e.target;
      if (target && (target.closest('#selection-toolbar') || target.closest('#annotation-popover'))) {
        return;
      }

      if (gestureMode === 'pen' && penModeActive) {
        gestureMode = 'none';
        lineDrawPreview.style.display = 'none';

        const pageRect = canvas.getBoundingClientRect();
        const w = pageRect.width || 1;
        const h = pageRect.height || 1;
        const boxW = Math.abs(penCurRelX - penStartRelX);
        const rawH = Math.abs(penCurRelY - penStartRelY);

        if (boxW < 14 && rawH < 14) {
          sendMessage({ type: 'TOGGLE_OVERLAY' });
          return;
        }

        const minX = Math.min(penStartRelX, penCurRelX);
        const finalH = Math.max(18, rawH);
        const topY = rawH < 18
          ? Math.max(0, ((penStartRelY + penCurRelY) / 2) - 9)
          : Math.min(penStartRelY, penCurRelY);

        const normRect = {
          left: Math.max(0, minX / w),
          top: Math.max(0, topY / h),
          width: Math.min(1, Math.max(18, boxW) / w),
          height: Math.min(1, finalH / h),
        };

        const extracted = extractTextUnderRect(
          pageRect.left + minX,
          pageRect.top + topY,
          pageRect.left + minX + Math.max(18, boxW),
          pageRect.top + topY + finalH
        );

        const locObj = {
          format: 'PDF',
          pageNumber: pageNum,
          rects: [normRect]
        };

        sendMessage({
          type: 'CREATE_ANNOTATION',
          annotation: {
            bookId: "${bootConfig.bookId}",
            type: penModeStyle,
            color: penModeColor,
            selectedText: extracted || ('Line ' + penModeStyle + ' • Page ' + pageNum),
            pageNumber: pageNum,
            locationJson: JSON.stringify(locObj)
          }
        });
        return;
      }

      const elapsed = Math.max(1, Date.now() - touchStartTime);
      const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartX;
      const velocity = Math.abs(endX - touchStartX) / elapsed;

      if (gestureMode === 'flip-next') {
        const shouldCommit = dragProgress >= 0.20 || velocity > 0.35;
        gestureMode = 'none';
        if (shouldCommit) {
          commitAnimatedPageTurn('next');
        } else {
          cancelPageDrag('next');
        }
        return;
      }

      if (gestureMode === 'flip-prev') {
        const shouldCommit = dragProgress >= 0.20 || velocity > 0.35;
        gestureMode = 'none';
        if (shouldCommit) {
          commitAnimatedPageTurn('prev');
        } else {
          cancelPageDrag('prev');
        }
        return;
      }

      // Check native text selection
      setTimeout(checkTextSelection, 60);
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        gestureMode = 'none';
        return;
      }

      if (gestureMode === 'tap' && e.changedTouches.length === 1) {
        gestureMode = 'none';
        if (target && target.closest('#annotations-layer')) return;

        const now = Date.now();
        if (now - lastTapTime < 290) {
          currentZoom = currentZoom > 1.15 ? 1.0 : 1.5;
          renderPage(pageNum);
          sendMessage({ type: 'ZOOM_CHANGE', zoom: currentZoom });
          lastTapTime = 0;
          return;
        }
        lastTapTime = now;

        const width = window.innerWidth;
        const zone = width * 0.22;
        if (endX < zone && pdfDoc && pageNum > 1) {
          prevFlipper.style.transform = 'rotateY(-95deg)';
          prevFlipper.style.opacity = '1';
          requestAnimationFrame(function() {
            commitAnimatedPageTurn('prev');
          });
        } else if (endX > width - zone && pdfDoc && pageNum < pdfDoc.numPages) {
          commitAnimatedPageTurn('next');
        } else {
          hideAnnotationPopover();
          sendMessage({ type: 'TOGGLE_OVERLAY' });
        }
      } else {
        gestureMode = 'none';
      }
    }, { passive: true });

    // Click navigation for desktop web browsers (skip synthetic click after touch)
    window.addEventListener('click', function(e) {
      if (Date.now() - lastTouchHandledAt < 500) return;
      if (penModeActive) return;
      const target = e.target;
      if (target && (target.closest('#selection-toolbar') || target.closest('#annotation-popover') || target.closest('#annotations-layer') || target.closest('#page-corner-cue') || target.closest('button') || target.closest('a'))) {
        return;
      }
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        return;
      }
      const width = window.innerWidth;
      const zone = width * 0.22;
      if (e.clientX < zone && pdfDoc && pageNum > 1) {
        prevFlipper.style.transform = 'rotateY(-95deg)';
        prevFlipper.style.opacity = '1';
        requestAnimationFrame(function() {
          commitAnimatedPageTurn('prev');
        });
      } else if (e.clientX > width - zone && pdfDoc && pageNum < pdfDoc.numPages) {
        commitAnimatedPageTurn('next');
      } else {
        hideAnnotationPopover();
        sendMessage({ type: 'TOGGLE_OVERLAY' });
      }
    });
  </script>
</body>
</html>`;
  }, [cleanBase64, bootConfig]);

  if (isLoading) {
    return (
      <View style={[styles.centerBox, { backgroundColor: bgColor }]}>
        <ActivityIndicator size="large" color={activeReaderTheme.accent.primary} />
        <Text style={[styles.loadingText, { color: activeReaderTheme.reader.text }]}>
          Loading PDF document...
        </Text>
      </View>
    );
  }

  if (loadError || !pdfBase64) {
    return (
      <View style={[styles.centerBox, { backgroundColor: bgColor }]}>
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Unable to Display PDF</Text>
          <Text style={[styles.errorText, { color: activeReaderTheme.text.secondary }]}>
            {loadError || 'The document content could not be loaded.'}
          </Text>
          {onBack && (
            <Pressable
              style={[styles.errorBackBtn, { backgroundColor: activeReaderTheme.accent.primary }]}
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Return to Library"
            >
              <Text style={styles.errorBackBtnText}>Return to Library</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const dockBg = activeReaderTheme.reader.headerBg;
  const dockBorder = activeReaderTheme.reader.border;

  const readerFloatingTools = (
    <>
      {/* Expanded Line Highlighter Color & Mode Strip when Pen is Active */}
      {highlighterActive && (
        <View
          style={[
            styles.penDrawer,
            {
              backgroundColor: dockBg,
              borderColor: activeReaderTheme.accent.border,
            },
          ]}
        >
          <Text style={[styles.penHintLabel, { color: activeReaderTheme.text.secondary }]}>
            Drag finger across any line to mark
          </Text>
          <View style={styles.penControlsRow}>
            <View style={styles.penColorsRow}>
              {HIGHLIGHT_COLORS.map((c) => {
                const selected = highlighterColor === c.hex;
                return (
                  <Pressable
                    key={c.name}
                    onPress={() => {
                      setHighlighterColor(c.hex);
                      onHighlightColorChange?.(c.hex);
                    }}
                    style={[
                      styles.penSwatch,
                      {
                        backgroundColor: c.hex,
                        borderColor: selected ? activeReaderTheme.reader.text : 'transparent',
                        transform: [{ scale: selected ? 1.14 : 1 }],
                      },
                    ]}
                    accessibilityLabel={`Select ${c.name} highlighter`}
                  />
                );
              })}
            </View>

            <View style={[styles.penDivider, { backgroundColor: dockBorder }]} />

            <Pressable
              onPress={() =>
                setHighlighterStyle((prev) => (prev === 'highlight' ? 'underline' : 'highlight'))
              }
              style={[
                styles.penStyleToggle,
                {
                  backgroundColor: activeReaderTheme.accent.glow,
                  borderColor: activeReaderTheme.accent.border,
                },
              ]}
            >
              <Ionicons
                name={highlighterStyle === 'underline' ? 'remove-outline' : 'color-fill-outline'}
                size={14}
                color={activeReaderTheme.accent.primary}
              />
              <Text style={[styles.penStyleText, { color: activeReaderTheme.accent.primary }]}>
                {highlighterStyle === 'underline' ? 'Line' : 'Marker'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Compact Highlighter Pen Toggle + Zoom Dock */}
      <View style={styles.bottomDockRow} pointerEvents="box-none">
        <Pressable
          onPress={() => setHighlighterActive((prev) => !prev)}
          style={[
            styles.penToggleBtn,
            {
              backgroundColor: highlighterActive ? activeReaderTheme.accent.primary : dockBg,
              borderColor: highlighterActive ? activeReaderTheme.accent.primary : dockBorder,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={highlighterActive ? 'Turn off line highlighter pen' : 'Turn on line highlighter pen'}
        >
          <Ionicons
            name="brush"
            size={15}
            color={highlighterActive ? '#0B0E14' : activeReaderTheme.accent.primary}
          />
          <Text
            style={[
              styles.penToggleText,
              {
                color: highlighterActive ? '#0B0E14' : activeReaderTheme.reader.text,
              },
            ]}
          >
            {highlighterActive ? 'Pen ON' : 'Highlight'}
          </Text>
          {!highlighterActive && (
            <View style={[styles.penActiveDot, { backgroundColor: highlighterColor }]} />
          )}
        </Pressable>

        <View
          style={[
            styles.zoomToolbar,
            {
              backgroundColor: dockBg,
              borderColor: dockBorder,
            },
          ]}
        >
          <Pressable
            onPress={handleZoomOut}
            disabled={zoomLevel <= 0.75}
            style={({ pressed }) => [
              styles.zoomBtn,
              zoomLevel <= 0.75 && styles.zoomBtnDisabled,
              pressed && styles.zoomBtnPressed,
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
          >
            <Text style={[styles.zoomBtnText, { color: activeReaderTheme.reader.text }]}>−</Text>
          </Pressable>

          <Pressable
            onPress={handleResetZoom}
            style={({ pressed }) => [styles.zoomBtnReset, pressed && styles.zoomBtnPressed]}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Reset zoom to 100 percent"
          >
            <Text style={[styles.zoomResetText, { color: activeReaderTheme.accent.primary }]}>
              {Math.round(zoomLevel * 100)}%
            </Text>
          </Pressable>

          <Pressable
            onPress={handleZoomIn}
            disabled={zoomLevel >= 2.5}
            style={({ pressed }) => [
              styles.zoomBtn,
              zoomLevel >= 2.5 && styles.zoomBtnDisabled,
              pressed && styles.zoomBtnPressed,
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
          >
            <Text style={[styles.zoomBtnText, { color: activeReaderTheme.reader.text }]}>+</Text>
          </Pressable>
        </View>
      </View>
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { backgroundColor: bgColor }]}>
        {React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: htmlContent,
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: bgColor,
          },
          title: 'PDF Reader',
        })}
        {readerFloatingTools}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        onMessage={handleMessage}
        onLoadEnd={() => {
          injectScript(`
            if (typeof window.setTheme === 'function') window.setTheme('${themeMode}');
            if (typeof window.setHighlightMode === 'function') window.setHighlightMode(${highlighterActive}, '${highlighterStyle}', '${highlighterColor}');
          `);
        }}
        style={[styles.webview, { backgroundColor: bgColor }]}
        scrollEnabled={true}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowFileAccess={true}
        allowUniversalAccessFromFileURLs={true}
      />
      {readerFloatingTools}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.sm,
  },
  errorCard: {
    maxWidth: 420,
    width: '100%',
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.status.error,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  errorText: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  errorBackBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  errorBackBtnText: {
    color: Colors.midnight.background,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  bottomDockRow: {
    position: 'absolute',
    bottom: 78,
    left: 14,
    right: 14,
    zIndex: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  penToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  penToggleText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  penActiveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.35)',
  },
  penDrawer: {
    position: 'absolute',
    bottom: 124,
    left: 14,
    maxWidth: 320,
    zIndex: 95,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
    gap: 6,
  },
  penHintLabel: {
    fontSize: 10,
    fontWeight: FontWeight.medium,
  },
  penControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  penColorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: 160,
    alignItems: 'center',
    gap: 8,
  },
  penSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
  },
  penDivider: {
    width: 1,
    height: 18,
  },
  penStyleToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  penStyleText: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  zoomToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  zoomBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnPressed: {
    opacity: 0.6,
  },
  zoomBtnDisabled: {
    opacity: 0.3,
  },
  zoomBtnText: {
    fontSize: 18,
    fontWeight: FontWeight.bold,
    lineHeight: 20,
  },
  zoomBtnReset: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  zoomResetText: {
    fontSize: 12,
    fontWeight: FontWeight.bold,
  },
});
