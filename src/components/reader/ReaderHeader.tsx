import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { getAppTheme } from '@/constants/themes';
import { ThemeMode } from '@/types';

interface ReaderHeaderProps {
  title: string;
  subtitle?: string;
  themeMode: ThemeMode;
  isBookmarked: boolean;
  focusActive?: boolean;
  dndActive?: boolean;
  onToggleFocus?: () => void;
  onBack: () => void;
  onToggleBookmark: () => void;
  onOpenControls: () => void;
  onOpenToc: () => void;
  onOpenSearch?: () => void;
  onShareStory?: () => void;
}

export const ReaderHeader: React.FC<ReaderHeaderProps> = ({
  title,
  subtitle,
  themeMode,
  isBookmarked,
  focusActive = false,
  dndActive = false,
  onToggleFocus,
  onBack,
  onToggleBookmark,
  onOpenControls,
  onOpenToc,
  onOpenSearch,
  onShareStory,
}) => {
  const insets = useSafeAreaInsets();
  const activeTheme = getAppTheme(themeMode);

  const bgColor = activeTheme.reader.headerBg;
  const borderColor = activeTheme.reader.border;
  const textColor = activeTheme.reader.text;
  const subtextColor = activeTheme.reader.subtext;
  const iconColor = activeTheme.reader.text;
  const accentColor = activeTheme.reader.accent;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 12 : 8),
          backgroundColor: bgColor,
          borderBottomColor: borderColor,
        },
      ]}
    >
      <View style={styles.contentRow}>
        {/* Back Button */}
        <Pressable
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to library"
        >
          <Ionicons name="arrow-back" size={22} color={iconColor} />
        </Pressable>

        {/* Title & Section details */}
        <View style={styles.titleColumn}>
          <Text style={[styles.titleText, { color: textColor }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.subtitleText, { color: subtextColor }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Actions Row: Focus, Share Story, TOC, Bookmark, Controls */}
        <View style={styles.actionsRow}>
          {onToggleFocus ? (
            <Pressable
              onPress={onToggleFocus}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={focusActive ? 'Disable Focus Reading Mode' : 'Enable Focus Reading Mode'}
            >
              <Ionicons
                name={dndActive ? 'shield-checkmark' : focusActive ? 'moon' : 'moon-outline'}
                size={19}
                color={focusActive ? accentColor : subtextColor}
              />
            </Pressable>
          ) : null}

          {onShareStory ? (
            <Pressable
              onPress={onShareStory}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Share reading status story"
            >
              <Ionicons name="share-social-outline" size={20} color={accentColor} />
            </Pressable>
          ) : null}

          {onOpenSearch ? (
            <Pressable
              onPress={onOpenSearch}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Search inside book"
            >
              <Ionicons name="search-outline" size={20} color={iconColor} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={onOpenToc}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Table of contents and bookmarks"
          >
            <Ionicons name="list" size={21} color={iconColor} />
          </Pressable>

          <Pressable
            onPress={onToggleBookmark}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
          >
            <Ionicons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={21}
              color={isBookmarked ? accentColor : iconColor}
            />
          </Pressable>

          <Pressable
            onPress={onOpenControls}
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            style={({ pressed }) => [styles.controlsBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Reading settings and typography"
          >
            <Text style={[styles.controlsText, { color: textColor }]}>Aa</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    borderBottomWidth: 1,
    paddingBottom: Spacing.sm,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  titleColumn: {
    flex: 1,
    marginHorizontal: Spacing.xs,
  },
  titleText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  subtitleText: {
    fontSize: FontSize.xxs,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  controlsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.5,
  },
});
