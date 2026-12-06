import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  ActivityIndicator,
  ActionSheetIOS,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Book, SortOption } from '@/types';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { Header } from '@/components/common/Header';
import { SearchInput } from '@/components/common/SearchInput';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterBar, FilterType } from '@/components/library/FilterBar';
import { BookGridCard } from '@/components/library/BookGridCard';
import { BookActionModal } from '@/components/library/BookActionModal';
import { ReadingStoryModal } from '@/components/story/ReadingStoryModal';
import { HighlightsNotebookModal } from '@/components/story/HighlightsNotebookModal';
import { useLibrary } from '@/hooks/useLibrary';
import { useAppTheme } from '@/context/ThemeContext';

export default function LibraryScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { books, isLoading, refresh, importBook, removeBook, renameBook } = useLibrary();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
  const [sortOption, setSortOption] = useState<SortOption>('recent');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [storyBook, setStoryBook] = useState<Book | null>(null);
  const [storyQuote, setStoryQuote] = useState<string | null>(null);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Refresh library data whenever tab comes into focus
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleImportPress = async () => {
    try {
      setIsImporting(true);
      const result = await importBook();

      if (result.success) {
        Alert.alert(
          'Book Saved in Library',
          `"${result.book.title}" (${result.book.format}) was successfully stored in your offline library.`,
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
              text: 'View Details',
              onPress: () => setSelectedBook(result.book),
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

  const handleSortPress = () => {
    const options: SortOption[] = ['recent', 'title', 'size'];
    const labels = ['Most Recent', 'Alphabetical (A-Z)', 'File Size (Largest)'];

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...labels, 'Cancel'],
          cancelButtonIndex: 3,
          title: 'Sort Library',
        },
        (buttonIndex) => {
          if (buttonIndex < 3) {
            setSortOption(options[buttonIndex]);
          }
        }
      );
    } else {
      Alert.alert('Sort Library', 'Choose how to order your books:', [
        { text: 'Most Recent', onPress: () => setSortOption('recent') },
        { text: 'Alphabetical (A-Z)', onPress: () => setSortOption('title') },
        { text: 'File Size', onPress: () => setSortOption('size') },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const displayedBooks = useMemo(() => {
    let result = [...books];

    if (activeFilter !== 'ALL') {
      result = result.filter((b) => b.format === activeFilter);
    }

    if (searchQuery.trim().length > 0) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.originalFilename.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => {
      if (sortOption === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortOption === 'size') {
        return b.fileSizeBytes - a.fileSizeBytes;
      }
      return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    });

    return result;
  }, [books, activeFilter, searchQuery, sortOption]);

  const { width: screenWidth } = useWindowDimensions();
  const isCompact = screenWidth < 340;
  const horizontalPadding = isCompact ? 12 : Spacing.lg;
  const gridGap = isCompact ? 8 : 12;
  const numColumns = 3;
  const availableWidth = screenWidth - horizontalPadding * 2 - gridGap * (numColumns - 1);
  const itemWidth = Math.max(56, Math.floor(availableWidth / numColumns));
  const coverHeight = Math.floor(itemWidth * 1.48);

  const bookCountText = `${books.length} ${books.length === 1 ? 'Book' : 'Books'} • Offline`;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg.background }]}
      edges={['top', 'left', 'right']}
    >
      <Header
        title="My Library"
        subtitle={bookCountText}
        rightAction={
          <View style={styles.headerRightActions}>
            <Pressable
              onPress={() => setIsNotebookOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Highlights and Notes Notebook"
              style={({ pressed }) => [
                styles.headerSwapButton,
                {
                  backgroundColor: theme.bg.surfaceElevated,
                  borderColor: theme.bg.border,
                },
                pressed && styles.buttonPressed,
              ]}
            >
              <Ionicons name="journal-outline" size={17} color={theme.accent.primary} />
            </Pressable>
            <Pressable
              onPress={handleSortPress}
              accessibilityRole="button"
              accessibilityLabel="Sort books"
              style={({ pressed }) => [
                styles.headerSwapButton,
                {
                  backgroundColor: theme.bg.surfaceElevated,
                  borderColor: theme.bg.border,
                },
                pressed && styles.buttonPressed,
              ]}
            >
              <Ionicons name="swap-vertical" size={17} color={theme.text.secondary} />
            </Pressable>
            <Pressable
              onPress={handleImportPress}
              disabled={isImporting}
              accessibilityRole="button"
              accessibilityLabel="Import new book"
              style={({ pressed }) => [
                styles.headerAddButton,
                { backgroundColor: theme.accent.primary },
                pressed && styles.buttonPressed,
                isImporting && styles.buttonDisabled,
              ]}
            >
              {isImporting ? (
                <ActivityIndicator size="small" color={theme.text.inverse} />
              ) : (
                <Ionicons name="add" size={20} color={theme.text.inverse} />
              )}
            </Pressable>
          </View>
        }
      />

      {/* Sticky Search & Filter Bar */}
      <View
        style={[
          styles.stickyHeaderContainer,
          {
            backgroundColor: theme.bg.background,
            borderBottomColor: theme.bg.borderSubtle,
          },
        ]}
      >
        <View style={[styles.stickyHeaderContent, { paddingHorizontal: horizontalPadding }]}>
          <SearchInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search offline library..."
            style={styles.searchBar}
          />

          <FilterBar
            selectedFilter={activeFilter}
            onSelectFilter={setActiveFilter}
            onSortPress={handleSortPress}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.accent.primary} />
            <Text style={[styles.loadingText, { color: theme.text.secondary }]}>
              Loading your library...
            </Text>
          </View>
        )}

        {!isLoading && books.length === 0 && (
          <>
            <Card variant="default" style={styles.emptyCard}>
              <EmptyState
                icon={
                  <Ionicons
                    name="library-outline"
                    size={34}
                    color={theme.accent.primary}
                  />
                }
                title="Your Library is Empty"
                description="Import PDF, EPUB, or TXT books from your phone or tablet to start building your pure offline digital library."
                actionTitle={isImporting ? 'Importing...' : '+ Import Book'}
                onActionPress={handleImportPress}
              />
            </Card>

            <View style={styles.guideSection}>
              <Text style={[styles.guideTitle, { color: theme.text.primary }]}>
                Supported File Formats
              </Text>

              <View style={styles.formatGrid}>
                {[
                  {
                    badge: 'PDF',
                    label: 'Standard Documents',
                    desc: 'High fidelity pages, diagrams, and textbook layouts.',
                  },
                  {
                    badge: 'EPUB',
                    label: 'Reflowable E-Books',
                    desc: 'Dynamic font scaling, custom margins, and 5 app themes.',
                  },
                  {
                    badge: 'TXT',
                    label: 'Plain Text Files',
                    desc: 'Lightweight, distraction-free offline reading.',
                  },
                ].map((f) => (
                  <View
                    key={f.badge}
                    style={[
                      styles.formatItem,
                      {
                        backgroundColor: theme.bg.surface,
                        borderColor: theme.bg.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.formatBadge,
                        {
                          backgroundColor: theme.accent.glow,
                          borderColor: theme.accent.border,
                        },
                      ]}
                    >
                      <Text style={[styles.formatBadgeText, { color: theme.accent.primary }]}>
                        {f.badge}
                      </Text>
                    </View>
                    <Text style={[styles.formatLabel, { color: theme.text.primary }]}>
                      {f.label}
                    </Text>
                    <Text style={[styles.formatDesc, { color: theme.text.secondary }]}>
                      {f.desc}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        {!isLoading && books.length > 0 && displayedBooks.length === 0 && (
          <Card variant="default" style={styles.emptyCard}>
            <EmptyState
              icon={
                <Ionicons
                  name="search-outline"
                  size={32}
                  color={theme.text.tertiary}
                />
              }
              title="No Matching Books"
              description={`No ${activeFilter !== 'ALL' ? activeFilter + ' ' : ''}books match "${searchQuery}".`}
              actionTitle="Clear Filter"
              onActionPress={() => {
                setSearchQuery('');
                setActiveFilter('ALL');
              }}
            />
          </Card>
        )}

        {!isLoading && displayedBooks.length > 0 && (
          <View style={[styles.booksGrid, { gap: gridGap }]}>
            {displayedBooks.map((book) => (
              <BookGridCard
                key={book.id}
                book={book}
                itemWidth={itemWidth}
                coverHeight={coverHeight}
                onPress={() =>
                  router.push({
                    pathname: '/reader/[id]',
                    params: { id: book.id },
                  })
                }
                onOptionsPress={() => setSelectedBook(book)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <BookActionModal
        visible={!!selectedBook}
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onShareStory={(book) => {
          setStoryBook(book);
          setIsStoryModalOpen(true);
        }}
        onRemove={async (id, deleteFile) => {
          await removeBook(id, deleteFile);
          setSelectedBook(null);
        }}
        onRename={async (id, newTitle) => {
          const success = await renameBook(id, newTitle);
          if (success) {
            setSelectedBook((prev) =>
              prev && prev.id === id ? { ...prev, title: newTitle } : null
            );
          }
          return success;
        }}
      />

      <ReadingStoryModal
        visible={isStoryModalOpen}
        initialBook={storyBook}
        initialQuote={storyQuote}
        onClose={() => {
          setIsStoryModalOpen(false);
          setStoryQuote(null);
        }}
      />

      <HighlightsNotebookModal
        visible={isNotebookOpen}
        onClose={() => setIsNotebookOpen(false)}
        onShareQuote={(book, quote) => {
          setStoryBook(book);
          setStoryQuote(quote);
          setIsStoryModalOpen(true);
        }}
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
    paddingTop: Spacing.xxs,
  },
  scrollContent: {
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl + 20,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSwapButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAddButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  searchBar: {
    marginBottom: Spacing.xxs,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: FontSize.sm,
  },
  emptyCard: {
    marginVertical: Spacing.md,
    padding: Spacing.none,
  },
  booksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
  guideSection: {
    marginTop: Spacing.md,
  },
  guideTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
    marginBottom: Spacing.sm,
  },
  formatGrid: {
    gap: Spacing.sm,
  },
  formatItem: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  formatBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
    marginBottom: 6,
  },
  formatBadgeText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  formatLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  formatDesc: {
    fontSize: FontSize.sm,
    marginTop: 2,
    lineHeight: 18,
  },
});
