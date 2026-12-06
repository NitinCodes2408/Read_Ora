import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { THEME_LIST } from '@/constants/themes';
import { useAppTheme } from '@/context/ThemeContext';
import { getFocusDndStatus, openFocusDndSettings } from '@/services/focusModeService';
import { UserPreferences, BookFormat } from '@/types';

interface ReaderControlsModalProps {
  visible: boolean;
  preferences: UserPreferences;
  onClose: () => void;
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void;
  format?: BookFormat;
}

export const ReaderControlsModal: React.FC<ReaderControlsModalProps> = ({
  visible,
  preferences,
  onClose,
  onUpdatePreferences,
  format,
}) => {
  const { theme } = useAppTheme();
  const currentTheme = preferences.themeMode;
  const isPdf = format === 'PDF';
  const focusEnabled = preferences.focusModeEnabled ?? true;
  const dndEnabled = preferences.dndShieldEnabled ?? true;
  const dndInfo = getFocusDndStatus();

  const fontSizePresets = [
    { label: 'Small', size: 15 },
    { label: 'Medium', size: 18 },
    { label: 'Large', size: 22 },
  ];

  const fontFamilies: { id: 'serif' | 'sans' | 'mono' | 'default'; label: string }[] = [
    { id: 'serif', label: 'Serif' },
    { id: 'sans', label: 'Sans-Serif' },
    { id: 'mono', label: 'Mono' },
    { id: 'default', label: 'System' },
  ];

  const lineSpacings: { id: 'compact' | 'normal' | 'relaxed'; label: string; ratio: string }[] = [
    { id: 'compact', label: 'Compact', ratio: '1.4x' },
    { id: 'normal', label: 'Normal', ratio: '1.7x' },
    { id: 'relaxed', label: 'Relaxed', ratio: '2.1x' },
  ];

  const handleDecreaseFont = () => {
    if (isPdf) return;
    if (preferences.fontSize > 12) {
      onUpdatePreferences({ fontSize: preferences.fontSize - 2 });
    }
  };

  const handleIncreaseFont = () => {
    if (isPdf) return;
    if (preferences.fontSize < 30) {
      onUpdatePreferences({ fontSize: preferences.fontSize + 2 });
    }
  };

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
            <View>
              <Text style={[styles.sheetTitle, { color: theme.text.primary }]}>
                Reading & App Theme
              </Text>
              {format ? (
                <Text style={[styles.sheetFormatBadge, { color: theme.accent.primary }]}>
                  Format: {format} {isPdf ? '(Fixed Layout)' : '(Reflowable Text)'}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
            >
              <Ionicons name="close" size={20} color={theme.text.secondary} />
            </Pressable>
          </View>

          {/* Section 1: Whole-App Color Themes */}
          <Text style={[styles.sectionLabel, { color: theme.text.tertiary }]}>
            COLOR THEME (APPLIES APP-WIDE)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.themeRow}
          >
            {THEME_LIST.map((t) => {
              const isActive = currentTheme === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => onUpdatePreferences({ themeMode: t.id })}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: t.swatch,
                      borderColor: isActive ? theme.accent.primary : theme.bg.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.themeOptionText, { color: t.reader.text }]}
                    numberOfLines={1}
                  >
                    {t.id.charAt(0).toUpperCase() + t.id.slice(1)}
                  </Text>
                  {isActive && (
                    <View style={styles.themeActiveDot}>
                      <Ionicons name="checkmark" size={12} color={t.accent.primary} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* PDF Format Limitation Notice */}
          {isPdf ? (
            <View
              style={[
                styles.formatNoticeCard,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="information-circle" size={18} color={theme.accent.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.formatNoticeTitle, { color: theme.accent.primary }]}>
                  Fixed-Layout PDF Document
                </Text>
                <Text style={[styles.formatNoticeText, { color: theme.text.secondary }]}>
                  Typography reflow (font size, font family, line spacing) is not supported for PDF files. PDF pages operate in Page-by-Page navigation mode with pinch/zoom.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Section 2: Font Size Presets & Stepper */}
          <Text
            style={[
              styles.sectionLabel,
              { color: isPdf ? theme.text.disabled : theme.text.tertiary },
            ]}
          >
            FONT SIZE {isPdf ? '(Unavailable for PDF)' : ''}
          </Text>
          <View style={[styles.fontSizeContainer, isPdf && styles.disabledSection]}>
            <View style={styles.presetGroup}>
              {fontSizePresets.map((p) => {
                const isSelected = preferences.fontSize === p.size;
                return (
                  <Pressable
                    key={p.label}
                    disabled={isPdf}
                    onPress={() => onUpdatePreferences({ fontSize: p.size })}
                    style={[
                      styles.presetBtn,
                      {
                        backgroundColor: isSelected
                          ? theme.accent.glow
                          : theme.bg.surfaceElevated,
                        borderColor: isSelected ? theme.accent.primary : theme.bg.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetBtnText,
                        {
                          color: isSelected ? theme.accent.primary : theme.text.secondary,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.medium,
                        },
                      ]}
                    >
                      {p.label} ({p.size})
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.fontSizeStepperRow,
                {
                  backgroundColor: theme.bg.surfaceElevated,
                  borderColor: theme.bg.border,
                },
              ]}
            >
              <Pressable
                onPress={handleDecreaseFont}
                disabled={isPdf || preferences.fontSize <= 12}
                style={[
                  styles.fontStepperBtn,
                  (isPdf || preferences.fontSize <= 12) && styles.btnDisabled,
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.fontStepperMinus, { color: theme.text.primary }]}>
                  A-
                </Text>
              </Pressable>

              <View style={styles.fontSizeDisplay}>
                <Text style={[styles.fontSizeValue, { color: theme.accent.primary }]}>
                  {preferences.fontSize} pt
                </Text>
              </View>

              <Pressable
                onPress={handleIncreaseFont}
                disabled={isPdf || preferences.fontSize >= 30}
                style={[
                  styles.fontStepperBtn,
                  (isPdf || preferences.fontSize >= 30) && styles.btnDisabled,
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.fontStepperPlus, { color: theme.text.primary }]}>
                  A+
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Section 3: Font Family */}
          <Text
            style={[
              styles.sectionLabel,
              { color: isPdf ? theme.text.disabled : theme.text.tertiary },
            ]}
          >
            FONT FAMILY {isPdf ? '(Unavailable for PDF)' : ''}
          </Text>
          <View style={[styles.fontFamilyRow, isPdf && styles.disabledSection]}>
            {fontFamilies.map((f) => {
              const isActive = preferences.fontFamily === f.id;
              return (
                <Pressable
                  key={f.id}
                  disabled={isPdf}
                  onPress={() => onUpdatePreferences({ fontFamily: f.id })}
                  style={[
                    styles.familyPill,
                    {
                      backgroundColor: isActive
                        ? theme.accent.glow
                        : theme.bg.surfaceElevated,
                      borderColor: isActive ? theme.accent.primary : theme.bg.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.familyPillText,
                      {
                        color: isActive ? theme.accent.primary : theme.text.secondary,
                        fontWeight: isActive ? FontWeight.bold : FontWeight.regular,
                      },
                    ]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Section 4: Line Spacing */}
          <Text
            style={[
              styles.sectionLabel,
              { color: isPdf ? theme.text.disabled : theme.text.tertiary },
            ]}
          >
            LINE SPACING {isPdf ? '(Unavailable for PDF)' : ''}
          </Text>
          <View style={[styles.spacingRow, isPdf && styles.disabledSection]}>
            {lineSpacings.map((s) => {
              const isActive =
                preferences.lineSpacing === s.id ||
                (s.id === 'relaxed' && preferences.lineSpacing === 'loose');
              return (
                <Pressable
                  key={s.id}
                  disabled={isPdf}
                  onPress={() => onUpdatePreferences({ lineSpacing: s.id })}
                  style={[
                    styles.spacingPill,
                    {
                      backgroundColor: isActive
                        ? theme.accent.glow
                        : theme.bg.surfaceElevated,
                      borderColor: isActive ? theme.accent.primary : theme.bg.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.spacingPillText,
                      {
                        color: isActive ? theme.accent.primary : theme.text.secondary,
                        fontWeight: isActive ? FontWeight.bold : FontWeight.regular,
                      },
                    ]}
                  >
                    {s.label} ({s.ratio})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Section 5: Reading Mode */}
          <Text style={[styles.sectionLabel, { color: theme.text.tertiary }]}>
            READING NAVIGATION MODE
          </Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => onUpdatePreferences({ readingMode: 'paged' })}
              style={[
                styles.modePill,
                {
                  backgroundColor:
                    preferences.readingMode === 'paged'
                      ? theme.accent.glow
                      : theme.bg.surfaceElevated,
                  borderColor:
                    preferences.readingMode === 'paged'
                      ? theme.accent.primary
                      : theme.bg.border,
                },
              ]}
            >
              <Ionicons
                name="book-outline"
                size={16}
                color={
                  preferences.readingMode === 'paged'
                    ? theme.accent.primary
                    : theme.text.secondary
                }
              />
              <View style={styles.modePillCol}>
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color:
                        preferences.readingMode === 'paged'
                          ? theme.accent.primary
                          : theme.text.secondary,
                      fontWeight:
                        preferences.readingMode === 'paged'
                          ? FontWeight.bold
                          : FontWeight.medium,
                    },
                  ]}
                >
                  Page-by-Page
                </Text>
                <Text style={[styles.modeFormatTag, { color: theme.text.tertiary }]}>
                  All Formats
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                if (isPdf) return;
                onUpdatePreferences({ readingMode: 'scroll' });
              }}
              disabled={isPdf}
              style={[
                styles.modePill,
                {
                  backgroundColor:
                    preferences.readingMode === 'scroll' && !isPdf
                      ? theme.accent.glow
                      : theme.bg.surfaceElevated,
                  borderColor:
                    preferences.readingMode === 'scroll' && !isPdf
                      ? theme.accent.primary
                      : theme.bg.border,
                },
                isPdf && styles.modePillDisabled,
              ]}
            >
              <Ionicons
                name="swap-vertical-outline"
                size={16}
                color={
                  isPdf
                    ? theme.text.disabled
                    : preferences.readingMode === 'scroll'
                    ? theme.accent.primary
                    : theme.text.secondary
                }
              />
              <View style={styles.modePillCol}>
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: isPdf
                        ? theme.text.disabled
                        : preferences.readingMode === 'scroll'
                        ? theme.accent.primary
                        : theme.text.secondary,
                      fontWeight:
                        preferences.readingMode === 'scroll' && !isPdf
                          ? FontWeight.bold
                          : FontWeight.medium,
                    },
                  ]}
                >
                  Continuous Scroll
                </Text>
                <Text style={[styles.modeFormatTag, { color: theme.text.tertiary }]}>
                  {isPdf ? 'Not supported in PDF' : 'EPUB & TXT'}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Section 6: Focus & Notification Shield */}
          <Text style={[styles.sectionLabel, { color: theme.text.tertiary }]}>
            FOCUSED READING (NO NOTIFICATIONS)
          </Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => onUpdatePreferences({ focusModeEnabled: !focusEnabled })}
              style={[
                styles.modePill,
                {
                  backgroundColor: focusEnabled ? theme.accent.glow : theme.bg.surfaceElevated,
                  borderColor: focusEnabled ? theme.accent.primary : theme.bg.border,
                },
              ]}
            >
              <Ionicons
                name={focusEnabled ? 'eye-off-outline' : 'eye-outline'}
                size={16}
                color={focusEnabled ? theme.accent.primary : theme.text.secondary}
              />
              <View style={styles.modePillCol}>
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: focusEnabled ? theme.accent.primary : theme.text.secondary,
                      fontWeight: focusEnabled ? FontWeight.bold : FontWeight.medium,
                    },
                  ]}
                >
                  {focusEnabled ? 'Immersive ON' : 'Immersive OFF'}
                </Text>
                <Text style={[styles.modeFormatTag, { color: theme.text.tertiary }]}>
                  Hide system bars
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => onUpdatePreferences({ dndShieldEnabled: !dndEnabled })}
              style={[
                styles.modePill,
                {
                  backgroundColor: dndEnabled ? theme.accent.glow : theme.bg.surfaceElevated,
                  borderColor: dndEnabled ? theme.accent.primary : theme.bg.border,
                },
              ]}
            >
              <Ionicons
                name={dndEnabled ? 'notifications-off-outline' : 'notifications-outline'}
                size={16}
                color={dndEnabled ? theme.accent.primary : theme.text.secondary}
              />
              <View style={styles.modePillCol}>
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: dndEnabled ? theme.accent.primary : theme.text.secondary,
                      fontWeight: dndEnabled ? FontWeight.bold : FontWeight.medium,
                    },
                  ]}
                >
                  {dndEnabled ? 'DND Shield ON' : 'DND Shield OFF'}
                </Text>
                <Text style={[styles.modeFormatTag, { color: theme.text.tertiary }]}>
                  Mute notifications
                </Text>
              </View>
            </Pressable>
          </View>

          {dndInfo.nativeAvailable && dndInfo.supported && !dndInfo.granted ? (
            <Pressable
              onPress={() => openFocusDndSettings()}
              style={[
                styles.formatNoticeCard,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                  marginTop: Spacing.sm,
                },
              ]}
            >
              <Ionicons name="shield-outline" size={16} color={theme.accent.primary} />
              <Text style={[styles.formatNoticeText, { color: theme.accent.primary, flex: 1 }]}>
                Tap to grant Android Do Not Disturb access so incoming notifications stay silent while reading.
              </Text>
              <Ionicons name="open-outline" size={14} color={theme.accent.primary} />
            </Pressable>
          ) : null}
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
    paddingBottom: Spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  sheetFormatBadge: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.semiBold,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.6,
    marginBottom: Spacing.xs,
    marginTop: Spacing.sm,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.xs,
    paddingVertical: 2,
  },
  themeOption: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  themeOptionText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  themeActiveDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  formatNoticeTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    marginBottom: 2,
  },
  formatNoticeText: {
    fontSize: FontSize.xxs,
    lineHeight: 15,
  },
  fontSizeContainer: {
    gap: Spacing.xs,
  },
  presetGroup: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetBtnText: {
    fontSize: FontSize.xs,
  },
  fontSizeStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 2,
  },
  fontStepperBtn: {
    width: 50,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
  },
  fontStepperMinus: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  fontStepperPlus: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  fontSizeDisplay: {
    flex: 1,
    alignItems: 'center',
  },
  fontSizeValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  btnDisabled: {
    opacity: 0.3,
  },
  disabledSection: {
    opacity: 0.35,
  },
  fontFamilyRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  familyPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  familyPillText: {
    fontSize: FontSize.xs,
  },
  spacingRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  spacingPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  spacingPillText: {
    fontSize: FontSize.xs,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  modePillCol: {
    alignItems: 'flex-start',
  },
  modePillDisabled: {
    opacity: 0.4,
  },
  modePillText: {
    fontSize: FontSize.xs,
  },
  modeFormatTag: {
    fontSize: FontSize.xxs,
    marginTop: 1,
  },
});
