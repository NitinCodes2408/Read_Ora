import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import { ButtonSize, Shadows, Spacing } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSizeKey = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSizeKey;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const { theme } = useAppTheme();
  const sizeConfig = ButtonSize[size];

  const variantContainerStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: theme.accent.primary }
      : variant === 'secondary'
      ? {
          backgroundColor: theme.bg.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.bg.border,
        }
      : variant === 'outline'
      ? {
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: theme.accent.primary,
        }
      : { backgroundColor: 'transparent' };

  const variantTextStyle: TextStyle =
    variant === 'primary'
      ? { color: theme.text.inverse, fontWeight: FontWeight.bold }
      : variant === 'secondary'
      ? { color: theme.text.primary }
      : variant === 'outline'
      ? { color: theme.accent.primary, fontWeight: FontWeight.semiBold }
      : { color: theme.text.secondary };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height: sizeConfig.height,
          paddingHorizontal: sizeConfig.paddingHorizontal,
          borderRadius: sizeConfig.borderRadius,
        },
        variantContainerStyle,
        variant === 'primary' && Shadows.goldGlow,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? theme.text.inverse : theme.accent.primary}
        />
      ) : (
        <View style={styles.contentRow}>
          {icon && iconPosition === 'left' && (
            <View style={styles.leftIconContainer}>{icon}</View>
          )}
          <Text
            style={[
              styles.textBase,
              variantTextStyle,
              size === 'sm' && styles.textSm,
              size === 'lg' && styles.textLg,
              disabled && { color: theme.text.disabled },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' && (
            <View style={styles.rightIconContainer}>{icon}</View>
          )}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftIconContainer: {
    marginRight: Spacing.xs,
  },
  rightIconContainer: {
    marginLeft: Spacing.xs,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.5,
    elevation: 0,
    shadowOpacity: 0,
  },
  textBase: {
    fontWeight: FontWeight.semiBold,
    fontSize: FontSize.base,
    letterSpacing: 0.2,
  },
  textSm: {
    fontSize: FontSize.sm,
  },
  textLg: {
    fontSize: FontSize.lg,
  },
});
