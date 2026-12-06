import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { EReaderLogo } from '@/components/common/EReaderLogo';
import { SearchInput } from '@/components/common/SearchInput';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/common/Button';
import { GreetingCard } from '@/components/home/GreetingCard';
import { QuickStatsCard } from '@/components/home/QuickStatsCard';
import { ActionShortcuts } from '@/components/home/ActionShortcuts';
import { ReadingStoryModal } from '@/components/story/ReadingStoryModal';
import { HighlightsNotebookModal } from '@/components/story/HighlightsNotebookModal';
import { useLibrary } from '@/hooks/useLibrary';
import { useAppTheme } from '@/context/ThemeContext';
import { formatFileSize, formatDate } from '@/utils/fileUtils';
import { Book } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { books, refresh, importBook } = useLibrary();
  const [searchQuery, setSearchQuery] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [storyTargetBook, setStoryTargetBook] = useState<Book | null>(null);
  const [storyQuote, setStoryQuote] = useState<string | null>(null);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);

  // Refresh library data whenever Home tab comes into focus
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Determine current active or most recent book
  const recentBook = useMemo(() => {
    if (books.length === 0) return null;
    const readBooks = books.filter((b) => b.lastReadAt);
    if (readBooks.length > 0) {
      return [...readBooks].sort(
        (a, b) => new Date(b.lastReadAt!).getTime() - new Date(a.lastReadAt!).getTime()
      )[0];
    }
    return books[0];
  }, [books]);

  // Other recently added books
  const otherRecentBooks = useMemo(() => {
    if (books.length <= 1) return [];
    return books.filter((b) => b.id !== recentBook?.id).slice(0, 4);
  }, [books, recentBook]);

  // Matching books when user searches from the sticky Home search bar
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
    );
  }, [books, searchQuery]);

  const handleImportBook = async () => {
    try {
      setIsImporting(true);
      const result = await importBook();

      if (result.success) {
        Alert.alert(
          'Book Saved in Library',
          `"${result.book.title}" (${result.book.format}) was added to your library.`,
          [
            {
              text: 'Read Now',
              onPress: () => {
                router.push({
                  pathname: '/reader/[id]',
                  params: { id: result.book.id },
                });
              },
            },
            {
              text: 'Go to Library',
              onPress: () => router.push('/(tabs)/library'),
            },
            { text: 'Done', style: 'cancel' },
          ]
        );
      } else {
        if (!result.canceled && result.error) {
          Alert.alert('Import Failed', result.error, [{ text: 'OK' }]);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected error during import';
      Alert.alert('Import Error', msg, [{ text: 'OK' }]);
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenRecentBook = () => {
    if (!recentBook) return;
    router.push({
      pathname: '/reader/[id]',
      params: { id: recentBook.id },
    });
  };

  const handleOpenStoryStudio = (targetBook: Book | null = null, quote: string | null = null) => {
    setStoryTargetBook(targetBook);
    setStoryQuote(quote);
    setIsStoryModalOpen(true);
  };

  const handleNotificationPress = () => {
    Alert.alert(
      'Reading Reminders',
      'Your local reading sessions, streaks, and theme preferences work 100% offline on this device.',
      [{ text: 'Close' }]
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* Sticky Top Bar & Search Bar */}
      <View
        style={[
          styles.stickyHeaderContainer,
          {
            backgroundColor: theme.bg.background,
            borderBottomColor: theme.bg.borderSubtle,
          },
        ]}
      >
        <View style={styles.stickyHeaderContent}>
          <View style={styles.topBar}>
            <EReaderLogo variant="transparent" width={210} style={styles.logo} />
            <Pressable
              onPress={handleNotificationPress}
              accessibilityRole="button"
              accessibilityLabel="Offline Status & Reminders"
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: theme.bg.surface,
                  borderColor: theme.bg.border,
                },
                pressed && styles.iconButtonPressed,
              ]}
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color={theme.text.primary}
              />
            </Pressable>
          </View>

          {/* Sticky Greeting Line */}
          <GreetingCard />

          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search your offline library..."
            style={styles.searchBar}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Local Search Results */}
        {searchQuery.trim().length > 0 && (
          <View
            style={[
              styles.searchResultsContainer,
              {
                backgroundColor: theme.bg.surface,
                borderColor: theme.bg.border,
              },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>
                Library Matches ({searchResults.length})
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/library')}>
                <Text style={[styles.sectionAction, { color: theme.accent.primary }]}>
                  Open Library
                </Text>
              </Pressable>
            </View>

            {searchResults.length > 0 ? (
              searchResults.map((book) => (
                <Pressable
                  key={book.id}
                  onPress={() =>
                    router.push({
                      pathname: '/reader/[id]',
                      params: { id: book.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.searchResultItem,
                    {
                      backgroundColor: theme.bg.surfaceElevated,
                      borderColor: theme.bg.border,
                    },
                    pressed && styles.miniCardPressed,
                  ]}
                >
                  <Ionicons
                    name={book.format === 'EPUB' ? 'book' : 'document-text'}
                    size={22}
                    color={theme.accent.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.searchResultTitle, { color: theme.text.primary }]}
                      numberOfLines={1}
                    >
                      {book.title}
                    </Text>
                    <Text style={[styles.searchResultAuthor, { color: theme.text.secondary }]}>
                      by {book.author}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.miniFormatTag,
                      {
                        backgroundColor: theme.bg.darkest,
                        borderColor: theme.accent.border,
                      },
                    ]}
                  >
                    <Text style={[styles.miniFormatText, { color: theme.accent.primary }]}>
                      {book.format}
                    </Text>
                  </View>
                </Pressable>
              ))
            ) : (
              <View style={styles.noSearchMatch}>
                <Text style={[styles.noSearchMatchText, { color: theme.text.secondary }]}>
                  No books found in your offline library for &quot;{searchQuery}&quot;
                </Text>
                <Pressable
                  onPress={handleImportBook}
                  style={[styles.searchImportBtn, { backgroundColor: theme.accent.primary }]}
                >
                  <Ionicons name="add" size={15} color={theme.text.inverse} />
                  <Text style={[styles.searchImportBtnText, { color: theme.text.inverse }]}>
                    Import Book from Device
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* Continue Reading Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>
            Continue Reading
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/library')}
            accessibilityRole="button"
            accessibilityLabel="View all books in library"
          >
            <Text style={[styles.sectionAction, { color: theme.accent.primary }]}>
              View Library
            </Text>
          </Pressable>
        </View>

        {recentBook ? (
          <Card variant="goldAccent" style={styles.recentBookCard}>
            <View style={styles.recentContent}>
              <View
                style={[
                  styles.recentCoverBox,
                  {
                    backgroundColor: theme.bg.surfaceElevated,
                    borderColor: theme.bg.border,
                  },
                ]}
              >
                {recentBook.coverUri ? (
                  <Image
                    source={{ uri: recentBook.coverUri }}
                    style={styles.recentCoverImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons
                    name={recentBook.format === 'EPUB' ? 'book' : 'document-text'}
                    size={28}
                    color={theme.accent.primary}
                  />
                )}
                <View
                  style={[
                    styles.recentFormatTag,
                    {
                      backgroundColor: theme.bg.darkest,
                      borderColor: theme.accent.border,
                    },
                  ]}
                >
                  <Text style={[styles.recentFormatText, { color: theme.accent.primary }]}>
                    {recentBook.format}
                  </Text>
                </View>
              </View>

              <View style={styles.recentDetails}>
                <Text
                  style={[styles.recentTitle, { color: theme.text.primary }]}
                  numberOfLines={2}
                >
                  {recentBook.title}
                </Text>
                <Text style={[styles.recentAuthor, { color: theme.text.secondary }]}>
                  {recentBook.author}
                </Text>
                <Text style={[styles.recentMeta, { color: theme.text.tertiary }]}>
                  {recentBook.currentPage && recentBook.currentPage > 0
                    ? `Page ${recentBook.currentPage}${
                        recentBook.totalPages ? ` of ${recentBook.totalPages}` : ''
                      } • `
                    : `Added ${formatDate(recentBook.addedAt)} • `}
                  {formatFileSize(recentBook.fileSizeBytes)}
                </Text>

                {recentBook.progressPercent > 0 && (
                  <View style={styles.recentProgressContainer}>
                    <View
                      style={[
                        styles.recentProgressBarBg,
                        { backgroundColor: theme.bg.surfaceHighlight },
                      ]}
                    >
                      <View
                        style={[
                          styles.recentProgressBarFill,
                          {
                            backgroundColor: theme.accent.primary,
                            width: `${Math.min(100, Math.max(5, recentBook.progressPercent))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.recentProgressPercent, { color: theme.accent.primary }]}>
                      {recentBook.progressPercent}%
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.recentActionsRow}>
              <Button
                title={recentBook.progressPercent > 0 ? 'Continue Reading' : 'Start Reading'}
                onPress={handleOpenRecentBook}
                variant="primary"
                size="md"
                style={styles.continueButton}
              />
              <Pressable
                onPress={() => handleOpenStoryStudio(recentBook)}
                accessibilityRole="button"
                accessibilityLabel="Share reading status story"
                style={({ pressed }) => [
                  styles.storyQuickBtn,
                  {
                    backgroundColor: theme.bg.surfaceElevated,
                    borderColor: theme.accent.border,
                  },
                  pressed && styles.miniCardPressed,
                ]}
              >
                <Ionicons name="share-social-outline" size={18} color={theme.accent.primary} />
              </Pressable>
            </View>
          </Card>
        ) : (
          <Card variant="default" style={styles.continueReadingCard}>
            <EmptyState
              icon={<Ionicons name="book-outline" size={30} color={theme.accent.primary} />}
              title="No Book in Progress"
              description="Your imported PDF, EPUB, and TXT books will appear here with saved position, highlights, and bookmarks."
              actionTitle={isImporting ? 'Importing...' : '+ Import Book'}
              onActionPress={handleImportBook}
            />
          </Card>
        )}

        {/* Recently Added Books */}
        {otherRecentBooks.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>
                Recently Added
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/library')}
                accessibilityRole="button"
                accessibilityLabel="View all books"
              >
                <Text style={[styles.sectionAction, { color: theme.accent.primary }]}>
                  See All ({books.length})
                </Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalBooksScroll}
            >
              {otherRecentBooks.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    router.push({
                      pathname: '/reader/[id]',
                      params: { id: item.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.miniBookCard,
                    {
                      backgroundColor: theme.bg.surface,
                      borderColor: theme.bg.border,
                    },
                    pressed && styles.miniCardPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Read ${item.title}`}
                >
                  <View
                    style={[
                      styles.miniCoverBox,
                      { backgroundColor: theme.bg.surfaceElevated },
                    ]}
                  >
                    {item.coverUri ? (
                      <Image
                        source={{ uri: item.coverUri }}
                        style={styles.miniCoverImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons
                        name={
                          item.format === 'EPUB'
                            ? 'book'
                            : item.format === 'PDF'
                            ? 'document-text'
                            : 'document'
                        }
                        size={20}
                        color={theme.accent.primary}
                      />
                    )}
                    <View
                      style={[
                        styles.miniFormatTag,
                        {
                          backgroundColor: theme.bg.darkest,
                          borderColor: theme.accent.border,
                        },
                      ]}
                    >
                      <Text style={[styles.miniFormatText, { color: theme.accent.primary }]}>
                        {item.format}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.miniTitle, { color: theme.text.primary }]}
                    numberOfLines={2}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.miniAuthor, { color: theme.text.tertiary }]}
                    numberOfLines={1}
                  >
                    {item.author}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {/* Quick Action Shortcuts (Library & Post Reading Story) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Quick Access</Text>
        </View>
        <ActionShortcuts
          onImportPress={handleImportBook}
          onShareStoryPress={() => handleOpenStoryStudio(recentBook)}
          onOpenNotebookPress={() => setIsNotebookOpen(true)}
          bookCount={books.length}
        />

        {/* Compact Reading Progress & Habit Tracker */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Reading Habit</Text>
          <Pressable
            onPress={() => router.push('/(tabs)/insights')}
            accessibilityRole="button"
            accessibilityLabel="View all reading insights"
          >
            <Text style={[styles.sectionAction, { color: theme.accent.primary }]}>
              Detailed Stats
            </Text>
          </Pressable>
        </View>
        <QuickStatsCard />

        {/* Offline Import Banner */}
        <Card variant="goldAccent" style={styles.importBanner}>
          <View style={styles.bannerContent}>
            <View
              style={[
                styles.bannerIconBox,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="folder-open" size={24} color={theme.accent.primary} />
            </View>
            <View style={styles.bannerTextBox}>
              <Text style={[styles.bannerTitle, { color: theme.text.primary }]}>
                {books.length > 0 ? 'Add More to Your Library' : 'Build Your Offline Library'}
              </Text>
              <Text style={[styles.bannerSub, { color: theme.text.secondary }]}>
                Import PDF documents, EPUB e-books, or TXT files directly into 100% offline storage.
              </Text>
            </View>
          </View>
          <Button
            title={isImporting ? 'Importing...' : '+ Import Book (PDF, EPUB, TXT)'}
            onPress={handleImportBook}
            variant="primary"
            size="md"
            style={styles.bannerButton}
          />
        </Card>
      </ScrollView>

      {/* Reading Story Studio Modal */}
      <ReadingStoryModal
        visible={isStoryModalOpen}
        initialBook={storyTargetBook}
        initialQuote={storyQuote}
        onClose={() => {
          setIsStoryModalOpen(false);
          setStoryQuote(null);
        }}
      />

      {/* Highlights & Notes Notebook */}
      <HighlightsNotebookModal
        visible={isNotebookOpen}
        onClose={() => setIsNotebookOpen(false)}
        onShareQuote={(book, quote) => handleOpenStoryStudio(book, quote)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  stickyHeaderContainer: {
    zIndex: 10,
    borderBottomWidth: 1,
  },
  stickyHeaderContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : Spacing.md,
    paddingBottom: Spacing.xs,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl + 20,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xs,
  },
  logo: {
    alignItems: 'flex-start',
    marginTop: Spacing.xs,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonPressed: {
    opacity: 0.7,
  },
  searchBar: {
    marginBottom: Spacing.xxs,
  },
  searchResultsContainer: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    borderWidth: 1,
  },
  searchResultTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  searchResultAuthor: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  noSearchMatch: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  noSearchMatchText: {
    fontSize: FontSize.xs,
    textAlign: 'center',
  },
  searchImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  searchImportBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semiBold,
    lineHeight: 24,
  },
  sectionAction: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  continueReadingCard: {
    padding: Spacing.none,
    marginBottom: Spacing.lg,
  },
  recentBookCard: {
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  recentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  recentCoverBox: {
    width: 56,
    height: 76,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
    position: 'relative',
    overflow: 'hidden',
  },
  recentCoverImage: {
    width: '100%',
    height: '100%',
  },
  recentFormatTag: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  recentFormatText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
  },
  recentDetails: {
    flex: 1,
  },
  recentTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
    lineHeight: 20,
  },
  recentAuthor: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  recentMeta: {
    fontSize: FontSize.xxs,
    marginTop: 4,
  },
  recentProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  recentProgressBarBg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  recentProgressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  recentProgressPercent: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
  },
  horizontalBooksScroll: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.md,
  },
  miniBookCard: {
    width: 120,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  miniCardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  miniCoverBox: {
    width: '100%',
    height: 80,
    borderRadius: BorderRadius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    position: 'relative',
    overflow: 'hidden',
  },
  miniCoverImage: {
    width: '100%',
    height: '100%',
  },
  miniFormatTag: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    borderWidth: 1,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 2,
  },
  miniFormatText: {
    fontSize: 8,
    fontWeight: FontWeight.bold,
  },
  miniTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
    lineHeight: 16,
  },
  miniAuthor: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
  recentActionsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'center',
  },
  continueButton: {
    flex: 1,
  },
  storyQuickBtn: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importBanner: {
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextBox: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
    lineHeight: 22,
  },
  bannerSub: {
    fontSize: FontSize.sm,
    marginTop: 2,
    lineHeight: 18,
  },
  bannerButton: {
    width: '100%',
  },
});
