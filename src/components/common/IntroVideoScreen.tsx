import React, { useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, StatusBar, Platform, Image, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface IntroVideoScreenProps {
  onFinish: () => void;
}

const emblemSource = require('../../../assets/brand/ereader-emblem.png');

export const IntroVideoScreen: React.FC<IntroVideoScreenProps> = ({ onFinish }) => {
  const hasFinishedRef = useRef(false);

  const safeFinish = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    onFinish();
  }, [onFinish]);

  // Orchestrated 5-second luxury eReader intro animation shared values
  const screenOpacity = useSharedValue(1);
  const glowScale = useSharedValue(0.45);
  const glowOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.6);
  const ringOpacity = useSharedValue(0);

  const emblemOpacity = useSharedValue(0);
  const emblemScale = useSharedValue(0.72);
  const emblemFloatY = useSharedValue(18);

  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(18);

  const ruleWidth = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslateY = useSharedValue(12);

  const badgeOpacity = useSharedValue(0);

  useEffect(() => {
    // 1. Ambient midnight-gold glow bloom
    glowOpacity.value = withTiming(0.95, { duration: 950, easing: Easing.out(Easing.cubic) });
    glowScale.value = withSequence(
      withTiming(1.1, { duration: 1300, easing: Easing.out(Easing.cubic) }),
      withRepeat(
        withSequence(
          withTiming(1.18, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.04, { duration: 1500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // Subtle expanding halo ring
    ringOpacity.value = withDelay(
      250,
      withSequence(
        withTiming(0.55, { duration: 700, easing: Easing.out(Easing.quad) }),
        withTiming(0.18, { duration: 1800, easing: Easing.inOut(Easing.quad) })
      )
    );
    ringScale.value = withDelay(
      250,
      withTiming(1.45, { duration: 2200, easing: Easing.out(Easing.cubic) })
    );

    // 2. eReader Golden "e" Open-Book Emblem entrance + subtle float
    emblemOpacity.value = withDelay(180, withTiming(1, { duration: 750 }));
    emblemScale.value = withDelay(
      180,
      withSpring(1, { damping: 14, stiffness: 120, mass: 0.9 })
    );
    emblemFloatY.value = withDelay(
      180,
      withSequence(
        withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) }),
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        )
      )
    );

    // 3. "eReader" Wordmark reveal
    titleOpacity.value = withDelay(750, withTiming(1, { duration: 700 }));
    titleTranslateY.value = withDelay(
      750,
      withTiming(0, { duration: 750, easing: Easing.out(Easing.cubic) })
    );

    // 4. Golden spine divider + tagline
    ruleWidth.value = withDelay(
      1250,
      withTiming(140, { duration: 650, easing: Easing.out(Easing.cubic) })
    );
    taglineOpacity.value = withDelay(1450, withTiming(1, { duration: 650 }));
    taglineTranslateY.value = withDelay(
      1450,
      withTiming(0, { duration: 650, easing: Easing.out(Easing.cubic) })
    );

    // 5. Offline Sanctuary pill fade-in
    badgeOpacity.value = withDelay(2000, withTiming(1, { duration: 650 }));

    // 6. Smooth fade-out before entering Home (~4.9s total)
    screenOpacity.value = withDelay(
      4350,
      withTiming(0, { duration: 500, easing: Easing.inOut(Easing.quad) })
    );

    const timer = setTimeout(() => {
      safeFinish();
    }, 4900);

    return () => {
      clearTimeout(timer);
    };
  }, [
    badgeOpacity,
    emblemFloatY,
    emblemOpacity,
    emblemScale,
    glowOpacity,
    glowScale,
    ringOpacity,
    ringScale,
    ruleWidth,
    safeFinish,
    screenOpacity,
    taglineOpacity,
    taglineTranslateY,
    titleOpacity,
    titleTranslateY,
  ]);

  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: emblemOpacity.value,
    transform: [{ translateY: emblemFloatY.value }, { scale: emblemScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const ruleStyle = useAnimatedStyle(() => ({
    width: ruleWidth.value,
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslateY.value }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
  }));

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      <StatusBar hidden={Platform.OS === 'android'} barStyle="light-content" />

      {/* Radial Golden Ambient Glow */}
      <Animated.View style={[styles.ambientGlowOuter, glowStyle]} />
      <Animated.View style={[styles.ambientRing, ringStyle]} />

      {/* Center Brand Lockup */}
      <View style={styles.centerStage}>
        <Animated.View style={[styles.emblemWrap, emblemStyle]}>
          <Image source={emblemSource} style={styles.emblemImage} resizeMode="contain" />
        </Animated.View>

        <Animated.View style={titleStyle}>
          <Text style={styles.brandWordmark}>
            <Text style={styles.brandAccent}>e</Text>
            <Text style={styles.brandPrimary}>Reader</Text>
          </Text>
        </Animated.View>

        <Animated.View style={[styles.goldDivider, ruleStyle]} />

        <Animated.View style={taglineStyle}>
          <Text style={styles.taglineText}>Your Books. Your World.</Text>
        </Animated.View>

        <Animated.View style={[styles.sanctuaryPill, badgeStyle]}>
          <View style={styles.sanctuaryDot} />
          <Text style={styles.sanctuaryText}>PURE OFFLINE • FOCUS SANCTUARY</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0E14',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  ambientGlowOuter: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(229, 186, 88, 0.12)',
    shadowColor: '#E5BA58',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 60,
  },
  ambientRing: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 186, 88, 0.35)',
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emblemWrap: {
    width: 170,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emblemImage: {
    width: 164,
    height: 164,
  },
  brandWordmark: {
    fontSize: 44,
    fontWeight: '700',
    fontFamily: 'Georgia',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  brandAccent: {
    color: '#E5BA58',
  },
  brandPrimary: {
    color: '#F4F6FA',
  },
  goldDivider: {
    height: 2,
    borderRadius: 1,
    backgroundColor: '#E5BA58',
    marginTop: 12,
    marginBottom: 12,
    opacity: 0.85,
  },
  taglineText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#B8C2D6',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  sanctuaryPill: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(229, 186, 88, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(229, 186, 88, 0.28)',
  },
  sanctuaryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5BA58',
  },
  sanctuaryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E5BA58',
    letterSpacing: 1.4,
  },
});
