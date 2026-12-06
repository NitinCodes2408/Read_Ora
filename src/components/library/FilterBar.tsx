import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '@/constants/spacing';
import { useAppTheme } from '@/context/ThemeContext';

export type FilterType = 'ALL' | 'PDF' | 'EPUB' | 'TXT';

interface FilterBarProps {
  selectedFilter: FilterType;
  onSelectFilter: (filter: FilterType) => void;
  onSortPress?: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  selectedFilter,
  onSelectFilter,
  onSortPress,
}) => {
  const { theme } = useAppTheme();

  const filters: { key: FilterType; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'PDF', label: 'PDF' },
    { key: 'EPUB', label: 'EPUB' },
    { key: 'TXT', label: 'TXT' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filters.map((item) => {
          const isSelected = selectedFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectFilter(item.key)}
              accessibilityRole="button"
              accessibilityLabel={`Filter by ${item.label}`}
              style={({ pressed }) => [
                styles.pill,
                isSelected
                  ? { backgroundColor: theme.accent.primary }
                  : {
                      backgroundColor: theme.bg.surfaceElevated,
                      borderWidth: 1,
                      borderColor: theme.bg.border,
                    },
                pressed && styles.pillPressed,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  isSelected
                    ? { color: theme.text.inverse, fontWeight: '700' }
                    : { color: theme.text.secondary, fontWeight: '500' },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {onSortPress && (
        <Pressable
          onPress={onSortPress}
          accessibilityRole="button"
          accessibilityLabel="Sort books"
          style={({ pressed }) => [
            styles.sortButton,
            {
              backgroundColor: theme.bg.surfaceElevated,
              borderColor: theme.bg.border,
            },
            pressed && styles.sortButtonPressed,
          ]}
        >
          <Ionicons name="filter-outline" size={17} color={theme.text.secondary} />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: Spacing.xs,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillPressed: {
    opacity: 0.8,
  },
  pillText: {
    fontSize: 13,
  },
  sortButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  sortButtonPressed: {
    opacity: 0.7,
  },
});
