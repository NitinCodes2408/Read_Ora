import React, { useEffect, useState, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { setHasCompletedOnboarding } from '@/services/preferencesService';
import { useAppTheme } from '@/context/ThemeContext';
import { IntroVideoScreen } from '@/components/common/IntroVideoScreen';

// Session-level flag: persists while JS process is alive (prevents replaying on back nav or tab switch)
let hasPlayedIntroThisSession = false;

export default function Index() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const [showIntro, setShowIntro] = useState(!hasPlayedIntroThisSession);

  const handleFinishIntro = useCallback(() => {
    hasPlayedIntroThisSession = true;
    setShowIntro(false);
    // Mark onboarding completed so slides never appear
    setHasCompletedOnboarding(true).catch(() => {});
    // Open Home screen directly
    router.replace('/(tabs)/home');
  }, [router]);

  useEffect(() => {
    if (hasPlayedIntroThisSession) {
      router.replace('/(tabs)/home');
    }
  }, [router]);

  if (!hasPlayedIntroThisSession && showIntro) {
    return <IntroVideoScreen onFinish={handleFinishIntro} />;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.bg.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <ActivityIndicator size="large" color={theme.accent.primary} />
    </View>
  );
}
