import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';

export interface BookSearchMatch {
  pageNumber: number; // 1-based page or chapter number
  title: string;
  snippet: string;
}

interface ReaderSearchModalProps {
  visible: boolean;
  bookTitle: string;
  query: string;
  results: BookSearchMatch[];
  isSearching: boolean;
  hasSearched: boolean;
  onQueryChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onSelectMatch: (pageNumber: number) => void;
  onClose: () => void;
}

export const ReaderSearchModal: React.FC<ReaderSearchModalProps> = ({
  visible,
  bookTitle,
  query,
  results,
  isSearching,
  hasSearched,
  onQueryChange,
  onSubmitSearch,
  onSelectMatch,
  onClose,
}) => {
  const { theme } = useAppTheme();
  const [localHint, setLocalHint] = useState('');

  const handleRunSearch = () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLocalHint('Enter at least 2 characters to search.');
      return;
    }
    setLocalHint('');
    onSubmitSearch(trimmed);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.backdrop, { backgroundColor: theme.overlay.dark }]}
        edges={['top', 'bottom']}
      >
        <View style={[styles.sheet, { backgroundColor: theme.bg.background }]}>
          {/* Header */}
          <View style={[styles.headerRow, { borderColor: theme.bg.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
                Search Inside Book
              </Text>
              <Text style={[styles.headerSub, { color: theme.text.secondary }]} numberOfLines={1}>
                {bookTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
              hitSlop={8}
              accessibilityLabel="Close search"
            >
              <Ionicons name="close" size={20} color={theme.text.primary} />
            </Pressable>
          </View>

          {/* Search Bar */}
          <View style={styles.searchBarRow}>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: theme.bg.input,
                  borderColor: theme.bg.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={17} color={theme.text.tertiary} />
              <TextInput
                value={query}
                onChangeText={(txt) => {
                  setLocalHint('');
                  onQueryChange(txt);
                }}
                placeholder="Find a word, phrase, or name..."
                placeholderTextColor={theme.text.tertiary}
                returnKeyType="search"
                autoFocus
                onSubmitEditing={handleRunSearch}
                style={[styles.textInput, { color: theme.text.primary }]}
              />
              {query.length > 0 && (
                <Pressable onPress={() => onQueryChange('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={theme.text.secondary} />
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={handleRunSearch}
              disabled={isSearching}
              style={[styles.findBtn, { backgroundColor: theme.accent.primary }]}
            >
              <Text style={styles.findBtnText}>Find</Text>
            </Pressable>
          </View>

          {localHint ? (
            <Text style={[styles.hintText, { color: theme.status.warning }]}>{localHint}</Text>
          ) : null}

          {/* Results */}
          {isSearching ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.accent.primary} />
              <Text style={[styles.loadingLabel, { color: theme.text.secondary }]}>
                Scanning book pages offline...
              </Text>
            </View>
          ) : !hasSearched ? (
            <View style={styles.centerBox}>
              <Ionicons name="document-text-outline" size={38} color={theme.text.tertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                Instant Offline Search
              </Text>
              <Text style={[styles.emptySub, { color: theme.text.secondary }]}>
                Search any word or passage inside this book and jump directly to the matching page.
              </Text>
            </View>
          ) : results.length === 0 ? (
            <View style={styles.centerBox}>
              <Ionicons name="search-outline" size={36} color={theme.text.tertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                No Matches Found
              </Text>
              <Text style={[styles.emptySub, { color: theme.text.secondary }]}>
                No readable occurrences of &quot;{query.trim()}&quot; were found. (Scanned image-only PDFs without an embedded text layer cannot be keyword-searched.)
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              <Text style={[styles.resultCountText, { color: theme.accent.primary }]}>
                Found {results.length} matching {results.length === 1 ? 'section' : 'sections'}
              </Text>
              {results.map((item, idx) => (
                <Pressable
                  key={`${item.pageNumber}_${idx}`}
                  onPress={() => {
                    onSelectMatch(item.pageNumber);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.matchCard,
                    {
                      backgroundColor: theme.bg.surface,
                      borderColor: theme.bg.border,
                    },
                    pressed && styles.matchPressed,
                  ]}
                >
                  <View style={styles.matchHeader}>
                    <Text style={[styles.matchTitle, { color: theme.accent.primary }]}>
                      {item.title}
                    </Text>
                    <Ionicons name="arrow-forward" size={14} color={theme.accent.primary} />
                  </View>
                  <Text
                    style={[styles.matchSnippet, { color: theme.text.secondary }]}
                    numberOfLines={3}
                  >
                    {item.snippet}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    paddingTop: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  headerSub: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.xs,
  },
  textInput: {
    flex: 1,
    fontSize: FontSize.sm,
    paddingVertical: 0,
  },
  findBtn: {
    height: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findBtnText: {
    color: '#0B0E14',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  hintText: {
    fontSize: FontSize.xs,
    paddingHorizontal: Spacing.lg,
    marginTop: 6,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingLabel: {
    fontSize: FontSize.sm,
    marginTop: Spacing.xs,
  },
  emptyTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  emptySub: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  resultCountText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    marginBottom: 4,
  },
  matchCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 6,
  },
  matchPressed: {
    opacity: 0.75,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  matchSnippet: {
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
});

