import React from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle, Text } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';

interface EReaderLogoProps {
  variant?: 'dark' | 'transparent';
  width?: number;
  showTagline?: boolean;
  style?: StyleProp<ViewStyle>;
  forceDarkSurface?: boolean;
}

// Aspect ratio of the official eReader logo is 278 / 78 ≈ 3.56
const LOGO_ASPECT_RATIO = 278 / 78;

export const EReaderLogo: React.FC<EReaderLogoProps> = ({
  variant = 'transparent',
  width = 200,
  showTagline = true,
  style,
  forceDarkSurface = false,
}) => {
  const { theme } = useAppTheme();
  const height = width / LOGO_ASPECT_RATIO;

  const useDarkArtwork = forceDarkSurface || theme.isDark;

  if (!useDarkArtwork) {
    const iconSize = Math.max(28, Math.round(height * 0.72));
    const titleFontSize = Math.max(17, Math.round(width * 0.115));
    const taglineFontSize = Math.max(8, Math.round(width * 0.048));

    return (
      <View
        style={[styles.lightContainer, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="eReader logo — Your Books. Your World."
      >
        <Image
          source={require('../../../assets/images/icon.png')}
          style={[
            styles.lightEmblem,
            { width: iconSize, height: iconSize, borderRadius: Math.round(iconSize * 0.24) },
          ]}
          resizeMode="cover"
        />
        <View style={styles.lightTextCol}>
          <Text style={[styles.lightBrandText, { fontSize: titleFontSize }]}>
            <Text style={{ color: theme.accent.primary }}>e</Text>
            <Text style={{ color: theme.text.primary }}>Reader</Text>
          </Text>
          {showTagline ? (
            <Text
              style={[
                styles.lightTaglineText,
                { fontSize: taglineFontSize, color: theme.text.secondary },
              ]}
              numberOfLines={1}
            >
              Your Books. Your World.
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  const logoSource =
    variant === 'transparent'
      ? require('../../../assets/brand/ereader-logo-transparent.png')
      : require('../../../assets/brand/ereader-logo.png');

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="eReader logo — Your Books. Your World."
    >
      <Image
        source={logoSource}
        style={{ width, height }}
        resizeMode="contain"
      />
      {!showTagline && (
        <Text style={styles.srOnly}>eReader</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  srOnly: {
    display: 'none',
  },
  lightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lightEmblem: {
    borderWidth: 1,
    borderColor: 'rgba(179, 125, 30, 0.35)',
  },
  lightTextCol: {
    justifyContent: 'center',
  },
  lightBrandText: {
    fontWeight: '800',
    letterSpacing: 0.3,
    fontFamily: 'Georgia',
  },
  lightTaglineText: {
    fontWeight: '500',
    letterSpacing: 0.4,
    marginTop: 1,
  },
});

