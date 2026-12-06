import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { Header } from '@/components/common/Header';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/common/Button';
import { ReadingStoryModal } from '@/components/story/ReadingStoryModal';
import { ReadingSessionStats } from '@/types';
import { getReadingStats } from '@/services/libraryDatabaseService';
import { useAppTheme } from '@/context/ThemeContext';

export default function InsightsScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [stats, setStats] = useState<ReadingSessionStats>({
    readingStreakDays: 0,
    totalReadingMinutes: 0,
    booksCompletedCount: 0,
    weeklyActivity: [
      { day: 'Mon', minutes: 0, completed: false },
      { day: 'Tue', minutes: 0, completed: false },
      { day: 'Wed', minutes: 0, completed: false },
      { day: 'Thu', minutes: 0, completed: false },
      { day: 'Fri', minutes: 0, completed: false },
      { day: 'Sat', minutes: 0, completed: false },
      { day: 'Sun', minutes: 0, completed: false },
    ],
  });

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      getReadingStats()
        .then((s) => {
          if (isMounted) setStats(s);
        })
        .catch(() => {});
      return () => {
        isMounted = false;
      };
    }, [])
  );

  const hours = Math.floor(stats.totalReadingMinutes / 60);
  const minutes = stats.totalReadingMinutes % 60;
  const timeDisplay = `${hours}h ${minutes}m`;
  const completedDaysCount = stats.weeklyActivity.filter((d) => d.completed).length;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg.background }]}
      edges={['top', 'left', 'right']}
    >
      <Header
        title="Reading Insights"
        subtitle="Offline habit tracking & analytics"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          <Card variant="goldAccent" style={styles.metricCard}>
            <View
              style={[
                styles.metricIconBox,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="flame" size={20} color={theme.accent.primary} />
            </View>
            <Text style={[styles.metricValue, { color: theme.text.primary }]}>
              {stats.readingStreakDays}
            </Text>
            <Text style={[styles.metricLabel, { color: theme.text.tertiary }]}>
              Day Streak
            </Text>
          </Card>

          <Card variant="default" style={styles.metricCard}>
            <View
              style={[
                styles.metricIconBox,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="time-outline" size={20} color={theme.accent.primary} />
            </View>
            <Text style={[styles.metricValue, { color: theme.text.primary }]}>
              {timeDisplay}
            </Text>
            <Text style={[styles.metricLabel, { color: theme.text.tertiary }]}>
              Total Read Time
            </Text>
          </Card>

          <Card variant="default" style={styles.metricCard}>
            <View
              style={[
                styles.metricIconBox,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="checkmark-done" size={20} color={theme.accent.primary} />
            </View>
            <Text style={[styles.metricValue, { color: theme.text.primary }]}>
              {stats.booksCompletedCount}
            </Text>
            <Text style={[styles.metricLabel, { color: theme.text.tertiary }]}>
              Books Completed
            </Text>
          </Card>
        </View>

        {/* Share Reading Status to Story Banner */}
        <Card variant="goldAccent" style={styles.storyBannerCard}>
          <View style={styles.storyBannerRow}>
            <View
              style={[
                styles.storyIconCircle,
                {
                  backgroundColor: theme.accent.glow,
                  borderColor: theme.accent.border,
                },
              ]}
            >
              <Ionicons name="sparkles" size={20} color={theme.accent.primary} />
            </View>
            <View style={styles.storyBannerText}>
              <Text style={[styles.storyBannerTitle, { color: theme.text.primary }]}>
                Share Reading Status Story
              </Text>
              <Text style={[styles.storyBannerSub, { color: theme.text.secondary }]}>
                Generate a story card of your current book, quote, or streak to post on WhatsApp Status & Instagram Story.
              </Text>
            </View>
          </View>
          <Button
            title="Create & Upload Story Card"
            onPress={() => setIsStoryModalOpen(true)}
            variant="primary"
            size="md"
            icon={<Ionicons name="share-social" size={17} color={theme.text.inverse} />}
            style={styles.storyBtn}
          />
        </Card>

        {/* Weekly Habit Tracker */}
        <Card variant="default" style={styles.habitCard}>
          <View style={styles.habitHeader}>
            <Text style={[styles.habitTitle, { color: theme.text.primary }]}>
              This Week&apos;s Activity
            </Text>
            <Text style={[styles.habitSubtitle, { color: theme.text.secondary }]}>
              {completedDaysCount} of 7 days completed
            </Text>
          </View>

          <View style={styles.weekRow}>
            {stats.weeklyActivity.map((item, idx) => (
              <View key={idx} style={styles.dayCol}>
                <View
                  style={[
                    styles.dayRing,
                    {
                      borderColor: item.completed ? theme.accent.primary : theme.bg.border,
                      backgroundColor: item.completed
                        ? theme.accent.glow
                        : theme.bg.surfaceElevated,
                    },
                  ]}
                >
                  {item.completed && (
                    <Ionicons name="checkmark" size={14} color={theme.accent.primary} />
                  )}
                </View>
                <Text
                  style={[
                    styles.dayText,
                    {
                      color: item.completed ? theme.accent.primary : theme.text.tertiary,
                      fontWeight: item.completed ? FontWeight.bold : FontWeight.medium,
                    },
                  ]}
                >
                  {item.day}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Active Reading Progress Card */}
        {stats.currentBook ? (
          <Card variant="goldAccent" style={styles.activeBookCard}>
            <View style={styles.activeBookHeader}>
              <View
                style={[
                  styles.activeBookIcon,
                  {
                    backgroundColor: theme.accent.glow,
                    borderColor: theme.accent.border,
                  },
                ]}
              >
                {stats.currentBook.coverUri ? (
                  <Image
                    source={{ uri: stats.currentBook.coverUri }}
                    style={styles.activeBookCoverImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="book" size={20} color={theme.accent.primary} />
                )}
              </View>
              <View style={styles.activeBookText}>
                <Text style={[styles.activeBookLabel, { color: theme.accent.primary }]}>
                  RECENTLY READ
                </Text>
                <Text
                  style={[styles.activeBookTitle, { color: theme.text.primary }]}
                  numberOfLines={1}
                >
                  {stats.currentBook.title}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/reader/[id]',
                    params: { id: stats.currentBook!.id },
                  })
                }
                style={[styles.resumeBtn, { backgroundColor: theme.accent.primary }]}
              >
                <Text style={[styles.resumeBtnText, { color: theme.text.inverse }]}>
                  Resume
                </Text>
              </Pressable>
            </View>

            <View style={styles.activeBookProgressRow}>
              <View
                style={[
                  styles.activeBookTrack,
                  { backgroundColor: theme.bg.surfaceElevated },
                ]}
              >
                <View
                  style={[
                    styles.activeBookFill,
                    {
                      backgroundColor: theme.accent.primary,
                      width: `${Math.min(
                        100,
                        Math.max(5, stats.currentBook.progressPercent)
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.activeBookPercent, { color: theme.accent.primary }]}>
                {stats.currentBook.progressPercent}%
              </Text>
            </View>
          </Card>
        ) : (
          <Card variant="default" style={styles.emptyCard}>
            <EmptyState
              icon={
                <Ionicons
                  name="analytics-outline"
                  size={34}
                  color={theme.accent.primary}
                />
              }
              title="No Reading Activity Yet"
              description="Open and read any book in your library to start tracking your reading streak, minutes, and pace."
            />
          </Card>
        )}

        {/* Privacy Note */}
        <View
          style={[
            styles.privacyNote,
            {
              backgroundColor: theme.bg.surface,
              borderColor: theme.bg.border,
            },
          ]}
        >
          <Ionicons name="lock-closed-outline" size={14} color={theme.text.tertiary} />
          <Text style={[styles.privacyText, { color: theme.text.tertiary }]}>
            All reading analytics and metrics are processed 100% locally on your device. Never transmitted or sold.
          </Text>
        </View>
      </ScrollView>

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
  metricsGrid: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.sm,
  },
  metricIconBox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  metricValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  metricLabel: {
    fontSize: FontSize.xxs,
    marginTop: 2,
    textAlign: 'center',
  },
  storyBannerCard: {
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  storyBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  storyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBannerText: {
    flex: 1,
  },
  storyBannerTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  storyBannerSub: {
    fontSize: FontSize.xs,
    marginTop: 2,
    lineHeight: 17,
  },
  storyBtn: {
    width: '100%',
  },
  habitCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  habitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.md,
  },
  habitTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
  },
  habitSubtitle: {
    fontSize: FontSize.sm,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCol: {
    alignItems: 'center',
    gap: 6,
  },
  dayRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: FontSize.xxs,
  },
  activeBookCard: {
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  activeBookHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  activeBookIcon: {
    width: 38,
    height: 48,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
    overflow: 'hidden',
  },
  activeBookCoverImage: {
    width: '100%',
    height: '100%',
  },
  activeBookText: {
    flex: 1,
  },
  activeBookLabel: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  activeBookTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semiBold,
    marginTop: 2,
  },
  resumeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  resumeBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  activeBookProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  activeBookTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  activeBookFill: {
    height: '100%',
    borderRadius: 3,
  },
  activeBookPercent: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  emptyCard: {
    padding: Spacing.none,
    marginBottom: Spacing.md,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  privacyText: {
    flex: 1,
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
});
