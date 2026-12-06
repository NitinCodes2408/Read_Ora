import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';
import { getReadingStats } from '@/services/libraryDatabaseService';
import { ReadingSessionStats } from '@/types';
import { Card } from '../common/Card';

export const QuickStatsCard: React.FC = () => {
  const { theme } = useAppTheme();
  const [stats, setStats] = useState<ReadingSessionStats | null>(null);

  useEffect(() => {
    let isMounted = true;
    getReadingStats()
      .then((data) => {
        if (isMounted) setStats(data);
      })
      .catch(() => {
        // preserve null
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const streakDays = stats?.readingStreakDays ?? 0;
  const weeklyActivity = stats?.weeklyActivity ?? [
    { day: 'Mon', minutes: 0, completed: false },
    { day: 'Tue', minutes: 0, completed: false },
    { day: 'Wed', minutes: 0, completed: false },
    { day: 'Thu', minutes: 0, completed: false },
    { day: 'Fri', minutes: 0, completed: false },
    { day: 'Sat', minutes: 0, completed: false },
    { day: 'Sun', minutes: 0, completed: false },
  ];

  return (
    <Card variant="goldAccent" style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconWithLabel}>
          <View
            style={[
              styles.fireIcon,
              {
                backgroundColor: theme.accent.glow,
                borderColor: theme.accent.border,
              },
            ]}
          >
            <Ionicons name="flame" size={18} color={theme.accent.primary} />
          </View>
          <View>
            <Text style={[styles.streakTitle, { color: theme.text.primary }]}>
              Daily Reading Habit
            </Text>
            <Text style={[styles.streakSub, { color: theme.text.secondary }]}>
              Goal: 30 mins / day
            </Text>
          </View>
        </View>

        <View style={styles.streakBadge}>
          <Text style={[styles.streakCount, { color: theme.accent.primary }]}>
            {streakDays}
          </Text>
          <Text style={[styles.streakUnit, { color: theme.text.tertiary }]}>Days</Text>
        </View>
      </View>

      <View style={[styles.daysRow, { borderColor: theme.bg.border }]}>
        {weeklyActivity.map((item, index) => (
          <View key={index} style={styles.dayColumn}>
            <View
              style={[
                styles.dayDot,
                {
                  backgroundColor: item.completed
                    ? theme.accent.primary
                    : theme.bg.surfaceHighlight,
                  borderColor: item.completed
                    ? theme.accent.border
                    : theme.bg.border,
                },
              ]}
            />
            <Text
              style={[
                styles.dayLabel,
                {
                  color: item.completed ? theme.accent.primary : theme.text.tertiary,
                  fontWeight: item.completed ? FontWeight.bold : FontWeight.medium,
                },
              ]}
            >
              {item.day.charAt(0)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.progressFootnote}>
        <Ionicons name="sparkles-outline" size={14} color={theme.accent.primary} />
        <Text style={[styles.footnoteText, { color: theme.text.secondary }]}>
          {streakDays > 0
            ? `You're on a ${streakDays}-day reading streak! Keep reading today.`
            : 'Read 10 minutes today to ignite your reading streak!'}
        </Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  iconWithLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  fireIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semiBold,
    lineHeight: 20,
  },
  streakSub: {
    fontSize: FontSize.sm,
    lineHeight: 18,
  },
  streakBadge: {
    alignItems: 'flex-end',
  },
  streakCount: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    lineHeight: 26,
  },
  streakUnit: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.medium,
    textTransform: 'uppercase',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  dayColumn: {
    alignItems: 'center',
    gap: 6,
  },
  dayDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  dayLabel: {
    fontSize: FontSize.xxs,
  },
  progressFootnote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  footnoteText: {
    fontSize: FontSize.xs,
    flex: 1,
  },
});
