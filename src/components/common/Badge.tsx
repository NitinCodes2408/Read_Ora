import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';

interface BadgeProps {
  label: string;
  variant?: 'gold' | 'surface' | 'outline' | 'neutral';
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'surface',
  selected = false,
  onPress,
  icon,
  style,
  textStyle,
}) => {
  const { theme } = useAppTheme();

  const variantBoxStyle: ViewStyle = selected
    ? { backgroundColor: theme.accent.primary, borderColor: theme.accent.primary }
    : variant === 'gold'
    ? { backgroundColor: theme.accent.glow, borderColor: theme.accent.border }
    : variant === 'outline'
    ? { backgroundColor: 'transparent', borderColor: theme.bg.border }
    : variant === 'neutral'
    ? { backgroundColor: theme.bg.surfaceHighlight, borderColor: 'transparent' }
    : { backgroundColor: theme.bg.surfaceElevated, borderColor: theme.bg.border };

  const variantTxtStyle: TextStyle = selected
    ? { color: theme.text.inverse, fontWeight: FontWeight.bold }
    : variant === 'gold'
    ? { color: theme.accent.primary, fontWeight: FontWeight.semiBold }
    : variant === 'neutral'
    ? { color: theme.text.tertiary }
    : { color: theme.text.secondary };

  const content = (
    <View style={[styles.base, variantBoxStyle, style]}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={[styles.text, variantTxtStyle, textStyle]}>{label}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  iconContainer: {
    marginRight: 6,
  },
  pressed: {
    opacity: 0.8,
  },
  text: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
});
