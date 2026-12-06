import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { getAppTheme } from '@/constants/themes';
import { ThemeMode } from '@/types';

interface ReaderFooterProps {
  currentPage: number;
  totalPages: number;
  progressPercent: number;
  themeMode: ThemeMode;
  isChapterBased?: boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSelectPage?: (page: number) => void;
}

export const ReaderFooter: React.FC<ReaderFooterProps> = ({
  currentPage,
  totalPages,
  progressPercent,
  themeMode,
  isChapterBased = false,
  onPrevPage,
  onNextPage,
  onSelectPage,
}) => {
  const insets = useSafeAreaInsets();
  const activeTheme = getAppTheme(themeMode);

  const bgColor = activeTheme.reader.headerBg;
  const borderColor = activeTheme.reader.border;
  const textColor = activeTheme.reader.text;
  const subtextColor = activeTheme.reader.subtext;
  const trackBg = activeTheme.reader.trackBg;
  const accentColor = activeTheme.reader.accent;
  const disabledColor = activeTheme.text.disabled;

  const displayCurrent = Math.max(1, currentPage);
  const displayTotal = Math.max(1, totalPages);

  const [trackWidth, setTrackWidth] = useState(0);
  const [scrubPage, setScrubPage] = useState<number | null>(null);
  const [isJumpInputOpen, setIsJumpInputOpen] = useState(false);
  const [jumpInputText, setJumpInputText] = useState('');

  const activePage = scrubPage ?? displayCurrent;
  const scrubberRatio =
    displayTotal > 1 ? Math.max(0, Math.min(1, (activePage - 1) / (displayTotal - 1))) : 1;
  const safePercent =
    scrubPage !== null
      ? Math.round((scrubPage / displayTotal) * 100)
      : Math.min(100, Math.max(0, Math.round(progressPercent)));

  const computePageFromX = (locationX: number) => {
    if (trackWidth <= 0 || displayTotal <= 1) return displayCurrent;
    const clamped = Math.max(0, Math.min(1, locationX / trackWidth));
    return Math.max(1, Math.min(displayTotal, Math.round(clamped * (displayTotal - 1) + 1)));
  };

  const handleSubmitPageJump = () => {
    const parsed = parseInt(jumpInputText.trim(), 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= displayTotal) {
      onSelectPage?.(parsed);
    }
    setIsJumpInputOpen(false);
    setJumpInputText('');
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 14 : 10),
          backgroundColor: bgColor,
          borderTopColor: borderColor,
        },
      ]}
    >
      {/* Floating Live Preview Pill While Dragging Scrubber */}
      {scrubPage !== null && (
        <View
          style={[
            styles.scrubBubble,
            {
              backgroundColor: activeTheme.bg.surfaceElevated,
              borderColor: accentColor,
            },
          ]}
        >
          <Text style={[styles.scrubBubbleText, { color: accentColor }]}>
            {isChapterBased
              ? `Chapter ${scrubPage} of ${displayTotal}`
              : `Page ${scrubPage} of ${displayTotal}`}
          </Text>
        </View>
      )}

      {/* Quick Numeric Jump Bar */}
      {isJumpInputOpen && onSelectPage ? (
        <View
          style={[
            styles.jumpBar,
            {
              backgroundColor: activeTheme.bg.surfaceElevated,
              borderColor,
            },
          ]}
        >
          <Text style={[styles.jumpLabel, { color: subtextColor }]}>
            Go to {isChapterBased ? 'Chapter' : 'Page'} (1–{displayTotal}):
          </Text>
          <TextInput
            value={jumpInputText}
            onChangeText={setJumpInputText}
            keyboardType="number-pad"
            placeholder={String(displayCurrent)}
            placeholderTextColor={disabledColor}
            autoFocus
            onSubmitEditing={handleSubmitPageJump}
            style={[
              styles.jumpInput,
              {
                color: textColor,
                borderColor: accentColor,
                backgroundColor: activeTheme.bg.input,
              },
            ]}
          />
          <Pressable
            onPress={handleSubmitPageJump}
            style={[styles.jumpGoBtn, { backgroundColor: accentColor }]}
          >
            <Text style={styles.jumpGoText}>Go</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setIsJumpInputOpen(false);
              setJumpInputText('');
            }}
            hitSlop={8}
          >
            <Ionicons name="close" size={18} color={subtextColor} />
          </Pressable>
        </View>
      ) : null}

      {/* Interactive Page Jump Scrubber Slider */}
      <View
        style={styles.scrubberHitArea}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => Boolean(onSelectPage && displayTotal > 1)}
        onMoveShouldSetResponder={() => Boolean(onSelectPage && displayTotal > 1)}
        onResponderGrant={(e) => {
          setScrubPage(computePageFromX(e.nativeEvent.locationX));
        }}
        onResponderMove={(e) => {
          setScrubPage(computePageFromX(e.nativeEvent.locationX));
        }}
        onResponderRelease={(e) => {
          const finalPage = computePageFromX(e.nativeEvent.locationX);
          setScrubPage(null);
          if (finalPage !== displayCurrent) {
            onSelectPage?.(finalPage);
          }
        }}
        onResponderTerminate={() => setScrubPage(null)}
      >
        <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(scrubberRatio * 100)}%`, backgroundColor: accentColor },
            ]}
          />
        </View>
        {onSelectPage && displayTotal > 1 ? (
          <View
            style={[
              styles.scrubberThumb,
              {
                left: `${Math.round(scrubberRatio * 100)}%`,
                backgroundColor: accentColor,
                transform: [
                  { translateX: -7 },
                  { scale: scrubPage !== null ? 1.28 : 1 },
                ],
              },
            ]}
          />
        ) : null}
      </View>

      <View style={styles.controlsRow}>
        {/* Previous Button */}
        <Pressable
          onPress={onPrevPage}
          disabled={displayCurrent <= 1}
          style={({ pressed }) => [
            styles.navBtn,
            displayCurrent <= 1 && styles.disabledBtn,
            pressed && styles.pressed,
          ]}
          hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
          accessibilityRole="button"
          accessibilityLabel="Previous page"
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={displayCurrent <= 1 ? disabledColor : textColor}
          />
        </Pressable>

        {/* Center Progress Text (Tap to enter exact page number) */}
        <Pressable
          onPress={() => {
            if (!onSelectPage || displayTotal <= 1) return;
            setJumpInputText(String(displayCurrent));
            setIsJumpInputOpen((prev) => !prev);
          }}
          style={styles.centerInfo}
          accessibilityRole="button"
          accessibilityLabel="Jump to page number"
        >
          <View style={styles.pageLabelRow}>
            <Text style={[styles.pageText, { color: textColor }]}>
              {isChapterBased
                ? `Chapter ${activePage} of ${displayTotal}`
                : `Page ${activePage} of ${displayTotal}`}
            </Text>
            {onSelectPage && displayTotal > 1 ? (
              <Ionicons name="swap-horizontal" size={12} color={accentColor} />
            ) : null}
          </View>
          <Text style={[styles.percentText, { color: subtextColor }]}>
            {safePercent}% Completed
          </Text>
        </Pressable>

        {/* Next Button */}
        <Pressable
          onPress={onNextPage}
          disabled={displayCurrent >= displayTotal}
          style={({ pressed }) => [
            styles.navBtn,
            displayCurrent >= displayTotal && styles.disabledBtn,
            pressed && styles.pressed,
          ]}
          hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
          accessibilityRole="button"
          accessibilityLabel="Next page"
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={displayCurrent >= displayTotal ? disabledColor : textColor}
          />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    borderTopWidth: 1,
    paddingTop: Spacing.xs,
  },
  scrubBubble: {
    position: 'absolute',
    top: -36,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  scrubBubbleText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  jumpBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  jumpLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  jumpInput: {
    width: 62,
    height: 30,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    textAlign: 'center',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    paddingVertical: 0,
  },
  jumpGoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  jumpGoText: {
    color: '#0B0E14',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  scrubberHitArea: {
    height: 22,
    marginHorizontal: Spacing.lg,
    justifyContent: 'center',
    position: 'relative',
  },
  progressTrack: {
    height: 4,
    width: '100%',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.3,
  },
  pressed: {
    opacity: 0.6,
  },
  centerInfo: {
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  pageLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pageText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  percentText: {
    fontSize: FontSize.xxs,
    marginTop: 1,
  },
});
