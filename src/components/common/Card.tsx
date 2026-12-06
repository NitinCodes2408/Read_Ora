import React from 'react';
import {
  View,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Pressable,
} from 'react-native';
import { BorderRadius, Shadows, Spacing } from '@/constants/spacing';
import { useAppTheme } from '@/context/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'goldAccent' | 'outline';
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  style,
  onPress,
  accessibilityLabel,
}) => {
  const { theme } = useAppTheme();

  const variantStyle: ViewStyle =
    variant === 'elevated'
      ? { backgroundColor: theme.bg.surfaceElevated, borderColor: theme.bg.border }
      : variant === 'goldAccent'
      ? { backgroundColor: theme.bg.surface, borderColor: theme.accent.border }
      : variant === 'outline'
      ? { backgroundColor: 'transparent', borderColor: theme.bg.border }
      : { backgroundColor: theme.bg.surface, borderColor: theme.bg.border };

  const cardStyles = [
    styles.base,
    variantStyle,
    variant === 'elevated' && Shadows.card,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          ...cardStyles,
          pressed && styles.pressed,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyles}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
