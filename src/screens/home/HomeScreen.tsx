import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Droplets, Inbox, Trophy, Crown, ChevronRight, Plus, Target, Clock } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { AppSizes } from '../../core/theme';
import { useColors } from '../../core/theme/useColors';
import { ProgressRing } from '../../components/ProgressRing';
import { useUserStore } from '../../stores/userStore';
import { useChallengeStore } from '../../stores/challengeStore';
import { useEntryStore } from '../../stores/entryStore';
import { useGroupStore } from '../../stores/groupStore';
import { DateUtils } from '../../core/utils/dateUtils';
import { getActivityLabel, formatMlToLiters } from '../../core/utils/hydrationCalculator';

export function HomeScreen() {
  const colors = useColors();
  const navigation = useNavigation();
  const user = useUserStore((s) => s.user);
  const personalizedHydration = useUserStore((s) => s.personalizedHydration);
  const dailyProgress = useChallengeStore((s) => s.dailyProgress);
  const todayEntries = useEntryStore((s) => s.todayEntries);
  const selectedGroup = useGroupStore((s) => s.selectedGroup);
  const leaderboard = useGroupStore((s) => s.leaderboard);
  const loadDailyProgress = useChallengeStore((s) => s.loadDailyProgress);
  const loadTodayEntries = useEntryStore((s) => s.loadTodayEntries);
  const loadLeaderboard = useGroupStore((s) => s.loadLeaderboard);
  const [refreshing, setRefreshing] = React.useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
        toValue: 1,
      duration: 300,
        useNativeDriver: true,
    }).start();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      loadDailyProgress(),
      loadTodayEntries(),
    ]);
    if (dailyProgress.length > 0) {
      await loadLeaderboard(dailyProgress[0].challenge.id);
    }
    setRefreshing(false);
  }, [dailyProgress]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getMotivationalText = () => {
    if (dailyProgress.length === 0) return "Let's start hydrating!";
    const percentage = dailyProgress[0].percentage;
    if (percentage >= 1) return "Amazing! Goal achieved! 🎉";
    if (percentage >= 0.75) return "Almost there! Keep going!";
    if (percentage >= 0.5) return "Halfway there!";
    if (percentage >= 0.25) return "Good start!";
    return "Time to hydrate!";
  };

  const handleProgressTap = () => {
    Haptics.selectionAsync();
    navigation.navigate('log' as never);
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return '#FFD700';
      case 2: return '#C0C0C0';
      case 3: return '#CD7F32';
      default: return colors.textTertiary;
    }
  };

  const progress = dailyProgress.length > 0 ? dailyProgress[0] : null;
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Header */}
          <View style={styles.header}>
          <View>
            <Text style={styles.greetingSubtitle}>{getGreeting()}</Text>
            <Text style={styles.greetingTitle}>{user?.name ?? 'There'}</Text>
          </View>
            <View style={styles.dateBadge}>
            <Text style={styles.dateText}>{DateUtils.formatShortDate(new Date())}</Text>
          </View>
          </View>

          {/* Main Progress Card */}
        {progress && (
            <TouchableOpacity
              style={styles.progressCard}
              onPress={handleProgressTap}
              activeOpacity={0.7}
            >
              <View style={styles.progressCardContent}>
                <View style={styles.progressRingSection}>
                  <ProgressRing
                      progress={progress.percentage}
                    size={100}
                    strokeWidth={8}
                    progressColor={colors.accent}
                    backgroundColor={colors.accentMuted}
                  />
                  <View style={styles.progressTextContainer}>
                        <Text style={styles.progressPercentage}>
                      {Math.round(progress.percentage * 100)}%
                        </Text>
                  </View>
                </View>

                <View style={styles.progressDetails}>
                  <Text style={styles.progressMotivation}>{getMotivationalText()}</Text>
                  
                  <View style={styles.progressStats}>
                    <View style={styles.progressStat}>
                      <Text style={styles.progressStatValue}>{progress.currentAmount}</Text>
                      <Text style={styles.progressStatLabel}>ml today</Text>
                    </View>
                    <View style={styles.progressStatDivider} />
                    <View style={styles.progressStat}>
                      <Text style={styles.progressStatValue}>{progress.dailyGoal}</Text>
                      <Text style={styles.progressStatLabel}>ml goal</Text>
                  </View>
                </View>

                  <View style={styles.logButton}>
                    <Plus size={16} color={colors.accent} />
                    <Text style={styles.logButtonText}>Log water</Text>
                    <ChevronRight size={14} color={colors.textTertiary} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
        )}

          {/* Personalized Insights */}
        {personalizedHydration && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Hydration Plan</Text>
              
              <View style={styles.card}>
                <View style={styles.insightRow}>
                  <View style={styles.insightItem}>
                    <View style={[styles.insightIcon, { backgroundColor: colors.accentMuted }]}>
                      <Target size={18} color={colors.accent} />
                  </View>
                    <Text style={styles.insightValue}>
                    {formatMlToLiters(personalizedHydration.dailyGoalMl)}
                  </Text>
                    <Text style={styles.insightLabel}>Daily Goal</Text>
                </View>

                  <View style={styles.insightItem}>
                    <View style={[styles.insightIcon, { backgroundColor: colors.successMuted }]}>
                      <Clock size={18} color={colors.success} />
                  </View>
                    <Text style={styles.insightValue}>~{personalizedHydration.hourlyTarget}ml</Text>
                    <Text style={styles.insightLabel}>Per Hour</Text>
                </View>

                  <View style={styles.insightItem}>
                    <View style={[styles.insightIcon, { backgroundColor: colors.warningMuted }]}>
                      <Droplets size={18} color={colors.warning} />
                  </View>
                    <Text style={styles.insightValue}>
                    {user?.activityLevel ? getActivityLabel(user.activityLevel).split(' ')[0] : '-'}
                  </Text>
                    <Text style={styles.insightLabel}>Activity</Text>
                </View>
              </View>

                {personalizedHydration.insights.length > 0 && (
                  <View style={styles.insightTip}>
                    <Text style={styles.insightTipText}>
                      {personalizedHydration.insights[0]}
                </Text>
              </View>
                )}
            </View>
            </View>
        )}

        {/* Leaderboard Preview */}
        {selectedGroup && leaderboard.length > 0 && (
            <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Leaderboard</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('compete' as never)}
                  style={styles.seeAllButton}
              >
                  <Text style={styles.seeAllText}>See All</Text>
                  <ChevronRight size={14} color={colors.accent} />
              </TouchableOpacity>
            </View>

              <View style={styles.card}>
              {leaderboard.slice(0, 3).map((entry, index) => (
                <View
                  key={entry.user.id}
                  style={[
                    styles.leaderboardRow,
                      index < Math.min(leaderboard.length, 3) - 1 && styles.leaderboardRowBorder,
                  ]}
                >
                    <View style={[styles.rankBadge, { backgroundColor: `${getRankColor(entry.rank)}20` }]}>
                    {entry.rank === 1 ? (
                      <Crown size={14} color={getRankColor(entry.rank)} />
                    ) : (
                        <Text style={[styles.rankText, { color: getRankColor(entry.rank) }]}>
                        {entry.rank}
                      </Text>
                    )}
                  </View>

                    <View style={[styles.avatar, entry.isCurrentUser && styles.avatarCurrent]}>
                    <Text style={styles.avatarText}>
                      {entry.user.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.userInfo}>
                      <Text style={[styles.userName, entry.isCurrentUser && styles.userNameCurrent]}>
                      {entry.user.name}
                      {entry.isCurrentUser && ' (You)'}
                    </Text>
                    <Text style={styles.winCount}>
                      {entry.winCount} {entry.winCount === 1 ? 'win' : 'wins'}
                    </Text>
                  </View>

                    <View style={styles.totalContainer}>
                    <Text style={styles.weeklyTotal}>{entry.weeklyTotal}</Text>
                      <Text style={styles.weeklyUnit}>ml</Text>
                  </View>
                </View>
              ))}
            </View>
            </View>
        )}

          {/* Today's Entries */}
          <View style={styles.section}>
          <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Today's Entries</Text>
            <Text style={styles.entryCount}>
              {todayEntries.length} {todayEntries.length === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          {todayEntries.length === 0 ? (
            <View style={styles.emptyCard}>
                <Inbox size={32} color={colors.textTertiary} />
              <Text style={styles.emptyTitle}>No entries yet</Text>
                <Text style={styles.emptySubtitle}>Start logging your water intake</Text>
                <TouchableOpacity style={styles.addButton} onPress={handleProgressTap}>
                  <Plus size={16} color="#FFFFFF" />
                  <Text style={styles.addButtonText}>Add first entry</Text>
              </TouchableOpacity>
            </View>
          ) : (
              <View style={styles.card}>
                {todayEntries.slice(0, 5).map((entry, index) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.entryRow,
                      index < Math.min(todayEntries.length, 5) - 1 && styles.entryRowBorder,
                    ]}
                  >
                    <View style={styles.entryIcon}>
                      <Droplets size={16} color={colors.accent} />
                  </View>
                  <View style={styles.entryInfo}>
                    <Text style={styles.entryAmount}>+{entry.amount} ml</Text>
                    {entry.note && (
                        <Text style={styles.entryNote} numberOfLines={1}>{entry.note}</Text>
                    )}
                  </View>
                    <Text style={styles.entryTime}>{DateUtils.formatTime(entry.loggedAt)}</Text>
                </View>
              ))}

              {todayEntries.length > 5 && (
                  <View style={styles.moreEntries}>
                    <Text style={styles.moreEntriesText}>
                    +{todayEntries.length - 5} more entries
                  </Text>
                  </View>
              )}
            </View>
          )}
          </View>

          <View style={{ height: 100 }} />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof import('../../core/theme/useColors').useColors>) =>
  StyleSheet.create({
  container: {
    flex: 1,
      backgroundColor: colors.backgroundSecondary,
  },
  scrollContent: {
      paddingHorizontal: AppSizes.md,
  },

    // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
      paddingTop: AppSizes.sm,
      marginBottom: AppSizes.lg,
  },
  greetingSubtitle: {
    fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      marginBottom: 2,
  },
  greetingTitle: {
    fontSize: AppSizes.fontXxxl,
    fontWeight: '700',
      color: colors.textPrimary,
  },
    dateBadge: {
      backgroundColor: colors.surface,
    paddingHorizontal: AppSizes.md,
    paddingVertical: AppSizes.sm,
    borderRadius: AppSizes.radiusFull,
  },
  dateText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    fontWeight: '500',
  },

    // Progress Card
    progressCard: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      marginBottom: AppSizes.lg,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
  },
    progressCardContent: {
      flexDirection: 'row',
    padding: AppSizes.lg,
  },
    progressRingSection: {
    position: 'relative',
    justifyContent: 'center',
      alignItems: 'center',
  },
    progressTextContainer: {
    position: 'absolute',
      justifyContent: 'center',
      alignItems: 'center',
  },
  progressPercentage: {
      fontSize: 22,
    fontWeight: '700',
      color: colors.textPrimary,
  },
    progressDetails: {
      flex: 1,
      marginLeft: AppSizes.lg,
      justifyContent: 'center',
    },
    progressMotivation: {
      fontSize: AppSizes.fontLg,
    fontWeight: '600',
      color: colors.textPrimary,
      marginBottom: AppSizes.sm,
  },
    progressStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: AppSizes.md,
  },
    progressStat: {
    flex: 1,
  },
    progressStatValue: {
    fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: colors.textPrimary,
  },
    progressStatLabel: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      marginTop: 1,
  },
    progressStatDivider: {
    width: 1,
      height: 24,
      backgroundColor: colors.surfaceBorder,
      marginHorizontal: AppSizes.md,
  },
    logButton: {
    flexDirection: 'row',
    alignItems: 'center',
      gap: AppSizes.xs,
  },
    logButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.accent,
      fontWeight: '500',
  },

  // Sections
  section: {
      marginBottom: AppSizes.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
      marginBottom: AppSizes.sm,
      paddingHorizontal: AppSizes.xs,
  },
  sectionTitle: {
      fontSize: AppSizes.fontXl,
    fontWeight: '600',
      color: colors.textPrimary,
      marginBottom: AppSizes.sm,
      paddingHorizontal: AppSizes.xs,
  },
    seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
    seeAllText: {
      fontSize: AppSizes.fontMd,
      color: colors.accent,
  },
  entryCount: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },

    // Card
    card: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
  },

    // Insights
    insightRow: {
      flexDirection: 'row',
    padding: AppSizes.md,
  },
    insightItem: {
    flex: 1,
    alignItems: 'center',
  },
    insightIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
      marginBottom: AppSizes.sm,
  },
    insightValue: {
      fontSize: AppSizes.fontMd,
      fontWeight: '600',
      color: colors.textPrimary,
  },
    insightLabel: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    marginTop: 2,
  },
    insightTip: {
      paddingHorizontal: AppSizes.md,
      paddingBottom: AppSizes.md,
    paddingTop: AppSizes.sm,
    borderTopWidth: 1,
      borderTopColor: colors.surfaceBorder,
  },
    insightTipText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 18,
  },

  // Leaderboard
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: AppSizes.md,
  },
  leaderboardRowBorder: {
    borderBottomWidth: 1,
      borderBottomColor: colors.surfaceBorder,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: AppSizes.fontSm,
    fontWeight: '700',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
      backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: AppSizes.sm,
  },
    avatarCurrent: {
      backgroundColor: colors.accentMuted,
  },
  avatarText: {
      fontSize: AppSizes.fontMd,
    fontWeight: '600',
      color: colors.textPrimary,
  },
  userInfo: {
    flex: 1,
    marginLeft: AppSizes.sm,
  },
  userName: {
      fontSize: AppSizes.fontMd,
    fontWeight: '500',
      color: colors.textPrimary,
  },
    userNameCurrent: {
      color: colors.accent,
    fontWeight: '600',
  },
  winCount: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      marginTop: 1,
  },
    totalContainer: {
    alignItems: 'flex-end',
  },
  weeklyTotal: {
      fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: colors.accent,
  },
    weeklyUnit: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },

  // Empty State
  emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
    padding: AppSizes.xl,
    alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
  },
  emptyTitle: {
      fontSize: AppSizes.fontLg,
    fontWeight: '600',
      color: colors.textPrimary,
      marginTop: AppSizes.md,
  },
    emptySubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      marginTop: AppSizes.xs,
    marginBottom: AppSizes.lg,
  },
    addButton: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.accent,
    paddingHorizontal: AppSizes.lg,
    paddingVertical: AppSizes.sm,
    borderRadius: AppSizes.radiusFull,
    gap: AppSizes.sm,
  },
    addButtonText: {
      fontSize: AppSizes.fontMd,
    fontWeight: '600',
      color: '#FFFFFF',
  },

    // Entry Rows
    entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: AppSizes.md,
  },
    entryRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.surfaceBorder,
    },
    entryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
      backgroundColor: colors.accentMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  entryInfo: {
    flex: 1,
    marginLeft: AppSizes.md,
  },
  entryAmount: {
    fontSize: AppSizes.fontMd,
    fontWeight: '600',
      color: colors.textPrimary,
  },
  entryNote: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      marginTop: 1,
  },
  entryTime: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },
    moreEntries: {
      padding: AppSizes.md,
      borderTopWidth: 1,
      borderTopColor: colors.surfaceBorder,
    alignItems: 'center',
  },
    moreEntriesText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },
});
