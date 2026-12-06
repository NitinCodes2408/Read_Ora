import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';

interface GreetingCardProps {
  style?: StyleProp<ViewStyle>;
}

export const GreetingCard: React.FC<GreetingCardProps> = ({ style }) => {
  const { theme } = useAppTheme();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.textColumn}>
        <View style={styles.greetingRow}>
          <Text style={[styles.greetingText, { color: theme.text.primary }]}>
            {getGreeting()},
          </Text>
          <Text style={[styles.readerText, { color: theme.accent.primary }]}> Reader</Text>
        </View>
        <Text style={[styles.tagline, { color: theme.text.secondary }]}>
          Your pure offline reading sanctum awaits.
        </Text>
      </View>
      <View
        style={[
          styles.badgeContainer,
          {
            backgroundColor: theme.bg.surfaceElevated,
            borderColor: theme.bg.border,
          },
        ]}
      >
        <Ionicons
          name={theme.isDark ? 'moon-outline' : 'sunny-outline'}
          size={15}
          color={theme.accent.primary}
        />
        <Text style={[styles.badgeText, { color: theme.accent.primary }]}>Offline</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: Spacing.xs,
  },
  textColumn: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  greetingText: {
    fontSize: FontSize.xxl,
    lineHeight: 30,
    letterSpacing: -0.2,
    fontWeight: FontWeight.bold,
  },
  readerText: {
    fontSize: FontSize.xxl,
    lineHeight: 30,
    letterSpacing: -0.2,
    fontWeight: FontWeight.bold,
  },
  tagline: {
    fontSize: FontSize.sm,
    lineHeight: 18,
    marginTop: 2,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    gap: 5,
  },
  badgeText: {
    fontSize: FontSize.xxs,
    fontWeight: FontWeight.semiBold,
    letterSpacing: 0.3,
  },
});
