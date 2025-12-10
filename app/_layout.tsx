import React, { useEffect, useState, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform, DynamicColorIOS } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NativeTabs, Icon, Label } from 'expo-router/unstable-native-tabs';
import { LightColors, DarkColors } from '../src/core/theme';
import { initDatabase } from '../src/data/database';
import { useUserStore } from '../src/stores/userStore';
import { useChallengeStore } from '../src/stores/challengeStore';
import { useEntryStore } from '../src/stores/entryStore';
import { useGroupStore } from '../src/stores/groupStore';
import { useBottleStore } from '../src/stores/bottleStore';
import { useThemeStore } from '../src/stores/themeStore';
import { OnboardingScreen } from '../src/screens/onboarding/OnboardingScreen';

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const initialize = useUserStore((s) => s.initialize);
  const needsOnboarding = useUserStore((s) => s.needsOnboarding);
  const loadChallenges = useChallengeStore((s) => s.loadChallenges);
  const loadDailyProgress = useChallengeStore((s) => s.loadDailyProgress);
  const loadRecentEntries = useEntryStore((s) => s.loadRecentEntries);
  const loadTodayEntries = useEntryStore((s) => s.loadTodayEntries);
  const loadGroups = useGroupStore((s) => s.loadGroups);
  const loadBottleSettings = useBottleStore((s) => s.loadSettings);
  const colorScheme = useThemeStore((s) => s.colorScheme);

  const colors = colorScheme === 'dark' ? DarkColors : LightColors;
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    async function init() {
      try {
        // Initialize database first
        await initDatabase();
        
        // Initialize user (creates default user if needed)
        await initialize();
        
        // Load all data
        await Promise.all([
          loadChallenges(),
          loadBottleSettings(),
        ]);
        
        await Promise.all([
          loadDailyProgress(),
          loadRecentEntries(),
          loadTodayEntries(),
          loadGroups(),
        ]);
        
        setIsReady(true);
      } catch (error) {
        console.error('Error initializing app:', error);
        setIsReady(true); // Still show app even if initialization fails
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (isReady) {
      setShowOnboarding(needsOnboarding);
    }
  }, [isReady, needsOnboarding]);

  const handleOnboardingComplete = useCallback(async () => {
    await loadDailyProgress();
    setShowOnboarding(false);
  }, [loadDailyProgress]);

  if (!isReady) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <View style={[styles.loadingContainer, { backgroundColor: colors.backgroundSecondary }]}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  if (showOnboarding) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <OnboardingScreen onComplete={handleOnboardingComplete} />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  // Use iOS system colors for native look
  const tintColor = Platform.OS === 'ios' 
    ? DynamicColorIOS({ dark: '#0A84FF', light: '#007AFF' })
    : colors.accent;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <NativeTabs
          tintColor={tintColor}
          minimizeBehavior="onScrollDown"
        >
          <NativeTabs.Trigger name="index">
            <Icon sf={{ default: 'house', selected: 'house.fill' }} />
            <Label>Home</Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="log">
            <Icon sf={{ default: 'plus.circle', selected: 'plus.circle.fill' }} />
            <Label>Log</Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="compete">
            <Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} />
            <Label>Compete</Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="settings">
            <Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
            <Label>Settings</Label>
          </NativeTabs.Trigger>
        </NativeTabs>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
