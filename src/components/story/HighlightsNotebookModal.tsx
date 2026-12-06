import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import { Annotation, Book, HIGHLIGHT_COLORS } from '@/types';
import {
  getAllAnnotations,
  updateAnnotationNote,
  deleteAnnotation,
} from '@/services/libraryDatabaseService';
import { formatDate } from '@/utils/fileUtils';

interface HighlightsNotebookModalProps {
  visible: boolean;
  onClose: () => void;
  onShareQuote?: (book: Book | null, quoteText: string) => void;
}

export const HighlightsNotebookModal: React.FC<HighlightsNotebookModalProps> = ({
  visible,
  onClose,
  onShareQuote,
}) => {
  const router = useRouter();
  const { theme } = useAppTheme();
  const { books } = useLibrary();

  const [items, setItems] = useState<Annotation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [colorFilter, setColorFilter] = useState<string>('ALL');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const booksMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) {
      map.set(b.id, b);
    }
    return map;
  }, [books]);

  const loadAll = useCallback(async () => {
    try {
      setIsLoading(true);
      const all = await getAllAnnotations();
      setItems(all);
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, loadAll]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((ann) => {
      if (colorFilter !== 'ALL' && ann.color.toLowerCase() !== colorFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const bookTitle = booksMap.get(ann.bookId)?.title.toLowerCase() || '';
      const noteText = (ann.note || '').toLowerCase();
      return (
        ann.selectedText.toLowerCase().includes(q) ||
        noteText.includes(q) ||
        bookTitle.includes(q)
      );
    });
  }, [items, colorFilter, searchQuery, booksMap]);

  const handleStartEdit = (ann: Annotation) => {
    setEditingId(ann.id);
    setDraftNote(ann.note || '');
  };

  const handleSaveNote = async (annId: string) => {
    if (isSavingNote) return;
    try {
      setIsSavingNote(true);
      const trimmed = draftNote.trim();
      await updateAnnotationNote(annId, trimmed);
      setItems((prev) =>
        prev.map((a) => (a.id === annId ? { ...a, note: trimmed || undefined } : a))
      );
      setEditingId(null);
      setDraftNote('');
    } catch {
      Alert.alert('Save Error', 'Could not save your note. Please try again.');
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDelete = (annId: string) => {
    Alert.alert('Remove Highlight', 'Delete this highlight and its note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteAnnotation(annId);
          setItems((prev) => prev.filter((a) => a.id !== annId));
        },
      },
    ]);
  };

  const handleJumpToBook = (ann: Annotation) => {
    const targetPage =
      typeof ann.pageNumber === 'number'
        ? ann.pageNumber
        : typeof ann.chapterIndex === 'number'
        ? ann.chapterIndex + 1
        : 1;
    onClose();
    router.push({
      pathname: '/reader/[id]',
      params: { id: ann.bookId, page: String(targetPage) },
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.backdrop, { backgroundColor: theme.overlay.dark }]}
        edges={['top', 'bottom']}
      >
        <View style={[styles.sheet, { backgroundColor: theme.bg.background }]}>
          {/* Header */}
          <View style={[styles.headerRow, { borderColor: theme.bg.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.text.primary }]}>
                Highlights & Notes
              </Text>
              <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
                {items.length} saved {items.length === 1 ? 'quote' : 'quotes'} across your library
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
              hitSlop={8}
              accessibilityLabel="Close highlights notebook"
            >
              <Ionicons name="close" size={20} color={theme.text.primary} />
            </Pressable>
          </View>

          {/* Search Input */}
          <View style={styles.controlsSection}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: theme.bg.input,
                  borderColor: theme.bg.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={17} color={theme.text.tertiary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search quotes, notes, or book title..."
                placeholderTextColor={theme.text.tertiary}
                style={[styles.searchInput, { color: theme.text.primary }]}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={theme.text.secondary} />
                </Pressable>
              )}
            </View>

            {/* Color Filter Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.colorFilterRow}
            >
              <Pressable
                onPress={() => setColorFilter('ALL')}
                style={[
                  styles.allFilterChip,
                  {
                    backgroundColor:
                      colorFilter === 'ALL' ? theme.accent.glow : theme.bg.surfaceElevated,
                    borderColor: colorFilter === 'ALL' ? theme.accent.primary : theme.bg.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.allFilterText,
                    {
                      color:
                        colorFilter === 'ALL' ? theme.accent.primary : theme.text.secondary,
                    },
                  ]}
                >
                  All ({items.length})
                </Text>
              </Pressable>

              {HIGHLIGHT_COLORS.map((c) => {
                const active = colorFilter.toLowerCase() === c.hex.toLowerCase();
                return (
                  <Pressable
                    key={c.name}
                    onPress={() => setColorFilter(active ? 'ALL' : c.hex)}
                    style={[
                      styles.colorChip,
                      {
                        backgroundColor: active
                          ? theme.bg.surfaceHighlight
                          : theme.bg.surfaceElevated,
                        borderColor: active ? theme.accent.primary : theme.bg.border,
                      },
                    ]}
                    accessibilityLabel={`Filter by ${c.name}`}
                  >
                    <View style={[styles.colorSwatchDot, { backgroundColor: c.hex }]} />
                    <Text
                      style={[
                        styles.colorChipLabel,
                        { color: active ? theme.text.primary : theme.text.secondary },
                      ]}
                    >
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Quotes List */}
          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={theme.accent.primary} />
            </View>
          ) : filteredItems.length === 0 ? (
            <View style={styles.centerState}>
              <Ionicons name="journal-outline" size={38} color={theme.text.tertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                {items.length === 0 ? 'No Highlights Yet' : 'No Matching Quotes'}
              </Text>
              <Text style={[styles.emptySub, { color: theme.text.secondary }]}>
                {items.length === 0
                  ? 'Select text or use the Highlighter pen inside any book to save quotes and personal notes.'
                  : 'Try another search keyword or highlight color filter.'}
              </Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {filteredItems.map((ann) => {
                const book = booksMap.get(ann.bookId) ?? null;
                const targetPage =
                  typeof ann.pageNumber === 'number'
                    ? ann.pageNumber
                    : typeof ann.chapterIndex === 'number'
                    ? ann.chapterIndex + 1
                    : 1;
                const locLabel =
                  typeof ann.chapterIndex === 'number'
                    ? `Chapter ${ann.chapterIndex + 1}`
                    : `Page ${targetPage}`;
                const isEditing = editingId === ann.id;

                return (
                  <View
                    key={ann.id}
                    style={[
                      styles.quoteCard,
                      {
                        backgroundColor: theme.bg.surface,
                        borderColor: theme.bg.border,
                      },
                    ]}
                  >
                    {/* Card Header: Book + Location */}
                    <View style={styles.cardHeaderRow}>
                      <View
                        style={[
                          styles.quoteColorBar,
                          { backgroundColor: ann.color || theme.accent.primary },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.cardBookTitle, { color: theme.text.primary }]}
                          numberOfLines={1}
                        >
                          {book?.title || 'Saved Book'}
                        </Text>
                        <Text style={[styles.cardMeta, { color: theme.text.tertiary }]}>
                          {ann.type.toUpperCase()} • {locLabel} • {formatDate(ann.createdAt)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleJumpToBook(ann)}
                        style={[
                          styles.openPageBtn,
                          {
                            backgroundColor: theme.accent.glow,
                            borderColor: theme.accent.border,
                          },
                        ]}
                      >
                        <Text style={[styles.openPageBtnText, { color: theme.accent.primary }]}>
                          Open
                        </Text>
                        <Ionicons name="arrow-forward" size={12} color={theme.accent.primary} />
                      </Pressable>
                    </View>

                    {/* Highlighted Text */}
                    <Text style={[styles.quoteBody, { color: theme.text.primary }]}>
                      {`"${ann.selectedText}"`}
                    </Text>

                    {/* Saved Note or Inline Editor */}
                    {isEditing ? (
                      <View
                        style={[
                          styles.noteEditorBox,
                          {
                            backgroundColor: theme.bg.input,
                            borderColor: theme.accent.border,
                          },
                        ]}
                      >
                        <TextInput
                          value={draftNote}
                          onChangeText={setDraftNote}
                          placeholder="Write your thought or study note..."
                          placeholderTextColor={theme.text.tertiary}
                          multiline
                          maxLength={400}
                          style={[styles.noteInput, { color: theme.text.primary }]}
                        />
                        <View style={styles.noteEditorActions}>
                          <Pressable
                            onPress={() => {
                              setEditingId(null);
                              setDraftNote('');
                            }}
                            style={styles.noteCancelBtn}
                          >
                            <Text style={[styles.noteCancelText, { color: theme.text.secondary }]}>
                              Cancel
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleSaveNote(ann.id)}
                            disabled={isSavingNote}
                            style={[
                              styles.noteSaveBtn,
                              { backgroundColor: theme.accent.primary },
                            ]}
                          >
                            <Text style={styles.noteSaveText}>
                              {isSavingNote ? 'Saving...' : 'Save Note'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : ann.note ? (
                      <View
                        style={[
                          styles.savedNoteBox,
                          {
                            backgroundColor: theme.bg.surfaceElevated,
                            borderLeftColor: ann.color || theme.accent.primary,
                          },
                        ]}
                      >
                        <Ionicons name="create-outline" size={13} color={theme.accent.primary} />
                        <Text style={[styles.savedNoteText, { color: theme.text.secondary }]}>
                          {ann.note}
                        </Text>
                      </View>
                    ) : null}

                    {/* Card Footer Actions */}
                    <View style={[styles.cardActionsRow, { borderTopColor: theme.bg.borderSubtle }]}>
                      <Pressable
                        onPress={() => handleStartEdit(ann)}
                        style={styles.cardActionBtn}
                      >
                        <Ionicons name="create-outline" size={14} color={theme.accent.primary} />
                        <Text style={[styles.cardActionText, { color: theme.accent.primary }]}>
                          {ann.note ? 'Edit Note' : 'Add Note'}
                        </Text>
                      </Pressable>

                      {onShareQuote ? (
                        <Pressable
                          onPress={() => {
                            onClose();
                            onShareQuote(book, ann.selectedText);
                          }}
                          style={styles.cardActionBtn}
                        >
                          <Ionicons
                            name="share-social-outline"
                            size={14}
                            color={theme.text.secondary}
                          />
                          <Text style={[styles.cardActionText, { color: theme.text.secondary }]}>
                            Share Story
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => handleDelete(ann.id)}
                        style={styles.cardActionBtn}
                      >
                        <Ionicons name="trash-outline" size={14} color={theme.status.error} />
                        <Text style={[styles.cardActionText, { color: theme.status.error }]}>
                          Delete
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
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
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  subtitle: {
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
  controlsSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    height: 42,
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.sm,
    paddingVertical: 0,
  },
  colorFilterRow: {
    gap: 8,
    paddingBottom: Spacing.xs,
  },
  allFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  allFilterText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  colorSwatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colorChipLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.sm,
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
    gap: Spacing.md,
  },
  quoteCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  quoteColorBar: {
    width: 5,
    height: 32,
    borderRadius: 3,
  },
  cardBookTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  cardMeta: {
    fontSize: FontSize.xxs,
    marginTop: 1,
  },
  openPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  openPageBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  quoteBody: {
    fontSize: FontSize.sm,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  savedNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 3,
  },
  savedNoteText: {
    flex: 1,
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
  noteEditorBox: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  noteInput: {
    fontSize: FontSize.xs,
    minHeight: 54,
    textAlignVertical: 'top',
  },
  noteEditorActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  noteCancelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  noteCancelText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  noteSaveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
  },
  noteSaveText: {
    color: '#0B0E14',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  cardActionText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
});

