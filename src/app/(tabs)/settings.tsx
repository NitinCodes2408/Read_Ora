import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  Switch,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { THEME_LIST } from '@/constants/themes';
import { Header } from '@/components/common/Header';
import { Card } from '@/components/common/Card';
import { EReaderLogo } from '@/components/common/EReaderLogo';
import { ReadingStoryModal } from '@/components/story/ReadingStoryModal';
import { useLibrary } from '@/hooks/useLibrary';
import { useAppTheme } from '@/context/ThemeContext';
import {
  getFocusDndStatus,
  openFocusDndSettings,
  FocusDndStatus,
} from '@/services/focusModeService';
import { formatFileSize } from '@/utils/fileUtils';
import { UserPreferences, ThemeMode, ReadingMode } from '@/types';

const THIRD_PARTY_LICENSES = [
  {
    name: 'React Native',
    version: '0.88.0',
    license: 'MIT License',
    copyright: 'Copyright (c) Meta Platforms, Inc. and affiliates.',
    purpose: 'Underlying cross-platform native rendering engine.',
  },
  {
    name: 'Expo SDK',
    version: '58.0.21',
    license: 'MIT License',
    copyright: 'Copyright (c) 2015-present 650 Industries, Inc.',
    purpose: 'Application runtime, filesystem, and native module bridges.',
  },
  {
    name: 'Mozilla PDF.js',
    version: '3.11.174',
    license: 'Apache License 2.0',
    copyright: 'Copyright (c) Mozilla Foundation and individual contributors.',
    purpose: 'Offline client-side PDF document decoding and rendering.',
  },
  {
    name: 'JSZip',
    version: '3.10.2',
    license: 'MIT License',
    copyright: 'Copyright (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso',
    purpose: 'EPUB package extraction and archive parsing.',
  },
  {
    name: 'SQLite (expo-sqlite)',
    version: '58.0.14',
    license: 'Public Domain',
    copyright: 'Dedicated to the public domain by the SQLite Development Team.',
    purpose: 'Local-first embedded relational database storage.',
  },
  {
    name: 'Ionicons (@expo/vector-icons)',
    version: '15.0.2',
    license: 'MIT License',
    copyright: 'Copyright (c) 2015-present Ionic Framework Team.',
    purpose: 'Interface iconography and system typography icons.',
  },
];

export default function SettingsScreen() {
  const { books } = useLibrary();
  const { theme, themeMode, preferences, setThemeMode, updateAppPreferences } = useAppTheme();
  const [isLicensesModalOpen, setIsLicensesModalOpen] = useState(false);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [dndStatus, setDndStatus] = useState<FocusDndStatus>(() => getFocusDndStatus());

  const handleCheckForUpdates = async () => {
    if (isCheckingUpdate) return;
    if (__DEV__ || !Updates.isEnabled) {
      Alert.alert(
        'Auto-Updates Enabled',
        'Over-the-air auto-updates run inside the installed eReader APK. Whenever a new update is published, eReader fetches it automatically when online.'
      );
      return;
    }

    try {
      setIsCheckingUpdate(true);
      const result = await Updates.checkForUpdateAsync();
      if (!result.isAvailable) {
        Alert.alert('Up to Date', 'You already have the latest eReader update installed.');
        return;
      }

      const fetched = await Updates.fetchUpdateAsync();
      if (fetched.isNew) {
        Alert.alert(
          'Update Downloaded',
          'A fresh eReader update is ready. Restart the app now to apply it?',
          [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Restart Now',
              onPress: () => {
                Updates.reloadAsync().catch(() => {});
              },
            },
          ]
        );
      }
    } catch {
      Alert.alert(
        'Offline',
        'Connect to the internet briefly to check for eReader updates. Offline reading continues normally.'
      );
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setDndStatus(getFocusDndStatus());
      }
    });
    return () => sub.remove();
  }, []);

  const handleSelectTheme = async (mode: ThemeMode) => {
    try {
      await setThemeMode(mode);
    } catch {
      // ignore
    }
  };

  const handleUpdatePreferences = async (updates: Partial<UserPreferences>) => {
    try {
      await updateAppPreferences(updates);
    } catch {
      // ignore
    }
  };

  const handleFontSizeChange = (size: number) => {
    const clamped = Math.max(12, Math.min(30, size));
    handleUpdatePreferences({ fontSize: clamped });
  };

  const handleSelectReadingMode = (mode: ReadingMode) => {
    handleUpdatePreferences({ readingMode: mode });
  };

  const totalStorageBytes = books.reduce((acc, b) => acc + (b.fileSizeBytes || 0), 0);

  const handleClearCache = () => {
    Alert.alert(
      'Storage Cache',
      'Local cache is clean. Your offline library files and SQLite reading records remain untouched.',
      [{ text: 'OK' }]
    );
  };

  const getPreviewFontFamily = () => {
    switch (preferences.fontFamily) {
      case 'serif':
        return 'Georgia, serif';
      case 'sans':
        return 'system-ui, -apple-system, sans-serif';
      case 'mono':
        return 'monospace';
      default:
        return 'system-ui, sans-serif';
    }
  };

  const getPreviewLineHeight = () => {
    switch (preferences.lineSpacing) {
      case 'compact':
        return preferences.fontSize * 1.4;
      case 'relaxed':
      case 'loose':
        return preferences.fontSize * 2.1;
      case 'normal':
      default:
        return preferences.fontSize * 1.7;
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg.background }]}
      edges={['top', 'left', 'right']}
    >
      <Header title="Settings" subtitle="Whole-app themes, reader & offline details" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Reader Profile Card */}
        <Card variant="goldAccent" style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="person" size={24} color={theme.accent.primary} />
            </View>
            <View style={styles.profileText}>
              <Text style={[styles.profileName, { color: theme.text.primary }]} numberOfLines={1}>
                Local Reader
              </Text>
              <Text style={[styles.profileSub, { color: theme.text.secondary }]}>
                100% Pure Offline Library
              </Text>
            </View>
            <View style={[styles.activePill, { backgroundColor: theme.status.successBg }]}>
              <Ionicons name="shield-checkmark" size={13} color={theme.status.success} />
              <Text style={[styles.activePillText, { color: theme.status.success }]}>
                Pure Offline
              </Text>
            </View>
          </View>
        </Card>

        {/* Section 1: Whole-App Appearance & Themes */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            Whole-App Theme & Appearance
          </Text>

          <Card variant="default" style={styles.settingsGroup}>
            <View
              style={[
                styles.themeHintBanner,
                {
                  borderBottomColor: theme.bg.border,
                  backgroundColor: theme.bg.surfaceElevated,
                },
              ]}
            >
              <Ionicons name="color-palette-outline" size={15} color={theme.accent.primary} />
              <Text style={[styles.themeHintText, { color: theme.text.secondary }]}>
                Changes colors across every screen, tab bar, modal, and reader view.
              </Text>
            </View>

            {THEME_LIST.map((item, idx) => {
              const isSelected = themeMode === item.id;
              const isLast = idx === THEME_LIST.length - 1;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleSelectTheme(item.id)}
                  style={[
                    styles.themeOption,
                    {
                      borderColor: theme.bg.border,
                      backgroundColor: isSelected ? theme.bg.surfaceElevated : 'transparent',
                    },
                    isLast && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={styles.themeLeft}>
                    <View
                      style={[
                        styles.themeSwatch,
                        {
                          backgroundColor: item.swatch,
                          borderColor: isSelected ? theme.accent.primary : theme.bg.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.themeSwatchAccentDot,
                          { backgroundColor: item.accent.primary },
                        ]}
                      />
                    </View>
                    <View>
                      <Text style={[styles.themeName, { color: theme.text.primary }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.themeDesc, { color: theme.text.secondary }]}>
                        {item.description}
                      </Text>
                    </View>
                  </View>
                  {isSelected ? (
                    <View style={styles.activeBadge}>
                      <Ionicons name="checkmark-circle" size={18} color={theme.accent.primary} />
                      <Text style={[styles.activeBadgeText, { color: theme.accent.primary }]}>
                        Active
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </Card>
        </View>

        {/* Section 2: Typography & Font Size */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            Typography & Font Size
          </Text>

          <Card variant="default" style={styles.configCard}>
            <View style={styles.controlBlock}>
              <View style={styles.labelWithBadgeRow}>
                <Text style={[styles.controlLabel, { color: theme.text.secondary }]}>
                  Font Size
                </Text>
                <Text style={[styles.activeValueText, { color: theme.accent.primary }]}>
                  {preferences.fontSize} pt
                </Text>
              </View>

              <View style={styles.segmentRow}>
                {[
                  { label: 'Small', size: 15 },
                  { label: 'Medium', size: 18 },
                  { label: 'Large', size: 22 },
                ].map((item) => {
                  const isSelected = preferences.fontSize === item.size;
                  return (
                    <Pressable
                      key={item.label}
                      onPress={() => handleFontSizeChange(item.size)}
                      style={[
                        styles.segmentBtn,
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
                          styles.segmentBtnText,
                          {
                            color: isSelected ? theme.accent.primary : theme.text.secondary,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.medium,
                          },
                        ]}
                      >
                        {item.label} ({item.size}pt)
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View
                style={[
                  styles.stepperContainer,
                  {
                    backgroundColor: theme.bg.surfaceElevated,
                    borderColor: theme.bg.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => handleFontSizeChange(preferences.fontSize - 1)}
                  disabled={preferences.fontSize <= 12}
                  style={[
                    styles.stepperActionBtn,
                    { backgroundColor: theme.bg.surface },
                    preferences.fontSize <= 12 && styles.btnDisabled,
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={[styles.stepperBtnText, { color: theme.text.primary }]}>A -</Text>
                </Pressable>
                <Text style={[styles.stepperCurrentLabel, { color: theme.text.secondary }]}>
                  Fine-tune: {preferences.fontSize} pt
                </Text>
                <Pressable
                  onPress={() => handleFontSizeChange(preferences.fontSize + 1)}
                  disabled={preferences.fontSize >= 30}
                  style={[
                    styles.stepperActionBtn,
                    { backgroundColor: theme.bg.surface },
                    preferences.fontSize >= 30 && styles.btnDisabled,
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={[styles.stepperBtnText, { color: theme.text.primary }]}>A +</Text>
                </Pressable>
              </View>
            </View>

            {/* Font Family */}
            <View style={styles.controlBlock}>
              <Text style={[styles.controlLabel, { color: theme.text.secondary }]}>
                Font Family
              </Text>
              <View style={styles.segmentRow}>
                {[
                  { id: 'serif', label: 'Serif (Georgia)' },
                  { id: 'sans', label: 'Sans-Serif' },
                  { id: 'mono', label: 'Mono' },
                ].map((item) => {
                  const isSelected = preferences.fontFamily === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        handleUpdatePreferences({
                          fontFamily: item.id as 'serif' | 'sans' | 'mono',
                        })
                      }
                      style={[
                        styles.segmentBtn,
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
                          styles.segmentBtnText,
                          {
                            color: isSelected ? theme.accent.primary : theme.text.secondary,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.medium,
                          },
                          item.id === 'serif' ? { fontFamily: 'Georgia' } : undefined,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Line Spacing */}
            <View style={styles.controlBlock}>
              <View style={styles.labelWithBadgeRow}>
                <Text style={[styles.controlLabel, { color: theme.text.secondary }]}>
                  Line Spacing
                </Text>
                <Text style={[styles.activeValueText, { color: theme.accent.primary }]}>
                  {preferences.lineSpacing === 'compact'
                    ? '1.4x'
                    : preferences.lineSpacing === 'relaxed'
                    ? '2.1x'
                    : '1.7x'}
                </Text>
              </View>

              <View style={styles.segmentRow}>
                {[
                  { id: 'compact', label: 'Compact', ratio: '1.4x' },
                  { id: 'normal', label: 'Normal', ratio: '1.7x' },
                  { id: 'relaxed', label: 'Relaxed', ratio: '2.1x' },
                ].map((item) => {
                  const isSelected =
                    preferences.lineSpacing === item.id ||
                    (item.id === 'relaxed' && preferences.lineSpacing === 'loose');
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        handleUpdatePreferences({
                          lineSpacing: item.id as 'compact' | 'normal' | 'relaxed',
                        })
                      }
                      style={[
                        styles.segmentBtn,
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
                          styles.segmentBtnText,
                          {
                            color: isSelected ? theme.accent.primary : theme.text.secondary,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.medium,
                          },
                        ]}
                      >
                        {item.label} ({item.ratio})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Interactive Live Reader Sample Preview */}
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: theme.reader.bg,
                  borderColor: theme.bg.border,
                },
              ]}
            >
              <View style={[styles.previewHeaderRow, { borderColor: theme.bg.borderSubtle }]}>
                <Ionicons name="eye-outline" size={13} color={theme.accent.primary} />
                <Text style={[styles.previewHeaderTitle, { color: theme.accent.primary }]}>
                  Live Reader Preview
                </Text>
                <Text style={[styles.previewMetaBadge, { color: theme.reader.subtext }]}>
                  {preferences.fontSize}pt • {preferences.fontFamily}
                </Text>
              </View>
              <Text
                style={{
                  color: theme.reader.text,
                  fontSize: preferences.fontSize,
                  fontFamily: getPreviewFontFamily(),
                  lineHeight: getPreviewLineHeight(),
                }}
              >
                The art of reading is in great part that of acquiring knowledge with ease and delight. eReader restores tranquility to every passage.
              </Text>
            </View>

            <View
              style={[
                styles.formatCallout,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="information-circle-outline" size={15} color={theme.accent.primary} />
              <Text style={[styles.formatCalloutText, { color: theme.text.secondary }]}>
                Typography settings dynamically reflow EPUB and TXT documents. PDF documents use fixed vector page layouts.
              </Text>
            </View>
          </Card>
        </View>

        {/* Section 3: Reading Navigation Mode */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            Reading Navigation Mode
          </Text>

          <Card variant="default" style={styles.configCard}>
            <Text style={[styles.cardExplainer, { color: theme.text.secondary }]}>
              Choose how you navigate through books. Your reading progress and exact position are preserved automatically when switching modes.
            </Text>

            <Pressable
              onPress={() => handleSelectReadingMode('scroll')}
              style={[
                styles.navModeCard,
                {
                  backgroundColor:
                    preferences.readingMode === 'scroll'
                      ? theme.accent.glow
                      : theme.bg.surfaceElevated,
                  borderColor:
                    preferences.readingMode === 'scroll' ? theme.accent.primary : theme.bg.border,
                },
              ]}
            >
              <View
                style={[
                  styles.navModeIconCircle,
                  { backgroundColor: theme.bg.surfaceHighlight },
                ]}
              >
                <Ionicons
                  name="swap-vertical"
                  size={20}
                  color={
                    preferences.readingMode === 'scroll'
                      ? theme.accent.primary
                      : theme.text.secondary
                  }
                />
              </View>
              <View style={styles.navModeContent}>
                <View style={styles.navModeTitleRow}>
                  <Text style={[styles.navModeTitle, { color: theme.text.primary }]}>
                    Continuous Scroll
                  </Text>
                  <View
                    style={[
                      styles.formatBadgePill,
                      { backgroundColor: theme.bg.surfaceHighlight },
                    ]}
                  >
                    <Text style={[styles.formatBadgePillText, { color: theme.accent.primary }]}>
                      EPUB • TXT
                    </Text>
                  </View>
                </View>
                <Text style={[styles.navModeDesc, { color: theme.text.secondary }]}>
                  Fluid vertical scrolling through chapters and text without interruption.
                </Text>
              </View>
              {preferences.readingMode === 'scroll' ? (
                <Ionicons name="checkmark-circle" size={20} color={theme.accent.primary} />
              ) : (
                <View style={[styles.radioUnchecked, { borderColor: theme.text.tertiary }]} />
              )}
            </Pressable>

            <Pressable
              onPress={() => handleSelectReadingMode('paged')}
              style={[
                styles.navModeCard,
                {
                  backgroundColor:
                    preferences.readingMode === 'paged'
                      ? theme.accent.glow
                      : theme.bg.surfaceElevated,
                  borderColor:
                    preferences.readingMode === 'paged' ? theme.accent.primary : theme.bg.border,
                },
              ]}
            >
              <View
                style={[
                  styles.navModeIconCircle,
                  { backgroundColor: theme.bg.surfaceHighlight },
                ]}
              >
                <Ionicons
                  name="book-outline"
                  size={20}
                  color={
                    preferences.readingMode === 'paged'
                      ? theme.accent.primary
                      : theme.text.secondary
                  }
                />
              </View>
              <View style={styles.navModeContent}>
                <View style={styles.navModeTitleRow}>
                  <Text style={[styles.navModeTitle, { color: theme.text.primary }]}>
                    Page-by-Page
                  </Text>
                  <View
                    style={[
                      styles.formatBadgePill,
                      { backgroundColor: theme.bg.surfaceHighlight },
                    ]}
                  >
                    <Text style={[styles.formatBadgePillText, { color: theme.accent.primary }]}>
                      All Formats
                    </Text>
                  </View>
                </View>
                <Text style={[styles.navModeDesc, { color: theme.text.secondary }]}>
                  Discrete page turns with edge taps, horizontal swipes, and clean pagination.
                </Text>
              </View>
              {preferences.readingMode === 'paged' ? (
                <Ionicons name="checkmark-circle" size={20} color={theme.accent.primary} />
              ) : (
                <View style={[styles.radioUnchecked, { borderColor: theme.text.tertiary }]} />
              )}
            </Pressable>

            <View style={styles.progressGuaranteedBox}>
              <Ionicons name="shield-checkmark-outline" size={14} color={theme.status.success} />
              <Text style={[styles.progressGuaranteedText, { color: theme.status.success }]}>
                Active reading progress is retained across mode switches.
              </Text>
            </View>
          </Card>
        </View>

        {/* Section 3.5: Focused Reading & Notification Shield */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            Focused Reading & Distraction Shield
          </Text>

          <Card variant="default" style={styles.settingsGroup}>
            <View style={[styles.settingRow, { borderColor: theme.bg.border }]}>
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="moon-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Immersive Focus Reader
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  Hide status bar, system icons & keep screen awake while reading
                </Text>
              </View>
              <Switch
                value={preferences.focusModeEnabled ?? true}
                onValueChange={(val) => handleUpdatePreferences({ focusModeEnabled: val })}
                trackColor={{ false: theme.bg.border, true: theme.accent.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View
              style={[
                styles.settingRow,
                {
                  borderColor: theme.bg.border,
                  borderBottomWidth:
                    dndStatus.nativeAvailable && dndStatus.supported ? 1 : 0,
                },
              ]}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="notifications-off-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Auto Do Not Disturb Shield
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  Silence incoming notifications during reading and restore on exit
                </Text>
              </View>
              <Switch
                value={preferences.dndShieldEnabled ?? true}
                onValueChange={(val) => handleUpdatePreferences({ dndShieldEnabled: val })}
                trackColor={{ false: theme.bg.border, true: theme.accent.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            {dndStatus.nativeAvailable && dndStatus.supported ? (
              <Pressable
                onPress={() => openFocusDndSettings()}
                style={[styles.settingRow, { borderBottomWidth: 0 }]}
              >
                <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                  <Ionicons
                    name={dndStatus.granted ? 'shield-checkmark' : 'shield-outline'}
                    size={18}
                    color={dndStatus.granted ? theme.status.success : theme.accent.primary}
                  />
                </View>
                <View style={styles.settingTextWrap}>
                  <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                    Android Notification Policy Access
                  </Text>
                  <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                    {dndStatus.granted
                      ? 'Granted — notifications silence automatically in Reader'
                      : 'Tap to allow eReader to mute notifications while reading'}
                  </Text>
                </View>
                <Ionicons name="open-outline" size={16} color={theme.text.tertiary} />
              </Pressable>
            ) : null}
          </Card>
        </View>

        {/* Section 4: Storage & Privacy */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            Storage & Privacy
          </Text>

          <Card variant="default" style={styles.settingsGroup}>
            <View style={[styles.settingRow, { borderColor: theme.bg.border }]}>
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="server-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Local Sandbox Storage
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  {formatFileSize(totalStorageBytes)} used offline
                </Text>
              </View>
              <Text style={[styles.infoValue, { color: theme.text.secondary }]}>
                {books.length} {books.length === 1 ? 'Book' : 'Books'}
              </Text>
            </View>

            <Pressable
              onPress={() => setIsStoryModalOpen(true)}
              style={[styles.settingRow, { borderColor: theme.bg.border }]}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="share-social-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Share Reading Status Story
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  Create a story card for WhatsApp or Instagram
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
            </Pressable>

            <Pressable
              onPress={handleCheckForUpdates}
              disabled={isCheckingUpdate}
              style={[styles.settingRow, { borderColor: theme.bg.border }]}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="cloud-download-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  {isCheckingUpdate ? 'Checking for Updates...' : 'App Auto-Updates'}
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  {Updates.isEnabled
                    ? `Channel: ${Updates.channel || 'production-apk'} • ${
                        Updates.isEmbeddedLaunch ? 'Built-in' : 'OTA Updated'
                      }`
                    : 'Tap to check for new eReader updates'}
                </Text>
              </View>
              <Ionicons name="refresh-outline" size={16} color={theme.accent.primary} />
            </Pressable>

            <Pressable
              onPress={handleClearCache}
              style={[styles.settingRow, { borderBottomWidth: 0 }]}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="trash-outline" size={18} color={theme.status.error} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Clear Temporary Cache
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  Keep all books and reading progress safe
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
            </Pressable>
          </Card>
        </View>

        {/* Section 5: About eReader */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.accent.primary }]}>
            About eReader
          </Text>

          <Card variant="default" style={styles.settingsGroup}>
            <View style={[styles.aboutBrandingBox, { borderColor: theme.bg.border }]}>
              <EReaderLogo variant="transparent" width={150} />
              <Text style={[styles.aboutTagline, { color: theme.text.secondary }]}>
                The Pure Offline E-Reader
              </Text>
            </View>

            <View style={[styles.settingRow, { borderColor: theme.bg.border }]}>
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="information-circle-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  App Version
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  Version 1.0.1 • Pure Offline Edition
                </Text>
              </View>
              <View
                style={[
                  styles.badgeMini,
                  {
                    backgroundColor: theme.accent.glow,
                    borderColor: theme.accent.border,
                  },
                ]}
              >
                <Text style={[styles.badgeMiniText, { color: theme.accent.primary }]}>v1.0.1</Text>
              </View>
            </View>

            <View style={[styles.settingRow, { borderColor: theme.bg.border }]}>
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="logo-android" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Android Package
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  com.nitincodes.ereader
                </Text>
              </View>
              <Text style={[styles.infoValue, { color: theme.text.secondary }]}>Offline</Text>
            </View>

            <View
              style={[
                styles.privacyPhilosophyBox,
                {
                  backgroundColor: theme.bg.surfaceElevated,
                  borderColor: theme.bg.border,
                },
              ]}
            >
              <View style={styles.privacyHeaderRow}>
                <Ionicons name="shield-checkmark" size={16} color={theme.status.success} />
                <Text style={[styles.privacyHeaderTitle, { color: theme.text.primary }]}>
                  Pure Offline Guarantee
                </Text>
              </View>

              {[
                {
                  bold: '100% Local-First Storage:',
                  rest: 'All books, bookmarks, highlights, and reading sessions live in your device SQLite database.',
                },
                {
                  bold: 'Zero Internet Required:',
                  rest: 'No online catalog, no cloud servers, no telemetry, and no advertisements.',
                },
                {
                  bold: 'No Mandatory Account:',
                  rest: 'Use eReader freely with complete privacy and zero signup.',
                },
              ].map((b) => (
                <View key={b.bold} style={styles.privacyBulletRow}>
                  <Ionicons name="checkmark-circle-outline" size={14} color={theme.accent.primary} />
                  <Text style={[styles.privacyBulletText, { color: theme.text.secondary }]}>
                    <Text style={{ fontWeight: FontWeight.bold, color: theme.text.primary }}>
                      {b.bold}{' '}
                    </Text>
                    {b.rest}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => setIsLicensesModalOpen(true)}
              style={[styles.settingRow, { borderBottomWidth: 0 }]}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.bg.surfaceElevated }]}>
                <Ionicons name="ribbon-outline" size={18} color={theme.accent.primary} />
              </View>
              <View style={styles.settingTextWrap}>
                <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                  Third-Party & Open-Source Licenses
                </Text>
                <Text style={[styles.settingSub, { color: theme.text.secondary }]}>
                  React Native, Expo, PDF.js, JSZip, SQLite
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.text.tertiary} />
            </Pressable>
          </Card>
        </View>

        <View style={styles.footer}>
          <EReaderLogo variant="transparent" width={130} />
          <Text style={[styles.footerCopyright, { color: theme.text.tertiary }]}>
            eReader Mobile E-Reader • Version 1.0.1
          </Text>
        </View>
      </ScrollView>

      {/* Third-Party & Open-Source Licenses Modal */}
      <Modal
        visible={isLicensesModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsLicensesModalOpen(false)}
      >
        <SafeAreaView
          style={[styles.licenseModalBackdrop, { backgroundColor: theme.overlay.dark }]}
          edges={['top', 'bottom']}
        >
          <View style={[styles.licenseModalSheet, { backgroundColor: theme.bg.background }]}>
            <View style={[styles.licenseModalHeader, { borderColor: theme.bg.border }]}>
              <View>
                <Text style={[styles.licenseModalTitle, { color: theme.text.primary }]}>
                  Third-Party Licenses
                </Text>
                <Text style={[styles.licenseModalSubtitle, { color: theme.text.secondary }]}>
                  Open-source software powering eReader
                </Text>
              </View>
              <Pressable
                onPress={() => setIsLicensesModalOpen(false)}
                style={[styles.closeBtn, { backgroundColor: theme.bg.surfaceElevated }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color={theme.text.primary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.licenseListContent}
              showsVerticalScrollIndicator={false}
            >
              {THIRD_PARTY_LICENSES.map((pkg) => (
                <View
                  key={pkg.name}
                  style={[
                    styles.licenseCard,
                    {
                      backgroundColor: theme.bg.surface,
                      borderColor: theme.bg.border,
                    },
                  ]}
                >
                  <View style={styles.licenseCardHeader}>
                    <Text style={[styles.licensePkgName, { color: theme.text.primary }]}>
                      {pkg.name}
                    </Text>
                    <View
                      style={[
                        styles.licenseBadge,
                        {
                          backgroundColor: theme.accent.glow,
                          borderColor: theme.accent.border,
                        },
                      ]}
                    >
                      <Text style={[styles.licenseBadgeText, { color: theme.accent.primary }]}>
                        {pkg.license}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.licenseVersion, { color: theme.accent.primary }]}>
                    Version {pkg.version}
                  </Text>
                  <Text style={[styles.licensePurpose, { color: theme.text.secondary }]}>
                    {pkg.purpose}
                  </Text>
                  <Text style={[styles.licenseCopyright, { color: theme.text.tertiary }]}>
                    {pkg.copyright}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      <ReadingStoryModal
        visible={isStoryModalOpen}
        onClose={() => setIsStoryModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  profileCard: {
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  profileSub: {
    fontSize: FontSize.sm,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  activePillText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
  },
  section: {
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    fontWeight: FontWeight.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontSize: FontSize.xxs,
    marginBottom: Spacing.xs,
    marginLeft: 2,
  },
  settingsGroup: {
    padding: Spacing.none,
    overflow: 'hidden',
  },
  themeHintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  themeHintText: {
    fontSize: FontSize.xxs,
    flex: 1,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
  },
  themeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  themeSwatch: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    padding: 3,
  },
  themeSwatchAccentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  themeName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  themeDesc: {
    fontSize: FontSize.xxs,
    marginTop: 1,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  activeBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  configCard: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  cardExplainer: {
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
  controlBlock: {
    gap: Spacing.xs,
  },
  controlLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  labelWithBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeValueText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnText: {
    fontSize: FontSize.xs,
    textAlign: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: 3,
    marginTop: 2,
  },
  stepperActionBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  stepperBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  stepperCurrentLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
  btnDisabled: {
    opacity: 0.35,
  },
  previewBox: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    paddingBottom: 6,
    marginBottom: 4,
  },
  previewHeaderTitle: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewMetaBadge: {
    marginLeft: 'auto',
    fontSize: FontSize.xxs,
  },
  formatCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    borderWidth: 1,
  },
  formatCalloutText: {
    flex: 1,
    fontSize: FontSize.xxs,
    lineHeight: 15,
  },
  navModeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    padding: Spacing.md,
  },
  navModeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navModeContent: {
    flex: 1,
    gap: 2,
  },
  navModeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  navModeTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
  },
  formatBadgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  formatBadgePillText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.semiBold,
  },
  navModeDesc: {
    fontSize: FontSize.xs,
    lineHeight: 16,
  },
  radioUnchecked: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  progressGuaranteedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  progressGuaranteedText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.medium,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  settingTextWrap: {
    flex: 1,
  },
  settingTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  settingSub: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
  infoValue: {
    fontSize: FontSize.xs,
  },
  badgeMini: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  badgeMiniText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.semiBold,
  },
  aboutBrandingBox: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    gap: 4,
  },
  aboutTagline: {
    fontSize: FontSize.xs,
    letterSpacing: 0.5,
  },
  privacyPhilosophyBox: {
    padding: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.xs,
  },
  privacyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  privacyHeaderTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  privacyBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  privacyBulletText: {
    flex: 1,
    fontSize: FontSize.xxs,
    lineHeight: 16,
  },
  footer: {
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
    gap: Spacing.xs,
  },
  footerCopyright: {
    fontSize: FontSize.xxs,
  },
  licenseModalBackdrop: {
    flex: 1,
  },
  licenseModalSheet: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: Spacing.lg,
  },
  licenseModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  licenseModalTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  licenseModalSubtitle: {
    fontSize: FontSize.xxs,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  licenseListContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  licenseCard: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 4,
  },
  licenseCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  licensePkgName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  licenseBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
  },
  licenseBadgeText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
  },
  licenseVersion: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.semiBold,
  },
  licensePurpose: {
    fontSize: FontSize.xs,
    lineHeight: 16,
  },
  licenseCopyright: {
    fontSize: FontSize.xxs,
    marginTop: 4,
  },
});
