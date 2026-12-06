import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, Platform, BackHandler, Alert } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as Updates from 'expo-updates';
import { LibraryProvider } from '@/context/LibraryContext';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';

// Prevent splash screen from auto-hiding until ready
SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore */
});

function RootNavigator() {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.rootContainer, { backgroundColor: theme.bg.background }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg.background },
          animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="reader/[id]"
          options={{ presentation: 'fullScreenModal', headerShown: false }}
        />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Hide splash screen once root is ready
    SplashScreen.hideAsync().catch(() => {
      /* ignore */
    });

    // Silently check for EAS OTA updates when online in standalone builds
    if (!__DEV__ && Updates.isEnabled && Platform.OS !== 'web') {
      (async () => {
        try {
          const result = await Updates.checkForUpdateAsync();
          if (result.isAvailable) {
            const fetched = await Updates.fetchUpdateAsync();
            if (fetched.isNew) {
              Alert.alert(
                'Update Ready',
                'A new eReader update has been downloaded. Restart now to apply it?',
                [
                  { text: 'Later', style: 'cancel' },
                  {
                    text: 'Restart Now',
                    onPress: () => {
                      Updates.reloadAsync().catch(() => {});
                    },
                  },
                ]
              );
            }
          }
        } catch {
          // Offline or rate-limited — continue launching offline instantaneously
        }
      })();
    }

    if (Platform.OS === 'android') {
      const backAction = () => {
        // Standard Android back navigation
        return false;
      };
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );
      return () => backHandler.remove();
    }
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LibraryProvider>
          <RootNavigator />
        </LibraryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
});
