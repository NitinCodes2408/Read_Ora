import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Book } from '@/types';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { formatFileSize, formatDate } from '@/utils/fileUtils';
import { useAppTheme } from '@/context/ThemeContext';
import { Button } from '../common/Button';

interface BookActionModalProps {
  visible: boolean;
  book: Book | null;
  onClose: () => void;
  onRemove: (bookId: string, deleteFile: boolean) => void;
  onRename?: (bookId: string, newTitle: string) => Promise<boolean> | void;
  onShareStory?: (book: Book) => void;
}

export const BookActionModal: React.FC<BookActionModalProps> = ({
  visible,
  book,
  onClose,
  onRemove,
  onRename,
  onShareStory,
}) => {
  const router = useRouter();
  const { theme } = useAppTheme();
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedTitle, setEditedTitle] = useState(book?.title || '');
  const [isSavingRename, setIsSavingRename] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [lastBookId, setLastBookId] = useState<string | undefined>(book?.id);

  if (book && book.id !== lastBookId) {
    setLastBookId(book.id);
    setEditedTitle(book.title);
    setIsEditingName(false);
    setIsConfirmingRemove(false);
    setRenameError(null);
  }

  if (!book) return null;

  const handleReadPress = () => {
    onClose();
    router.push({
      pathname: '/reader/[id]',
      params: { id: book.id },
    });
  };

  const handleClose = () => {
    setIsConfirmingRemove(false);
    setIsEditingName(false);
    setRenameError(null);
    onClose();
  };

  const handleStartRename = () => {
    setEditedTitle(book.title);
    setRenameError(null);
    setIsConfirmingRemove(false);
    setIsEditingName(true);
  };

  const handleCancelRename = () => {
    setEditedTitle(book.title);
    setRenameError(null);
    setIsEditingName(false);
  };

  const handleSaveRename = async () => {
    const cleanTitle = editedTitle.trim();
    if (!cleanTitle) {
      setRenameError('Book title cannot be empty.');
      return;
    }

    if (cleanTitle === book.title) {
      setIsEditingName(false);
      return;
    }

    try {
      setIsSavingRename(true);
      setRenameError(null);
      if (onRename) {
        await onRename(book.id, cleanTitle);
      }
      setIsEditingName(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update book title';
      setRenameError(msg);
    } finally {
      setIsSavingRename(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoid}
      >
        <View style={[styles.backdropContainer, { backgroundColor: theme.overlay.dark }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} accessibilityLabel="Dismiss modal" />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.bg.surface,
                borderColor: theme.bg.border,
              },
            ]}
          >
            {/* Case 1: Editing Book Name */}
            {isEditingName ? (
              <View style={styles.editSection}>
                <View style={styles.headerRow}>
                  <Pressable
                    onPress={handleCancelRename}
                    accessibilityRole="button"
                    accessibilityLabel="Back to book options"
                    style={[styles.backButton, { backgroundColor: theme.bg.surfaceElevated }]}
                  >
                    <Ionicons name="arrow-back" size={18} color={theme.text.primary} />
                    <Text style={[styles.backButtonText, { color: theme.text.primary }]}>Back</Text>
                  </Pressable>

                  <Text style={[styles.modalHeadingText, { color: theme.text.primary }]}>
                    Edit Book Name
                  </Text>

                  <Pressable
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    style={[styles.closeButton, { backgroundColor: theme.bg.surfaceElevated }]}
                  >
                    <Ionicons name="close" size={20} color={theme.text.secondary} />
                  </Pressable>
                </View>

                <View style={styles.editFormBox}>
                  <Text style={[styles.inputLabel, { color: theme.accent.primary }]}>
                    BOOK TITLE
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: theme.bg.input,
                        borderColor: renameError ? theme.status.error : theme.accent.primary,
                      },
                    ]}
                  >
                    <TextInput
                      style={[styles.textInput, { color: theme.text.primary }]}
                      value={editedTitle}
                      onChangeText={(t) => {
                        setEditedTitle(t);
                        if (renameError) setRenameError(null);
                      }}
                      placeholder="Enter book title"
                      placeholderTextColor={theme.text.tertiary}
                      autoFocus
                      selectTextOnFocus
                      returnKeyType="done"
                      onSubmitEditing={handleSaveRename}
                      editable={!isSavingRename}
                    />
                    {editedTitle.length > 0 && (
                      <Pressable
                        onPress={() => setEditedTitle('')}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Clear text"
                        style={styles.clearInputBtn}
                      >
                        <Ionicons name="close-circle" size={18} color={theme.text.tertiary} />
                      </Pressable>
                    )}
                  </View>

                  {renameError ? (
                    <Text style={[styles.errorText, { color: theme.status.error }]}>
                      {renameError}
                    </Text>
                  ) : (
                    <Text style={[styles.helpText, { color: theme.text.tertiary }]}>
                      This title will be displayed in your library, bookshelves, and reading views.
                    </Text>
                  )}
                </View>

                <View style={styles.editActionsRow}>
                  <Button
                    title={isSavingRename ? 'Saving...' : 'Save Title'}
                    onPress={handleSaveRename}
                    variant="primary"
                    size="md"
                    disabled={isSavingRename}
                    icon={
                      isSavingRename ? (
                        <ActivityIndicator size="small" color={theme.text.inverse} />
                      ) : (
                        <Ionicons name="checkmark" size={18} color={theme.text.inverse} />
                      )
                    }
                    style={styles.saveBtn}
                  />

                  <Button
                    title="Cancel"
                    onPress={handleCancelRename}
                    variant="secondary"
                    size="md"
                    disabled={isSavingRename}
                    style={styles.cancelBtn}
                  />
                </View>
              </View>
            ) : isConfirmingRemove ? (
              /* Case 2: Confirming Delete / Removal */
              <View style={styles.confirmBox}>
                <View style={styles.headerRow}>
                  <View
                    style={[
                      styles.formatTag,
                      {
                        backgroundColor: theme.accent.glow,
                        borderColor: theme.accent.border,
                      },
                    ]}
                  >
                    <Text style={[styles.formatTagText, { color: theme.accent.primary }]}>
                      {book.format}
                    </Text>
                  </View>
                  <Pressable
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    style={[styles.closeButton, { backgroundColor: theme.bg.surfaceElevated }]}
                  >
                    <Ionicons name="close" size={20} color={theme.text.secondary} />
                  </Pressable>
                </View>

                <View style={styles.deleteHeaderRow}>
                  <View
                    style={[
                      styles.deleteIconBadge,
                      {
                        backgroundColor: theme.status.errorBg,
                        borderColor: theme.status.error,
                      },
                    ]}
                  >
                    <Ionicons name="trash-outline" size={22} color={theme.status.error} />
                  </View>
                  <View style={styles.deleteTitleBox}>
                    <Text style={[styles.confirmTitle, { color: theme.status.error }]}>
                      Delete Book from eReader?
                    </Text>
                    <Text style={[styles.confirmTargetTitle, { color: theme.text.secondary }]} numberOfLines={1}>
                      {`"${book.title}"`}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.confirmSub, { color: theme.text.secondary }]}>
                  Choose whether to permanently delete the stored file from your device, or remove the book record from your library only.
                </Text>

                <View style={styles.confirmActions}>
                  <Button
                    title="Delete File & Remove"
                    onPress={() => {
                      onRemove(book.id, true);
                      handleClose();
                    }}
                    variant="primary"
                    size="md"
                    icon={<Ionicons name="trash" size={17} color="#FFFFFF" />}
                    style={styles.confirmDeleteButton}
                    textStyle={{ color: '#FFFFFF', fontWeight: FontWeight.bold }}
                  />

                  <Button
                    title="Remove from Library Only"
                    onPress={() => {
                      onRemove(book.id, false);
                      handleClose();
                    }}
                    variant="secondary"
                    size="md"
                    icon={<Ionicons name="close-circle-outline" size={17} color={theme.text.secondary} />}
                    style={styles.confirmSoftButton}
                  />

                  <Button
                    title="Cancel"
                    onPress={() => setIsConfirmingRemove(false)}
                    variant="secondary"
                    size="sm"
                    style={styles.confirmCancelButton}
                  />
                </View>
              </View>
            ) : (
              /* Case 3: Main Book Options Overview */
              <>
                <View style={styles.headerRow}>
                  <View
                    style={[
                      styles.formatTag,
                      {
                        backgroundColor: theme.accent.glow,
                        borderColor: theme.accent.border,
                      },
                    ]}
                  >
                    <Text style={[styles.formatTagText, { color: theme.accent.primary }]}>
                      {book.format}
                    </Text>
                  </View>
                  <Pressable
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close options"
                    style={[styles.closeButton, { backgroundColor: theme.bg.surfaceElevated }]}
                  >
                    <Ionicons name="close" size={20} color={theme.text.secondary} />
                  </Pressable>
                </View>

                <View style={styles.modalHeroRow}>
                  {book.coverUri ? (
                    <View
                      style={[
                        styles.modalCoverBox,
                        {
                          backgroundColor: theme.bg.surfaceElevated,
                          borderColor: theme.bg.border,
                        },
                      ]}
                    >
                      <Image
                        source={{ uri: book.coverUri }}
                        style={styles.modalCoverImage}
                        resizeMode="cover"
                      />
                    </View>
                  ) : null}
                  <View style={styles.modalTitleBox}>
                    <View style={styles.titleWithEditRow}>
                      <Text style={[styles.title, { color: theme.text.primary }]} numberOfLines={2}>
                        {book.title}
                      </Text>
                      <Pressable
                        onPress={handleStartRename}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Edit book name"
                        style={[
                          styles.quickEditBtn,
                          {
                            backgroundColor: theme.accent.glow,
                            borderColor: theme.accent.border,
                          },
                        ]}
                      >
                        <Ionicons name="pencil" size={14} color={theme.accent.primary} />
                      </Pressable>
                    </View>
                    <Text style={[styles.author, { color: theme.accent.primary }]} numberOfLines={1}>
                      {book.author}
                    </Text>
                    <Text style={[styles.filename, { color: theme.text.tertiary }]} numberOfLines={1}>
                      {book.originalFilename}
                    </Text>
                  </View>
                </View>

                {/* Info Grid */}
                <View style={[styles.infoGrid, { backgroundColor: theme.bg.surfaceElevated }]}>
                  <View style={styles.infoBox}>
                    <Text style={[styles.infoLabel, { color: theme.text.tertiary }]}>File Size</Text>
                    <Text style={[styles.infoValue, { color: theme.text.primary }]}>
                      {formatFileSize(book.fileSizeBytes)}
                    </Text>
                  </View>

                  <View style={styles.infoBox}>
                    <Text style={[styles.infoLabel, { color: theme.text.tertiary }]}>Imported</Text>
                    <Text style={[styles.infoValue, { color: theme.text.primary }]}>
                      {formatDate(book.addedAt)}
                    </Text>
                  </View>

                  <View style={styles.infoBox}>
                    <Text style={[styles.infoLabel, { color: theme.text.tertiary }]}>Storage</Text>
                    <Text style={[styles.infoValue, { color: theme.status.success }]}>
                      Offline Ready
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsContainer}>
                  <Button
                    title="Open Book"
                    onPress={handleReadPress}
                    variant="primary"
                    size="lg"
                    icon={<Ionicons name="book-outline" size={18} color={theme.text.inverse} />}
                    style={styles.readButton}
                  />

                  {onShareStory ? (
                    <Button
                      title="Upload Reading Status Story"
                      onPress={() => {
                        const target = book;
                        handleClose();
                        onShareStory(target);
                      }}
                      variant="outline"
                      size="md"
                      icon={<Ionicons name="sparkles-outline" size={17} color={theme.accent.primary} />}
                      style={styles.readButton}
                    />
                  ) : null}

                  <Button
                    title="Edit Book Name"
                    onPress={handleStartRename}
                    variant="secondary"
                    size="md"
                    icon={<Ionicons name="create-outline" size={17} color={theme.accent.primary} />}
                    style={styles.editButton}
                  />

                  <Button
                    title="Delete Book"
                    onPress={() => setIsConfirmingRemove(true)}
                    variant="secondary"
                    size="md"
                    icon={<Ionicons name="trash-outline" size={17} color={theme.status.error} />}
                    textStyle={{ color: theme.status.error }}
                    style={[
                      styles.removeButton,
                      {
                        backgroundColor: theme.status.errorBg,
                        borderColor: theme.status.error,
                      },
                    ]}
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  backdropContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    borderWidth: 1,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalHeadingText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.sm,
  },
  backButtonText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  formatTag: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  formatTagText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalCoverBox: {
    width: 60,
    height: 84,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    marginRight: Spacing.md,
    overflow: 'hidden',
  },
  modalCoverImage: {
    width: '100%',
    height: '100%',
  },
  modalTitleBox: {
    flex: 1,
    justifyContent: 'center',
  },
  titleWithEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 2,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semiBold,
    lineHeight: 26,
    flex: 1,
  },
  quickEditBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  author: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    marginBottom: 4,
  },
  filename: {
    fontSize: FontSize.xs,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  infoBox: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSize.xxs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  actionsContainer: {
    gap: Spacing.sm,
  },
  readButton: {
    width: '100%',
  },
  editButton: {
    width: '100%',
  },
  removeButton: {
    width: '100%',
  },
  editSection: {
    paddingTop: Spacing.xs,
  },
  editFormBox: {
    marginVertical: Spacing.md,
  },
  inputLabel: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
  },
  textInput: {
    flex: 1,
    fontSize: FontSize.md,
    paddingVertical: 0,
  },
  clearInputBtn: {
    padding: 4,
  },
  errorText: {
    fontSize: FontSize.xs,
    marginTop: 6,
  },
  helpText: {
    fontSize: FontSize.xs,
    marginTop: 6,
    lineHeight: 16,
  },
  editActionsRow: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  saveBtn: {
    width: '100%',
  },
  cancelBtn: {
    width: '100%',
    borderColor: 'transparent',
  },
  confirmBox: {
    paddingTop: Spacing.xs,
  },
  deleteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  deleteIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteTitleBox: {
    flex: 1,
  },
  confirmTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  confirmTargetTitle: {
    fontSize: FontSize.xs,
    fontStyle: 'italic',
    marginTop: 2,
  },
  confirmSub: {
    fontSize: FontSize.sm,
    marginVertical: Spacing.md,
    lineHeight: 18,
  },
  confirmActions: {
    gap: Spacing.sm,
  },
  confirmDeleteButton: {
    width: '100%',
    backgroundColor: '#DC2626',
  },
  confirmSoftButton: {
    width: '100%',
  },
  confirmCancelButton: {
    width: '100%',
    borderColor: 'transparent',
  },
});
