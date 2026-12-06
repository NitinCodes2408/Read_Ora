import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';

interface ActionShortcutsProps {
  onImportPress?: () => void;
  onShareStoryPress: () => void;
  onOpenNotebookPress?: () => void;
  bookCount?: number;
}

export const ActionShortcuts: React.FC<ActionShortcutsProps> = ({
  onShareStoryPress,
  onOpenNotebookPress,
  bookCount = 0,
}) => {
  const router = useRouter();
  const { theme } = useAppTheme();

  const countLabel = bookCount === 1 ? '1 Book' : `${bookCount} Books`;

  return (
    <View style={styles.outerWrap}>
      <View style={styles.container}>
      <Pressable
        onPress={() => router.push('/(tabs)/library')}
        accessibilityRole="button"
        accessibilityLabel="Go to My Library"
        style={({ pressed }) => [
          styles.shortcutCard,
          {
            backgroundColor: theme.bg.surface,
            borderColor: theme.bg.border,
          },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: theme.accent.glow }]}>
          <Ionicons name="library-outline" size={20} color={theme.accent.primary} />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.shortcutTitle, { color: theme.text.primary }]}>
            My Library
          </Text>
          <Text style={[styles.shortcutSub, { color: theme.text.secondary }]}>
            {countLabel}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
      </Pressable>

      <Pressable
        onPress={onShareStoryPress}
        accessibilityRole="button"
        accessibilityLabel="Upload Reading Story"
        style={({ pressed }) => [
          styles.shortcutCard,
          {
            backgroundColor: theme.bg.surface,
            borderColor: theme.accent.border,
          },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: theme.accent.glow }]}>
          <Ionicons name="sparkles-outline" size={20} color={theme.accent.primary} />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.shortcutTitle, { color: theme.text.primary }]}>
            Post Story
          </Text>
          <Text style={[styles.shortcutSub, { color: theme.text.secondary }]}>
            Share Status
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
      </Pressable>
    </View>

      {onOpenNotebookPress ? (
        <Pressable
          onPress={onOpenNotebookPress}
          accessibilityRole="button"
          accessibilityLabel="Open Highlights and Notes Notebook"
          style={({ pressed }) => [
            styles.notebookBanner,
            {
              backgroundColor: theme.bg.surface,
              borderColor: theme.bg.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: theme.accent.glow }]}>
            <Ionicons name="journal-outline" size={20} color={theme.accent.primary} />
          </View>
          <View style={styles.textWrap}>
            <Text style={[styles.shortcutTitle, { color: theme.text.primary }]}>
              Highlights & Notes Notebook
            </Text>
            <Text style={[styles.shortcutSub, { color: theme.text.secondary }]}>
              Browse all saved quotes, add notes & share
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  container: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  notebookBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  textWrap: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  shortcutSub: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
});
