import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Droplets,
  User,
  Ruler,
  Weight,
  Calendar,
  Activity,
  ChevronRight,
  ChevronLeft,
  Check,
} from 'lucide-react-native';

import { AppSizes } from '../../core/theme';
import { useColors } from '../../core/theme/useColors';
import { UserProfile } from '../../data/models';
import { useUserStore } from '../../stores/userStore';
import { useChallengeStore } from '../../stores/challengeStore';
import {
  calculatePersonalizedHydration,
  getActivityLabel,
  getActivityDescription,
  formatMlToLiters,
} from '../../core/utils/hydrationCalculator';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
type Gender = 'male' | 'female' | 'other';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const colors = useColors();
  const [currentStep, setCurrentStep] = useState(0);
  const [name, setName] = useState('');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('70');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState<Gender>('other');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');

  const updateProfile = useUserStore((s) => s.updateProfile);
  const completeOnboarding = useUserStore((s) => s.completeOnboarding);
  const setGoal = useUserStore((s) => s.setGoal);
  const challenges = useChallengeStore((s) => s.challenges);

  // Animations
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const steps = getSteps();

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: currentStep / (steps.length - 1),
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep, steps.length]);

  const animateTransition = (direction: 'forward' | 'backward', callback: () => void) => {
    const slideDirection = direction === 'forward' ? -30 : 30;

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: slideDirection,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback();
      slideAnim.setValue(direction === 'forward' ? 30 : -30);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 20,
          stiffness: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep < steps.length - 1) {
      animateTransition('forward', () => setCurrentStep(currentStep + 1));
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep > 0) {
      animateTransition('backward', () => setCurrentStep(currentStep - 1));
    }
  };

  const handleComplete = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const profile: UserProfile = {
      name: name || 'User',
      height: parseInt(height) || 170,
      weight: parseInt(weight) || 70,
      age: parseInt(age) || 25,
      gender,
      activityLevel,
    };

    const hydration = calculatePersonalizedHydration(profile);

    await updateProfile(profile);

    const hydrationChallenge = challenges.find((c) => c.typeId === 'hydration');
    if (hydrationChallenge) {
      await setGoal(hydrationChallenge.id, hydration.dailyGoalMl);
    }

    await completeOnboarding();
    onComplete();
  };

  const getCurrentProfile = (): UserProfile => ({
    name: name || 'User',
    height: parseInt(height) || 170,
    weight: parseInt(weight) || 70,
    age: parseInt(age) || 25,
    gender,
    activityLevel,
  });

  function getSteps() {
    return [
      // Welcome Step
      {
        id: 'welcome',
        render: () => (
          <View style={styles.stepContent}>
            <View style={styles.iconContainer}>
              <Droplets size={48} color={colors.accent} />
            </View>
            <Text style={styles.welcomeTitle}>Welcome to Hydrate</Text>
            <Text style={styles.welcomeSubtitle}>
              Let's create your personalized hydration plan
            </Text>
            <View style={styles.featureList}>
              <FeatureItem text="Personalized daily goals based on your profile" />
              <FeatureItem text="Track your hydration throughout the day" />
              <FeatureItem text="Compete with friends and stay motivated" />
            </View>
          </View>
        ),
      },
      // Name Step
      {
        id: 'name',
        render: () => (
          <View style={styles.stepContent}>
            <View style={[styles.iconContainer, { backgroundColor: colors.successMuted }]}>
              <User size={40} color={colors.success} />
            </View>
            <Text style={styles.stepTitle}>What's your name?</Text>
            <Text style={styles.stepSubtitle}>We'll use this to personalize your experience</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={colors.textTertiary}
              autoFocus
              autoCapitalize="words"
            />
          </View>
        ),
      },
      // Gender Step
      {
        id: 'gender',
        render: () => (
          <View style={styles.stepContent}>
            <View style={[styles.iconContainer, { backgroundColor: colors.infoMuted }]}>
              <User size={40} color={colors.info} />
            </View>
            <Text style={styles.stepTitle}>Your gender</Text>
            <Text style={styles.stepSubtitle}>
              Hydration needs differ slightly between genders
            </Text>
            <View style={styles.optionRow}>
              {(['male', 'female', 'other'] as Gender[]).map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.optionCard, gender === g && styles.optionCardSelected]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setGender(g);
                  }}
                >
                  {gender === g && (
                    <View style={styles.checkBadge}>
                      <Check size={12} color="#FFFFFF" />
                    </View>
                  )}
                  <Text style={[styles.optionText, gender === g && styles.optionTextSelected]}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ),
      },
      // Body Metrics Step
      {
        id: 'metrics',
        render: () => (
          <View style={styles.stepContent}>
            <View style={[styles.iconContainer, { backgroundColor: colors.warningMuted }]}>
              <Ruler size={40} color={colors.warning} />
            </View>
            <Text style={styles.stepTitle}>Body metrics</Text>
            <Text style={styles.stepSubtitle}>
              Your water needs are calculated based on your body
            </Text>
            <View style={styles.metricsCard}>
              <View style={styles.metricRow}>
                <View style={styles.metricInfo}>
                  <Ruler size={20} color={colors.textSecondary} />
                  <Text style={styles.metricLabel}>Height</Text>
                </View>
                <View style={styles.metricInputContainer}>
                  <TextInput
                    style={styles.metricInput}
                    value={height}
                    onChangeText={setHeight}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                  <Text style={styles.metricUnit}>cm</Text>
                </View>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricRow}>
                <View style={styles.metricInfo}>
                  <Weight size={20} color={colors.textSecondary} />
                  <Text style={styles.metricLabel}>Weight</Text>
                </View>
                <View style={styles.metricInputContainer}>
                  <TextInput
                    style={styles.metricInput}
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                  <Text style={styles.metricUnit}>kg</Text>
                </View>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricRow}>
                <View style={styles.metricInfo}>
                  <Calendar size={20} color={colors.textSecondary} />
                  <Text style={styles.metricLabel}>Age</Text>
                </View>
                <View style={styles.metricInputContainer}>
                  <TextInput
                    style={styles.metricInput}
                    value={age}
                    onChangeText={setAge}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                  <Text style={styles.metricUnit}>years</Text>
                </View>
              </View>
            </View>
          </View>
        ),
      },
      // Activity Level Step
      {
        id: 'activity',
        render: () => (
          <View style={styles.stepContent}>
            <View style={[styles.iconContainer, { backgroundColor: colors.errorMuted }]}>
              <Activity size={40} color={colors.error} />
            </View>
            <Text style={styles.stepTitle}>Activity level</Text>
            <Text style={styles.stepSubtitle}>
              More activity means more water loss through sweat
            </Text>
            <ScrollView style={styles.activityList} showsVerticalScrollIndicator={false}>
              {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as ActivityLevel[]).map(
                (level) => (
                  <TouchableOpacity
                    key={level}
                    style={[styles.activityCard, activityLevel === level && styles.activityCardSelected]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setActivityLevel(level);
                    }}
                  >
                    <View style={styles.activityInfo}>
                      <Text style={[styles.activityLabel, activityLevel === level && styles.activityLabelSelected]}>
                        {getActivityLabel(level)}
                      </Text>
                      <Text style={styles.activityDescription}>
                        {getActivityDescription(level)}
                      </Text>
                    </View>
                    {activityLevel === level && (
                      <View style={styles.activityCheck}>
                        <Check size={20} color={colors.accent} />
                      </View>
                    )}
                  </TouchableOpacity>
                )
              )}
            </ScrollView>
          </View>
        ),
      },
      // Results Step
      {
        id: 'results',
        render: () => {
          const hydration = calculatePersonalizedHydration(getCurrentProfile());
          return (
            <View style={styles.stepContent}>
              <View style={[styles.iconContainer, { backgroundColor: colors.accentMuted }]}>
                <Droplets size={40} color={colors.accent} />
              </View>
              <Text style={styles.stepTitle}>Your daily goal</Text>
              <Text style={styles.stepSubtitle}>Based on your profile</Text>

              <View style={styles.resultCard}>
                <Text style={styles.resultValue}>{hydration.dailyGoalMl}</Text>
                <Text style={styles.resultUnit}>ml per day</Text>
                <Text style={styles.resultLiters}>{formatMlToLiters(hydration.dailyGoalMl)}</Text>

                <View style={styles.resultDivider} />

                <View style={styles.breakdownSection}>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Base hydration</Text>
                    <Text style={styles.breakdownValue}>{hydration.baselineGoal} ml</Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Activity bonus</Text>
                    <Text style={[styles.breakdownValue, styles.breakdownPositive]}>
                      +{hydration.activityBonus} ml
                    </Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Hourly target</Text>
                    <Text style={styles.breakdownValue}>~{hydration.hourlyTarget} ml</Text>
                  </View>
                </View>
              </View>

              <View style={styles.tipCard}>
                <Text style={styles.tipText}>{hydration.insights[0]}</Text>
              </View>
            </View>
          );
        },
      },
    ];
  }

  function FeatureItem({ text }: { text: string }) {
    return (
      <View style={styles.featureItem}>
        <View style={styles.featureCheck}>
          <Check size={14} color={colors.accent} />
        </View>
        <Text style={styles.featureText}>{text}</Text>
      </View>
    );
  }

  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {currentStep + 1} of {steps.length}
          </Text>
        </View>

        {/* Content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {currentStepData.render()}
        </Animated.View>

        {/* Navigation buttons */}
        <View style={styles.navigation}>
          {!isFirstStep ? (
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <ChevronLeft size={20} color={colors.textSecondary} />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.backButtonPlaceholder} />
          )}

          <TouchableOpacity
            style={[styles.nextButton, isLastStep && styles.completeButton]}
            onPress={isLastStep ? handleComplete : handleNext}
          >
            <Text style={styles.nextButtonText}>
              {isLastStep ? 'Get Started' : 'Continue'}
            </Text>
            <ChevronRight size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof import('../../core/theme/useColors').useColors>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.backgroundSecondary,
    },
    keyboardView: {
      flex: 1,
    },
    progressContainer: {
      paddingHorizontal: AppSizes.lg,
      paddingTop: AppSizes.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: AppSizes.md,
    },
    progressTrack: {
      flex: 1,
      height: 4,
      backgroundColor: colors.surfaceBorder,
      borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.accent,
      borderRadius: 2,
    },
    progressText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    },
    content: {
      flex: 1,
      paddingHorizontal: AppSizes.lg,
      justifyContent: 'center',
    },
    stepContent: {
      alignItems: 'center',
    },
    iconContainer: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: colors.accentMuted,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: AppSizes.lg,
    },
    welcomeTitle: {
      fontSize: AppSizes.fontXxxl,
      fontWeight: '700',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: AppSizes.sm,
    },
    welcomeSubtitle: {
      fontSize: AppSizes.fontLg,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: AppSizes.xl,
    },
    featureList: {
      alignSelf: 'stretch',
      gap: AppSizes.sm,
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      paddingVertical: AppSizes.md,
      paddingHorizontal: AppSizes.md,
      borderRadius: AppSizes.radiusMd,
      gap: AppSizes.md,
    },
    featureCheck: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.accentMuted,
      justifyContent: 'center',
      alignItems: 'center',
    },
    featureText: {
      flex: 1,
      fontSize: AppSizes.fontMd,
      color: colors.textPrimary,
    },
    stepTitle: {
      fontSize: AppSizes.fontXxl,
      fontWeight: '700',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: AppSizes.sm,
    },
    stepSubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: AppSizes.xl,
    },
    input: {
      width: '100%',
      height: 50,
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusMd,
      paddingHorizontal: AppSizes.lg,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      textAlign: 'center',
    },
    optionRow: {
      flexDirection: 'row',
      gap: AppSizes.sm,
    },
    optionCard: {
      flex: 1,
      paddingVertical: AppSizes.lg,
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusMd,
      alignItems: 'center',
      position: 'relative',
    },
    optionCardSelected: {
      backgroundColor: colors.accentMuted,
    },
    optionText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    optionTextSelected: {
      color: colors.accent,
      fontWeight: '600',
    },
    checkBadge: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
    },
    metricsCard: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      overflow: 'hidden',
    },
    metricRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: AppSizes.md,
      paddingHorizontal: AppSizes.lg,
    },
    metricInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: AppSizes.sm,
    },
    metricLabel: {
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
    },
    metricInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: AppSizes.xs,
    },
    metricInput: {
      fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: colors.accent,
      textAlign: 'right',
      minWidth: 50,
    },
    metricUnit: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    },
    metricDivider: {
      height: 1,
      backgroundColor: colors.surfaceBorder,
      marginLeft: AppSizes.xxxl,
    },
    activityList: {
      width: '100%',
      maxHeight: 300,
    },
    activityCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
      marginBottom: AppSizes.sm,
    },
    activityCardSelected: {
      backgroundColor: colors.accentMuted,
    },
    activityInfo: {
      flex: 1,
    },
    activityLabel: {
      fontSize: AppSizes.fontLg,
      fontWeight: '500',
      color: colors.textPrimary,
      marginBottom: 2,
    },
    activityLabelSelected: {
      color: colors.accent,
      fontWeight: '600',
    },
    activityDescription: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    },
    activityCheck: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
    },
    resultCard: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      padding: AppSizes.xl,
      alignItems: 'center',
      marginBottom: AppSizes.md,
    },
    resultValue: {
      fontSize: 56,
      fontWeight: '700',
      color: colors.accent,
    },
    resultUnit: {
      fontSize: AppSizes.fontLg,
      color: colors.textSecondary,
      marginTop: AppSizes.xs,
    },
    resultLiters: {
      fontSize: AppSizes.fontMd,
      color: colors.textTertiary,
      marginTop: AppSizes.xs,
    },
    resultDivider: {
      width: '100%',
      height: 1,
      backgroundColor: colors.surfaceBorder,
      marginVertical: AppSizes.lg,
    },
    breakdownSection: {
      width: '100%',
    },
    breakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: AppSizes.sm,
    },
    breakdownLabel: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    },
    breakdownValue: {
      fontSize: AppSizes.fontMd,
      color: colors.textPrimary,
      fontWeight: '500',
    },
    breakdownPositive: {
      color: colors.success,
    },
    tipCard: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
    },
    tipText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
    },
    navigation: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: AppSizes.lg,
      paddingBottom: AppSizes.lg,
      paddingTop: AppSizes.md,
      gap: AppSizes.md,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: AppSizes.sm,
    },
    backButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    },
    backButtonPlaceholder: {
      width: 80,
    },
    nextButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: AppSizes.xs,
      backgroundColor: colors.accent,
      paddingVertical: AppSizes.md,
      borderRadius: AppSizes.radiusMd,
    },
    completeButton: {
      backgroundColor: colors.success,
    },
    nextButtonText: {
      fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });
