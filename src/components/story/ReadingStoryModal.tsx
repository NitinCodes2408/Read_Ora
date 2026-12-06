import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ViewShot, { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import {
  Book,
  Annotation,
  ReadingSessionStats,
  StoryCardThemeId,
  ReadingStatusTag,
} from '@/types';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import { getAnnotations, getReadingStats } from '@/services/libraryDatabaseService';

interface ReadingStoryModalProps {
  visible: boolean;
  onClose: () => void;
  initialBook?: Book | null;
  initialQuote?: string | null;
}

interface StoryPalette {
  id: StoryCardThemeId;
  label: string;
  bg: string;
  cardSurface: string;
  border: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  pillBg: string;
  isDark: boolean;
}

const STORY_PALETTES: StoryPalette[] = [
  {
    id: 'midnight',
    label: 'Midnight',
    bg: '#0B0E14',
    cardSurface: '#141B29',
    border: 'rgba(229, 186, 88, 0.35)',
    accent: '#E5BA58',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    pillBg: 'rgba(229, 186, 88, 0.14)',
    isDark: true,
  },
  {
    id: 'forest',
    label: 'Emerald',
    bg: '#061510',
    cardSurface: '#0E261E',
    border: 'rgba(226, 184, 87, 0.35)',
    accent: '#E2B857',
    textPrimary: '#ECFDF5',
    textSecondary: '#A7C4B8',
    pillBg: 'rgba(226, 184, 87, 0.14)',
    isDark: true,
  },
  {
    id: 'crimson',
    label: 'Velvet',
    bg: '#1A0A12',
    cardSurface: '#2B111E',
    border: 'rgba(243, 207, 122, 0.35)',
    accent: '#F3CF7A',
    textPrimary: '#FFF1F2',
    textSecondary: '#D1A7B6',
    pillBg: 'rgba(243, 207, 122, 0.14)',
    isDark: true,
  },
  {
    id: 'sepia',
    label: 'Sepia',
    bg: '#EAE0C8',
    cardSurface: '#F7F1E3',
    border: 'rgba(168, 111, 24, 0.32)',
    accent: '#A86F18',
    textPrimary: '#2D2319',
    textSecondary: '#5C4B3B',
    pillBg: 'rgba(168, 111, 24, 0.12)',
    isDark: false,
  },
  {
    id: 'ivory',
    label: 'Ivory',
    bg: '#FAF6EE',
    cardSurface: '#FFFFFF',
    border: 'rgba(179, 125, 30, 0.32)',
    accent: '#B37D1E',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    pillBg: 'rgba(179, 125, 30, 0.12)',
    isDark: false,
  },
];

const STATUS_TAGS: { id: ReadingStatusTag; label: string; badge: string; icon: string }[] = [
  { id: 'reading', label: 'Reading Now', badge: 'CURRENTLY READING', icon: 'book-outline' },
  { id: 'finished', label: 'Finished', badge: 'BOOK COMPLETED', icon: 'checkmark-done-outline' },
  { id: 'streak', label: 'Streak', badge: 'READING STREAK', icon: 'flame-outline' },
  { id: 'quote', label: 'Quote', badge: 'FAVORITE PASSAGE', icon: 'chatbox-ellipses-outline' },
];

export const ReadingStoryModal: React.FC<ReadingStoryModalProps> = ({
  visible,
  onClose,
  initialBook = null,
  initialQuote = null,
}) => {
  const { theme } = useAppTheme();
  const { books } = useLibrary();
  const storyCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);

  const defaultSelectedBookId = useMemo(() => {
    if (initialBook) return initialBook.id;
    const readBooks = books.filter((b) => b.lastReadAt);
    if (readBooks.length > 0) {
      return [...readBooks].sort(
        (a, b) => new Date(b.lastReadAt!).getTime() - new Date(a.lastReadAt!).getTime()
      )[0].id;
    }
    return books[0]?.id ?? 'habit';
  }, [initialBook, books]);

  const [customBookId, setCustomBookId] = useState<string | null>(null);
  const [customStatusTag, setCustomStatusTag] = useState<ReadingStatusTag | null>(null);
  const [storyPaletteId, setStoryPaletteId] = useState<StoryCardThemeId>('midnight');
  const [customCaption, setCustomCaption] = useState<string | null>(null);
  const caption = customCaption ?? (initialQuote || '');
  const setCaption = (val: string) => setCustomCaption(val);
  const [annotationsState, setAnnotationsState] = useState<{
    bookId: string;
    items: Annotation[];
  }>({ bookId: '', items: [] });
  const [stats, setStats] = useState<ReadingSessionStats | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const selectedBookId = customBookId ?? defaultSelectedBookId;

  const selectedBook = useMemo(
    () => (selectedBookId === 'habit' ? null : books.find((b) => b.id === selectedBookId) ?? null),
    [books, selectedBookId]
  );

  const defaultStatusTag: ReadingStatusTag = useMemo(() => {
    if (initialQuote && initialQuote.trim().length > 0) return 'quote';
    if (selectedBook && selectedBook.progressPercent >= 99) return 'finished';
    return selectedBook ? 'reading' : 'streak';
  }, [selectedBook, initialQuote]);

  const statusTag = customStatusTag ?? defaultStatusTag;

  const handleCloseModal = () => {
    setCustomBookId(null);
    setCustomStatusTag(null);
    setCustomCaption(null);
    onClose();
  };

  // Load local offline stats and selected book annotations asynchronously
  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    getReadingStats()
      .then((s) => {
        if (isMounted) setStats(s);
      })
      .catch(() => {});

    if (selectedBookId && selectedBookId !== 'habit') {
      getAnnotations(selectedBookId)
        .then((items) => {
          if (isMounted) setAnnotationsState({ bookId: selectedBookId, items });
        })
        .catch(() => {
          if (isMounted) setAnnotationsState({ bookId: selectedBookId, items: [] });
        });
    }

    return () => {
      isMounted = false;
    };
  }, [visible, selectedBookId]);

  const annotations =
    selectedBookId && selectedBookId !== 'habit' && annotationsState.bookId === selectedBookId
      ? annotationsState.items
      : [];

  const activePalette = useMemo(
    () => STORY_PALETTES.find((p) => p.id === storyPaletteId) ?? STORY_PALETTES[0],
    [storyPaletteId]
  );

  const activeStatus = useMemo(
    () => STATUS_TAGS.find((s) => s.id === statusTag) ?? STATUS_TAGS[0],
    [statusTag]
  );

  const formattedTime = useMemo(() => {
    const mins = stats?.totalReadingMinutes ?? 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }, [stats]);

  const buildTextSummary = () => {
    if (selectedBook) {
      const pct = Math.round(selectedBook.progressPercent || 0);
      const quotePart = caption.trim() ? `\n\n"${caption.trim()}"` : '';
      return `${activeStatus.label}: "${selectedBook.title}" by ${selectedBook.author} (${pct}% complete) on eReader.${quotePart}`;
    }
    return `On a ${stats?.readingStreakDays ?? 0}-day reading streak (${formattedTime} read, ${books.length} offline books) on eReader.${
      caption.trim() ? `\n\n"${caption.trim()}"` : ''
    }`;
  };

  const captureStoryImage = async (): Promise<string> => {
    if (!storyCardRef.current) {
      throw new Error('Story card preview is not ready yet.');
    }
    const uri = await captureRef(storyCardRef, {
      format: 'png',
      quality: 1.0,
    });
    return uri;
  };

  const handleShareToStory = async () => {
    try {
      setIsExporting(true);
      if (Platform.OS === 'web') {
        await Share.share({
          message: buildTextSummary(),
          title: 'My eReader Reading Status',
        });
        return;
      }

      const imageUri = await captureStoryImage();
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(imageUri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Reading Status to Story',
          UTI: 'public.png',
        });
      } else {
        await Share.share({
          message: buildTextSummary(),
          title: 'My eReader Reading Status',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to share reading story.';
      Alert.alert('Share Story', msg, [{ text: 'OK' }]);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToGallery = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Save Story',
        'Saving image directly to device gallery is supported on Android and iOS builds.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setIsExporting(true);
      const perm = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
      if (perm.status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow Photos permission so eReader can save your Reading Story image to your phone gallery.',
          [{ text: 'OK' }]
        );
        return;
      }

      const imageUri = await captureStoryImage();
      await MediaLibrary.Asset.create(imageUri);
      Alert.alert(
        'Saved to Gallery',
        'Your Reading Story card has been saved! You can upload it directly to WhatsApp Status, Instagram Story, or anywhere.',
        [{ text: 'Great!' }]
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not save story image to gallery.';
      Alert.alert('Save Failed', msg, [{ text: 'OK' }]);
    } finally {
      setIsExporting(false);
    }
  };

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleCloseModal}>
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.bg.background }]}
        edges={['top', 'bottom']}
      >
        {/* Top Modal Header */}
        <View style={[styles.topBar, { borderBottomColor: theme.bg.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
              Reading Status Story
            </Text>
            <Text style={[styles.headerSubtitle, { color: theme.text.secondary }]}>
              Create & share your offline reading milestone
            </Text>
          </View>
          <Pressable
            onPress={handleCloseModal}
            hitSlop={10}
            style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
            accessibilityRole="button"
            accessibilityLabel="Close Reading Story Studio"
          >
            <Ionicons name="close" size={20} color={theme.text.primary} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. Captured 9:16 Story Card Preview */}
          <View style={styles.previewWrapper}>
            <ViewShot
              ref={storyCardRef}
              options={{ format: 'png', quality: 1.0 }}
              style={[
                styles.storyCard,
                {
                  backgroundColor: activePalette.bg,
                  borderColor: activePalette.border,
                },
              ]}
            >
              {/* Story Top Header */}
              <View style={styles.storyTopRow}>
                <View
                  style={[
                    styles.storyStatusPill,
                    {
                      backgroundColor: activePalette.pillBg,
                      borderColor: activePalette.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={activeStatus.icon as any}
                    size={12}
                    color={activePalette.accent}
                  />
                  <Text style={[styles.storyStatusText, { color: activePalette.accent }]}>
                    {activeStatus.badge}
                  </Text>
                </View>
                <Text style={[styles.storyDateText, { color: activePalette.textSecondary }]}>
                  {todayFormatted}
                </Text>
              </View>

              {/* Story Centerpiece */}
              {selectedBook ? (
                <View style={styles.storyBookCenter}>
                  <View
                    style={[
                      styles.storyCoverFrame,
                      {
                        backgroundColor: activePalette.cardSurface,
                        borderColor: activePalette.border,
                      },
                    ]}
                  >
                    {selectedBook.coverUri ? (
                      <Image
                        source={{ uri: selectedBook.coverUri }}
                        style={styles.storyCoverImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.storyFallbackCover}>
                        <Ionicons
                          name={selectedBook.format === 'EPUB' ? 'book' : 'document-text'}
                          size={42}
                          color={activePalette.accent}
                        />
                        <Text
                          style={[
                            styles.storyFallbackFormat,
                            { color: activePalette.accent },
                          ]}
                        >
                          {selectedBook.format}
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text
                    style={[styles.storyBookTitle, { color: activePalette.textPrimary }]}
                    numberOfLines={2}
                  >
                    {selectedBook.title}
                  </Text>
                  <Text
                    style={[styles.storyBookAuthor, { color: activePalette.textSecondary }]}
                    numberOfLines={1}
                  >
                    by {selectedBook.author}
                  </Text>

                  {/* Reading Progress Bar */}
                  <View
                    style={[
                      styles.storyProgressCard,
                      {
                        backgroundColor: activePalette.cardSurface,
                        borderColor: activePalette.border,
                      },
                    ]}
                  >
                    <View style={styles.storyProgressLabels}>
                      <Text
                        style={[
                          styles.storyProgressMetric,
                          { color: activePalette.textSecondary },
                        ]}
                      >
                        {selectedBook.currentPage && selectedBook.currentPage > 0
                          ? `Page ${selectedBook.currentPage}${
                              selectedBook.totalPages ? ` of ${selectedBook.totalPages}` : ''
                            }`
                          : `${selectedBook.format} Edition`}
                      </Text>
                      <Text
                        style={[styles.storyProgressPct, { color: activePalette.accent }]}
                      >
                        {Math.round(selectedBook.progressPercent || 0)}% Done
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.storyTrack,
                        {
                          backgroundColor: activePalette.isDark
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(0,0,0,0.10)',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.storyFill,
                          {
                            backgroundColor: activePalette.accent,
                            width: `${Math.min(
                              100,
                              Math.max(4, Math.round(selectedBook.progressPercent || 0))
                            )}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                /* Habit / Streak Summary Story Mode */
                <View style={styles.storyHabitCenter}>
                  <View
                    style={[
                      styles.storyFlameCircle,
                      {
                        backgroundColor: activePalette.pillBg,
                        borderColor: activePalette.border,
                      },
                    ]}
                  >
                    <Ionicons name="flame" size={44} color={activePalette.accent} />
                  </View>
                  <Text style={[styles.storyBigNumber, { color: activePalette.textPrimary }]}>
                    {stats?.readingStreakDays ?? 0} Day Streak
                  </Text>
                  <Text style={[styles.storyHabitSub, { color: activePalette.textSecondary }]}>
                    Consistent offline reading on eReader
                  </Text>

                  <View
                    style={[
                      styles.storyStatsRow,
                      {
                        backgroundColor: activePalette.cardSurface,
                        borderColor: activePalette.border,
                      },
                    ]}
                  >
                    <View style={styles.storyStatCell}>
                      <Text style={[styles.storyStatVal, { color: activePalette.accent }]}>
                        {formattedTime}
                      </Text>
                      <Text
                        style={[styles.storyStatLbl, { color: activePalette.textSecondary }]}
                      >
                        Read Time
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.storyStatDivider,
                        { backgroundColor: activePalette.border },
                      ]}
                    />
                    <View style={styles.storyStatCell}>
                      <Text style={[styles.storyStatVal, { color: activePalette.accent }]}>
                        {stats?.booksCompletedCount ?? 0}
                      </Text>
                      <Text
                        style={[styles.storyStatLbl, { color: activePalette.textSecondary }]}
                      >
                        Completed
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.storyStatDivider,
                        { backgroundColor: activePalette.border },
                      ]}
                    />
                    <View style={styles.storyStatCell}>
                      <Text style={[styles.storyStatVal, { color: activePalette.accent }]}>
                        {books.length}
                      </Text>
                      <Text
                        style={[styles.storyStatLbl, { color: activePalette.textSecondary }]}
                      >
                        Books
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Optional User Quote / Status Thought */}
              {caption.trim().length > 0 ? (
                <View
                  style={[
                    styles.storyQuoteBox,
                    {
                      backgroundColor: activePalette.cardSurface,
                      borderLeftColor: activePalette.accent,
                    },
                  ]}
                >
                  <Text
                    style={[styles.storyQuoteText, { color: activePalette.textPrimary }]}
                    numberOfLines={3}
                  >
                    &ldquo;{caption.trim()}&rdquo;
                  </Text>
                </View>
              ) : null}

              {/* Story Footer Branding */}
              <View style={[styles.storyFooterRow, { borderTopColor: activePalette.border }]}>
                <View style={styles.storyBrandLeft}>
                  <Image
                    source={require('../../../assets/images/icon.png')}
                    style={styles.storyMiniIcon}
                  />
                  <View>
                    <Text
                      style={[styles.storyBrandName, { color: activePalette.textPrimary }]}
                    >
                      eReader
                    </Text>
                    <Text
                      style={[
                        styles.storyBrandTagline,
                        { color: activePalette.textSecondary },
                      ]}
                    >
                      Your Books. Your World.
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.storyStreakChip,
                    { backgroundColor: activePalette.pillBg },
                  ]}
                >
                  <Ionicons name="flame" size={12} color={activePalette.accent} />
                  <Text style={[styles.storyStreakChipText, { color: activePalette.accent }]}>
                    {stats?.readingStreakDays ?? 0}d streak
                  </Text>
                </View>
              </View>
            </ViewShot>
          </View>

          {/* 2. Customize Controls */}
          <View style={styles.controlsSection}>
            {/* Book Picker */}
            <Text style={[styles.controlLabel, { color: theme.accent.primary }]}>
              SELECT BOOK OR HABIT
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsScroll}
            >
              <Pressable
                onPress={() => setCustomBookId('habit')}
                style={[
                  styles.choicePill,
                  {
                    backgroundColor:
                      selectedBookId === 'habit'
                        ? theme.accent.primary
                        : theme.bg.surfaceElevated,
                    borderColor:
                      selectedBookId === 'habit' ? theme.accent.primary : theme.bg.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    {
                      color:
                        selectedBookId === 'habit' ? theme.text.inverse : theme.text.secondary,
                    },
                  ]}
                >
                  Reading Habit Summary
                </Text>
              </Pressable>

              {books.map((b) => {
                const isSel = selectedBookId === b.id;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => setCustomBookId(b.id)}
                    style={[
                      styles.choicePill,
                      {
                        backgroundColor: isSel
                          ? theme.accent.primary
                          : theme.bg.surfaceElevated,
                        borderColor: isSel ? theme.accent.primary : theme.bg.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.choicePillText,
                        { color: isSel ? theme.text.inverse : theme.text.secondary },
                      ]}
                      numberOfLines={1}
                    >
                      {b.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Status Badge Selector */}
            <Text style={[styles.controlLabel, { color: theme.accent.primary }]}>
              READING STATUS TAG
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillsScroll}
            >
              {STATUS_TAGS.map((tag) => {
                const isSel = statusTag === tag.id;
                return (
                  <Pressable
                    key={tag.id}
                    onPress={() => setCustomStatusTag(tag.id)}
                    style={[
                      styles.choicePill,
                      {
                        backgroundColor: isSel
                          ? theme.accent.glow
                          : theme.bg.surfaceElevated,
                        borderColor: isSel ? theme.accent.primary : theme.bg.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={tag.icon as any}
                      size={13}
                      color={isSel ? theme.accent.primary : theme.text.secondary}
                    />
                    <Text
                      style={[
                        styles.choicePillText,
                        { color: isSel ? theme.accent.primary : theme.text.secondary },
                      ]}
                    >
                      {tag.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Story Card Style Selector */}
            <Text style={[styles.controlLabel, { color: theme.accent.primary }]}>
              STORY CARD STYLE
            </Text>
            <View style={styles.paletteRow}>
              {STORY_PALETTES.map((pal) => {
                const isSel = storyPaletteId === pal.id;
                return (
                  <Pressable
                    key={pal.id}
                    onPress={() => setStoryPaletteId(pal.id)}
                    style={[
                      styles.paletteBtn,
                      {
                        backgroundColor: theme.bg.surfaceElevated,
                        borderColor: isSel ? theme.accent.primary : theme.bg.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.paletteSwatch,
                        { backgroundColor: pal.bg, borderColor: pal.accent },
                      ]}
                    />
                    <Text
                      style={[
                        styles.paletteLabel,
                        {
                          color: isSel ? theme.accent.primary : theme.text.secondary,
                        },
                      ]}
                    >
                      {pal.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Status Thought / Quote Input */}
            <Text style={[styles.controlLabel, { color: theme.accent.primary }]}>
              ADD A QUOTE OR THOUGHT (OPTIONAL)
            </Text>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Write what you are enjoying about this book..."
              placeholderTextColor={theme.text.tertiary}
              multiline
              maxLength={160}
              style={[
                styles.captionInput,
                {
                  backgroundColor: theme.bg.input,
                  borderColor: theme.bg.border,
                  color: theme.text.primary,
                },
              ]}
            />

            {/* Quick-pick saved Highlights from selected book */}
            {annotations.length > 0 && (
              <View style={styles.highlightsBlock}>
                <Text style={[styles.highlightsHint, { color: theme.text.tertiary }]}>
                  Tap a saved highlight from this book to include it:
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pillsScroll}
                >
                  {annotations.slice(0, 6).map((ann) => (
                    <Pressable
                      key={ann.id}
                      onPress={() => setCaption(ann.selectedText.slice(0, 155))}
                      style={[
                        styles.highlightChip,
                        {
                          backgroundColor: theme.bg.surfaceElevated,
                          borderColor: theme.accent.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.highlightChipText, { color: theme.text.secondary }]}
                        numberOfLines={1}
                      >
                        &ldquo;{ann.selectedText}&rdquo;
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Export Action Bar */}
        <View
          style={[
            styles.bottomActions,
            {
              backgroundColor: theme.bg.surface,
              borderTopColor: theme.bg.border,
            },
          ]}
        >
          <Pressable
            onPress={handleSaveToGallery}
            disabled={isExporting}
            style={({ pressed }) => [
              styles.secondaryActionBtn,
              {
                backgroundColor: theme.bg.surfaceElevated,
                borderColor: theme.bg.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="download-outline" size={18} color={theme.text.primary} />
            <Text style={[styles.secondaryActionText, { color: theme.text.primary }]}>
              Save Image
            </Text>
          </Pressable>

          <Pressable
            onPress={handleShareToStory}
            disabled={isExporting}
            style={({ pressed }) => [
              styles.primaryActionBtn,
              { backgroundColor: theme.accent.primary },
              pressed && styles.pressed,
            ]}
          >
            {isExporting ? (
              <ActivityIndicator size="small" color={theme.text.inverse} />
            ) : (
              <>
                <Ionicons name="share-social" size={18} color={theme.text.inverse} />
                <Text style={[styles.primaryActionText, { color: theme.text.inverse }]}>
                  Upload to Story
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  headerSubtitle: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  previewWrapper: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  storyCard: {
    width: 296,
    minHeight: 430,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    padding: Spacing.md,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  storyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  storyStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  storyStatusText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.7,
  },
  storyDateText: {
    fontSize: 10,
    fontWeight: FontWeight.medium,
  },
  storyBookCenter: {
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  storyCoverFrame: {
    width: 112,
    height: 158,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  storyCoverImg: {
    width: '100%',
    height: '100%',
  },
  storyFallbackCover: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  storyFallbackFormat: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.8,
  },
  storyBookTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 6,
  },
  storyBookAuthor: {
    fontSize: FontSize.xs,
    marginTop: 3,
    marginBottom: Spacing.sm,
  },
  storyProgressCard: {
    width: '100%',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.sm,
  },
  storyProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  storyProgressMetric: {
    fontSize: 10,
    fontWeight: FontWeight.medium,
  },
  storyProgressPct: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  storyTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  storyFill: {
    height: '100%',
    borderRadius: 3,
  },
  storyHabitCenter: {
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  storyFlameCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  storyBigNumber: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
  },
  storyHabitSub: {
    fontSize: FontSize.xs,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  storyStatsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingVertical: Spacing.sm,
  },
  storyStatCell: {
    flex: 1,
    alignItems: 'center',
  },
  storyStatVal: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  storyStatLbl: {
    fontSize: 10,
    marginTop: 2,
  },
  storyStatDivider: {
    width: 1,
    height: 26,
  },
  storyQuoteBox: {
    borderRadius: BorderRadius.sm,
    borderLeftWidth: 3,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: Spacing.sm,
  },
  storyQuoteText: {
    fontSize: FontSize.xs,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  storyFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
  },
  storyBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  storyMiniIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
  },
  storyBrandName: {
    fontSize: 12,
    fontWeight: FontWeight.bold,
  },
  storyBrandTagline: {
    fontSize: 9,
  },
  storyStreakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  storyStreakChipText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  controlsSection: {
    gap: Spacing.sm,
  },
  controlLabel: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.7,
    marginTop: Spacing.xs,
  },
  pillsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  choicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    maxWidth: 210,
  },
  choicePillText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paletteBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    gap: 5,
  },
  paletteSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
  paletteLabel: {
    fontSize: 10,
    fontWeight: FontWeight.semiBold,
  },
  captionInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    minHeight: 68,
    fontSize: FontSize.sm,
    textAlignVertical: 'top',
  },
  highlightsBlock: {
    gap: 6,
  },
  highlightsHint: {
    fontSize: FontSize.xxs,
  },
  highlightChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    maxWidth: 220,
  },
  highlightChipText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  bottomActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  secondaryActionText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  primaryActionBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: BorderRadius.md,
  },
  primaryActionText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  pressed: {
    opacity: 0.8,
  },
});
