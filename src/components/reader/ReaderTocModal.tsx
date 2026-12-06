import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { Bookmark, Annotation } from '@/types';
import { formatDate } from '@/utils/fileUtils';
import { useAppTheme } from '@/context/ThemeContext';

export interface TocItem {
  title: string;
  pageIndex: number; // 0-based
  isFrontMatter?: boolean;
}

interface ReaderTocModalProps {
  visible: boolean;
  bookTitle: string;
  tocItems: TocItem[];
  currentPage: number; // 1-based
  bookmarks: Bookmark[];
  annotations?: Annotation[];
  onClose: () => void;
  onSelectPage: (page: number) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onDeleteAnnotation?: (annotationId: string) => void;
  onUpdateAnnotationNote?: (annotationId: string, note: string) => Promise<void> | void;
  onShareQuote?: (annotation: Annotation) => void;
}

export const ReaderTocModal: React.FC<ReaderTocModalProps> = ({
  visible,
  bookTitle,
  tocItems,
  currentPage,
  bookmarks,
  annotations = [],
  onClose,
  onSelectPage,
  onDeleteBookmark,
  onDeleteAnnotation,
  onUpdateAnnotationNote,
  onShareQuote,
}) => {
  const { theme } = useAppTheme();
  const [activeTab, setActiveTab] = useState<'toc' | 'bookmarks' | 'annotations'>('toc');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string>('');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: theme.overlay.dark }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: theme.bg.surface,
              borderColor: theme.bg.border,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <Text style={[styles.bookTitle, { color: theme.text.primary }]} numberOfLines={1}>
                {bookTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
            >
              <Ionicons name="close" size={20} color={theme.text.secondary} />
            </Pressable>
          </View>

          {/* Tab Selector */}
          <View style={[styles.tabBar, { backgroundColor: theme.bg.surfaceElevated }]}>
            <Pressable
              onPress={() => setActiveTab('toc')}
              style={[
                styles.tabButton,
                activeTab === 'toc' && {
                  backgroundColor: theme.accent.glow,
                  borderWidth: 1,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons
                name="list"
                size={15}
                color={activeTab === 'toc' ? theme.accent.primary : theme.text.secondary}
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color: activeTab === 'toc' ? theme.accent.primary : theme.text.secondary,
                    fontWeight: activeTab === 'toc' ? FontWeight.bold : FontWeight.medium,
                  },
                ]}
              >
                Chapters ({tocItems.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('bookmarks')}
              style={[
                styles.tabButton,
                activeTab === 'bookmarks' && {
                  backgroundColor: theme.accent.glow,
                  borderWidth: 1,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons
                name="bookmark"
                size={15}
                color={
                  activeTab === 'bookmarks' ? theme.accent.primary : theme.text.secondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'bookmarks' ? theme.accent.primary : theme.text.secondary,
                    fontWeight:
                      activeTab === 'bookmarks' ? FontWeight.bold : FontWeight.medium,
                  },
                ]}
              >
                Bookmarks ({bookmarks.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('annotations')}
              style={[
                styles.tabButton,
                activeTab === 'annotations' && {
                  backgroundColor: theme.accent.glow,
                  borderWidth: 1,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons
                name="color-palette-outline"
                size={15}
                color={
                  activeTab === 'annotations' ? theme.accent.primary : theme.text.secondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'annotations' ? theme.accent.primary : theme.text.secondary,
                    fontWeight:
                      activeTab === 'annotations' ? FontWeight.bold : FontWeight.medium,
                  },
                ]}
              >
                Highlights ({annotations.length})
              </Text>
            </Pressable>
          </View>

          {/* Content Area */}
          <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
            {activeTab === 'toc' ? (
              tocItems.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="book-outline" size={32} color={theme.text.tertiary} />
                  <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                    No Chapters Detected
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: theme.text.secondary }]}>
                    Use the bottom page controls to navigate through the book.
                  </Text>
                </View>
              ) : (
                <>
                  <View
                    style={[
                      styles.tocSummaryBar,
                      {
                        backgroundColor: theme.accent.glow,
                        borderColor: theme.accent.border,
                      },
                    ]}
                  >
                    <Ionicons name="shield-checkmark" size={13} color={theme.accent.primary} />
                    <Text style={[styles.tocSummaryText, { color: theme.accent.primary }]}>
                      Unabridged Edition •{' '}
                      {tocItems.filter((t) => !t.isFrontMatter).length || tocItems.length} Story Chapters ({tocItems.length} Sections)
                    </Text>
                  </View>

                  {tocItems.map((item, idx) => {
                    const targetPage = item.pageIndex + 1;
                    const isCurrent = currentPage === targetPage;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => {
                          onSelectPage(targetPage);
                          onClose();
                        }}
                        style={({ pressed }) => [
                          styles.tocRow,
                          { borderColor: theme.bg.borderSubtle },
                          isCurrent && { backgroundColor: theme.bg.surfaceElevated },
                          pressed && styles.rowPressed,
                        ]}
                      >
                        <View style={styles.tocLeft}>
                          <Ionicons
                            name={
                              item.isFrontMatter
                                ? 'document-text-outline'
                                : isCurrent
                                ? 'bookmark'
                                : 'book-outline'
                            }
                            size={14}
                            color={
                              isCurrent
                                ? theme.accent.primary
                                : item.isFrontMatter
                                ? theme.text.tertiary
                                : theme.text.secondary
                            }
                          />
                          <Text
                            style={[
                              styles.tocTitle,
                              {
                                color: isCurrent
                                  ? theme.accent.primary
                                  : item.isFrontMatter
                                  ? theme.text.tertiary
                                  : theme.text.secondary,
                              },
                              isCurrent && { fontWeight: FontWeight.semiBold },
                              item.isFrontMatter && { fontStyle: 'italic' },
                            ]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>
                          {item.isFrontMatter && (
                            <View
                              style={[
                                styles.frontMatterBadge,
                                { backgroundColor: theme.bg.surfaceElevated },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.frontMatterBadgeText,
                                  { color: theme.text.tertiary },
                                ]}
                              >
                                Front Matter
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text
                          style={[
                            styles.tocPageNum,
                            { color: isCurrent ? theme.accent.primary : theme.text.tertiary },
                            isCurrent && { fontWeight: FontWeight.bold },
                          ]}
                        >
                          p. {targetPage}
                        </Text>
                      </Pressable>
                    );
                  })}
                </>
              )
            ) : activeTab === 'bookmarks' ? (
              bookmarks.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="bookmark-outline" size={32} color={theme.accent.primary} />
                  <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                    No Bookmarks Saved
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: theme.text.secondary }]}>
                    Tap the bookmark icon in the top header while reading to save your favorite passages.
                  </Text>
                </View>
              ) : (
                bookmarks.map((bm) => (
                  <View
                    key={bm.id}
                    style={[styles.bookmarkRow, { borderColor: theme.bg.borderSubtle }]}
                  >
                    <Pressable
                      onPress={() => {
                        onSelectPage(bm.page);
                        onClose();
                      }}
                      style={styles.bookmarkContent}
                    >
                      <Ionicons name="bookmark" size={18} color={theme.accent.primary} />
                      <View style={styles.bookmarkTextColumn}>
                        <Text style={[styles.bookmarkPageTitle, { color: theme.text.primary }]}>
                          Page {bm.page}
                        </Text>
                        {bm.title && (
                          <Text
                            style={[styles.bookmarkSnippet, { color: theme.text.secondary }]}
                            numberOfLines={1}
                          >
                            {bm.title}
                          </Text>
                        )}
                        <Text style={[styles.bookmarkDate, { color: theme.text.tertiary }]}>
                          Saved {formatDate(bm.createdAt)}
                        </Text>
                      </View>
                    </Pressable>

                    <Pressable
                      onPress={() => onDeleteBookmark(bm.id)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      style={styles.deleteBookmarkBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={theme.status.error} />
                    </Pressable>
                  </View>
                ))
              )
            ) : annotations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="color-palette-outline" size={32} color={theme.accent.primary} />
                <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                  No Highlights or Underlines
                </Text>
                <Text style={[styles.emptySubtitle, { color: theme.text.secondary }]}>
                  Select text anywhere in the book to apply highlights and underlines.
                </Text>
              </View>
            ) : (
              annotations.map((ann) => {
                const targetPage =
                  typeof ann.pageNumber === 'number'
                    ? ann.pageNumber
                    : typeof ann.chapterIndex === 'number'
                    ? ann.chapterIndex + 1
                    : 1;

                const locationLabel =
                  typeof ann.chapterIndex === 'number'
                    ? `Chapter ${ann.chapterIndex + 1}`
                    : `Page ${targetPage}`;

                return (
                  <View
                    key={ann.id}
                    style={[styles.annotationRow, { borderColor: theme.bg.borderSubtle }]}
                  >
                    <Pressable
                      onPress={() => {
                        onSelectPage(targetPage);
                        onClose();
                      }}
                      style={styles.annotationContent}
                    >
                      <View style={styles.annotationHeaderRow}>
                        <View
                          style={[
                            styles.annDot,
                            { backgroundColor: ann.color || theme.accent.primary },
                          ]}
                        />
                        <Text style={[styles.annBadgeText, { color: theme.accent.primary }]}>
                          {ann.type.toUpperCase()}
                        </Text>
                        <Text style={[styles.annLocationText, { color: theme.text.tertiary }]}>
                          {locationLabel}
                        </Text>
                      </View>
                      <Text
                        style={[styles.annQuoteText, { color: theme.text.secondary }]}
                        numberOfLines={3}
                      >
                        {`"${ann.selectedText}"`}
                      </Text>

                      {editingNoteId === ann.id ? (
                        <View
                          style={[
                            styles.noteInputWrap,
                            {
                              backgroundColor: theme.bg.input,
                              borderColor: theme.accent.border,
                            },
                          ]}
                        >
                          <TextInput
                            value={draftNote}
                            onChangeText={setDraftNote}
                            placeholder="Write your thought or note..."
                            placeholderTextColor={theme.text.tertiary}
                            multiline
                            maxLength={400}
                            style={[styles.noteTextInput, { color: theme.text.primary }]}
                          />
                          <View style={styles.noteBtnRow}>
                            <Pressable
                              onPress={() => {
                                setEditingNoteId(null);
                                setDraftNote('');
                              }}
                              style={styles.noteActionLink}
                            >
                              <Text style={[styles.noteActionCancel, { color: theme.text.secondary }]}>
                                Cancel
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={async () => {
                                await onUpdateAnnotationNote?.(ann.id, draftNote.trim());
                                setEditingNoteId(null);
                                setDraftNote('');
                              }}
                              style={[styles.noteSavePill, { backgroundColor: theme.accent.primary }]}
                            >
                              <Text style={styles.noteSavePillText}>Save</Text>
                            </Pressable>
                          </View>
                        </View>
                      ) : ann.note ? (
                        <View
                          style={[
                            styles.annSavedNoteBox,
                            {
                              backgroundColor: theme.bg.surfaceElevated,
                              borderLeftColor: ann.color || theme.accent.primary,
                            },
                          ]}
                        >
                          <Text style={[styles.annSavedNoteText, { color: theme.text.primary }]}>
                            {ann.note}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.annFooterMetaRow}>
                        <Text style={[styles.annDateText, { color: theme.text.tertiary }]}>
                          Saved {formatDate(ann.createdAt)}
                        </Text>
                        {onUpdateAnnotationNote ? (
                          <Pressable
                            onPress={() => {
                              setEditingNoteId(ann.id);
                              setDraftNote(ann.note || '');
                            }}
                            hitSlop={6}
                            style={styles.annInlineAction}
                          >
                            <Ionicons name="create-outline" size={13} color={theme.accent.primary} />
                            <Text style={[styles.annInlineActionText, { color: theme.accent.primary }]}>
                              {ann.note ? 'Edit Note' : 'Add Note'}
                            </Text>
                          </Pressable>
                        ) : null}
                        {onShareQuote ? (
                          <Pressable
                            onPress={() => {
                              onClose();
                              onShareQuote(ann);
                            }}
                            hitSlop={6}
                            style={styles.annInlineAction}
                          >
                            <Ionicons name="share-social-outline" size={13} color={theme.text.secondary} />
                            <Text style={[styles.annInlineActionText, { color: theme.text.secondary }]}>
                              Story
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </Pressable>

                    {onDeleteAnnotation && (
                      <Pressable
                        onPress={() => onDeleteAnnotation(ann.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={styles.deleteBookmarkBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color={theme.status.error} />
                      </Pressable>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    borderWidth: 1,
    padding: Spacing.lg,
    maxHeight: '75%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  headerTitleWrap: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  bookTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: BorderRadius.md,
    padding: 3,
    marginBottom: Spacing.md,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
  },
  tabText: {
    fontSize: FontSize.xs,
  },
  scrollList: {
    marginTop: Spacing.xs,
  },
  tocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRadius: BorderRadius.sm,
  },
  rowPressed: {
    opacity: 0.7,
  },
  tocLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  tocTitle: {
    fontSize: FontSize.sm,
    flex: 1,
  },
  tocPageNum: {
    fontSize: FontSize.xs,
    marginLeft: 8,
  },
  tocSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  tocSummaryText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  frontMatterBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    marginLeft: 6,
  },
  frontMatterBadgeText: {
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bookmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  bookmarkContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  bookmarkTextColumn: {
    flex: 1,
  },
  bookmarkPageTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  bookmarkSnippet: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  bookmarkDate: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
  deleteBookmarkBtn: {
    padding: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  emptyTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    marginTop: Spacing.xs,
  },
  emptySubtitle: {
    fontSize: FontSize.xs,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  annotationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  annotationContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  annotationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  annDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  annBadgeText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  annLocationText: {
    fontSize: FontSize.xxs,
    marginLeft: 4,
  },
  annQuoteText: {
    fontSize: FontSize.xs,
    fontStyle: 'italic',
    lineHeight: 18,
    marginVertical: 2,
  },
  annDateText: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
  annFooterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  annInlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  annInlineActionText: {
    fontSize: 11,
    fontWeight: FontWeight.semiBold,
  },
  annSavedNoteBox: {
    borderLeftWidth: 2.5,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 4,
  },
  annSavedNoteText: {
    fontSize: FontSize.xs,
    lineHeight: 16,
  },
  noteInputWrap: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: 8,
    marginTop: 6,
    gap: 6,
  },
  noteTextInput: {
    fontSize: FontSize.xs,
    minHeight: 42,
    textAlignVertical: 'top',
  },
  noteBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  noteActionLink: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  noteActionCancel: {
    fontSize: FontSize.xs,
  },
  noteSavePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  noteSavePillText: {
    color: '#0B0E14',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});
