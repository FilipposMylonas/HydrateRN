import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Trophy,
  Users,
  ChevronDown,
  UserPlus,
  LogIn,
  Plus,
  Check,
  Crown,
  Droplets,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';

import { AppSizes } from '../../core/theme';
import { useColors } from '../../core/theme/useColors';
import { useChallengeStore } from '../../stores/challengeStore';
import { useGroupStore } from '../../stores/groupStore';
import { DateUtils } from '../../core/utils/dateUtils';

export function LeaderboardScreen() {
  const colors = useColors();
  const challenges = useChallengeStore((s) => s.challenges);
  const {
    groups,
    selectedGroup,
    leaderboard,
    isLoading,
    loadGroups,
    loadLeaderboard,
    selectGroup,
    createGroup,
    joinGroup,
  } = useGroupStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showGroupSelector, setShowGroupSelector] = useState(false);
  const [showOptionsSheet, setShowOptionsSheet] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const challenge = challenges.length > 0 ? challenges[0] : null;

  useEffect(() => {
    if (challenge && selectedGroup) {
      loadLeaderboard(challenge.id);
    }
  }, [challenge, selectedGroup]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (challenge) {
      await loadLeaderboard(challenge.id);
    }
    setRefreshing(false);
  }, [challenge]);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const success = await createGroup(newGroupName.trim());
    if (success) {
      setShowCreateDialog(false);
      setNewGroupName('');
    } else {
      Alert.alert('Error', 'Failed to create group');
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Error', 'Please enter an invite code');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const success = await joinGroup(inviteCode.trim());
    if (success) {
      setShowJoinDialog(false);
      setInviteCode('');
      // Reload leaderboard if challenge exists
      if (challenge) {
        await loadLeaderboard(challenge.id);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success!', 'You\'ve joined the group');
    } else {
      Alert.alert('Error', 'Invalid invite code. Try "HYDRATE"');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleCopyInviteCode = async () => {
    if (selectedGroup) {
      await Clipboard.setStringAsync(selectedGroup.inviteCode);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied!', 'Invite code copied to clipboard');
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return '#FFD700';
      case 2:
        return '#C0C0C0';
      case 3:
        return '#CD7F32';
      default:
        return colors.textTertiary;
    }
  };

  const styles = createStyles(colors);

  const renderGroupButton = () => {
    if (groups.length === 0) return null;

    return (
      <TouchableOpacity style={styles.groupButton} onPress={() => setShowGroupSelector(true)}>
        <Users size={16} color={colors.textSecondary} />
        <Text style={styles.groupButtonText} numberOfLines={1}>
          {selectedGroup?.name ?? 'Select'}
        </Text>
        <ChevronDown size={14} color={colors.textTertiary} />
      </TouchableOpacity>
    );
  };

  const renderNoGroupState = () => (
    <View style={styles.noGroupContainer}>
      <View style={styles.noGroupIcon}>
        <Users size={48} color={colors.textTertiary} />
      </View>
      <Text style={styles.noGroupTitle}>No group selected</Text>
      <Text style={styles.noGroupSubtitle}>Create or join a group to compete with friends</Text>
      <View style={styles.noGroupActions}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowJoinDialog(true)}>
          <LogIn size={18} color={colors.accent} />
          <Text style={styles.actionButtonText}>Join Group</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonPrimary]}
          onPress={() => setShowCreateDialog(true)}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>Create Group</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderLeaderboard = () => {
    if (leaderboard.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Droplets size={48} color={colors.textTertiary} />
          </View>
          <Text style={styles.emptyTitle}>No data yet</Text>
          <Text style={styles.emptySubtitle}>Start logging water to see rankings</Text>
        </View>
      );
    }

    return (
      <ScrollView
        contentContainerStyle={styles.leaderboardContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        <View style={styles.card}>
          {leaderboard.map((entry, index) => (
            <View
              key={entry.user.id}
              style={[styles.leaderboardRow, index < leaderboard.length - 1 && styles.leaderboardRowBorder]}
            >
              <View style={[styles.rankBadge, { backgroundColor: `${getRankColor(entry.rank)}20` }]}>
                {entry.rank === 1 ? (
                  <Crown size={14} color={getRankColor(entry.rank)} />
                ) : (
                  <Text style={[styles.rankText, { color: getRankColor(entry.rank) }]}>{entry.rank}</Text>
                )}
              </View>

              <View style={[styles.avatar, entry.isCurrentUser && styles.avatarCurrent]}>
                <Text style={styles.avatarText}>{entry.user.name.charAt(0).toUpperCase()}</Text>
              </View>

              <View style={styles.userInfo}>
                <Text style={[styles.userName, entry.isCurrentUser && styles.userNameCurrent]}>
                  {entry.user.name}
                  {entry.isCurrentUser && ' (You)'}
                </Text>
                {entry.winCount > 0 && (
                  <View style={styles.winRow}>
                    <Trophy size={12} color={colors.warning} />
                    <Text style={styles.winText}>{entry.winCount} wins</Text>
                  </View>
                )}
              </View>

              <View style={styles.totalContainer}>
                <Text style={styles.weeklyTotal}>{entry.weeklyTotal}</Text>
                <Text style={styles.unitText}>ml</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Compete</Text>
        {renderGroupButton()}
      </View>

      {/* Week Info */}
      <View style={styles.weekCard}>
        <View style={styles.weekIconContainer}>
          <Trophy size={20} color={colors.warning} />
        </View>
        <View style={styles.weekInfo}>
          <Text style={styles.weekTitle}>Week {DateUtils.getWeekNumber(new Date())}</Text>
          <Text style={styles.weekRange}>{DateUtils.getWeekRangeString(DateUtils.weekStart)}</Text>
        </View>
        <View style={styles.activeTag}>
          <Text style={styles.activeTagText}>Active</Text>
        </View>
      </View>

      {/* Content */}
      {!selectedGroup ? renderNoGroupState() : renderLeaderboard()}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowOptionsSheet(true)}>
        <UserPlus size={22} color={colors.accent} />
      </TouchableOpacity>

      {/* Group Selector Modal */}
      <Modal visible={showGroupSelector} transparent animationType="slide" onRequestClose={() => setShowGroupSelector(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowGroupSelector(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select Group</Text>
            {groups.map((group) => (
              <TouchableOpacity
                key={group.id}
                style={styles.groupOption}
                onPress={() => {
                  selectGroup(group);
                  setShowGroupSelector(false);
                }}
              >
                <View style={styles.groupOptionIcon}>
                  <Users size={20} color={selectedGroup?.id === group.id ? colors.accent : colors.textSecondary} />
                </View>
                <Text style={[styles.groupOptionText, selectedGroup?.id === group.id && styles.groupOptionTextActive]}>
                  {group.name}
                </Text>
                {selectedGroup?.id === group.id && <Check size={20} color={colors.accent} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Options Modal */}
      <Modal visible={showOptionsSheet} transparent animationType="slide" onRequestClose={() => setShowOptionsSheet(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowOptionsSheet(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => {
                setShowOptionsSheet(false);
                setShowCreateDialog(true);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.accentMuted }]}>
                <Plus size={20} color={colors.accent} />
              </View>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Create Group</Text>
                <Text style={styles.optionSubtitle}>Start a new hydration group</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => {
                setShowOptionsSheet(false);
                setShowJoinDialog(true);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.infoMuted }]}>
                <LogIn size={20} color={colors.info} />
              </View>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Join Group</Text>
                <Text style={styles.optionSubtitle}>Enter invite code</Text>
              </View>
            </TouchableOpacity>
            {selectedGroup && (
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => {
                  setShowOptionsSheet(false);
                  handleCopyInviteCode();
                }}
              >
                <View style={[styles.optionIcon, { backgroundColor: colors.successMuted }]}>
                  <Users size={20} color={colors.success} />
                </View>
                <View style={styles.optionInfo}>
                  <Text style={styles.optionTitle}>Share Invite Code</Text>
                  <Text style={styles.optionSubtitle}>{selectedGroup.inviteCode}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Create Dialog */}
      <Modal visible={showCreateDialog} transparent animationType="fade" onRequestClose={() => setShowCreateDialog(false)}>
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Create Group</Text>
            <TextInput
              style={styles.dialogInput}
              placeholder="Group name"
              placeholderTextColor={colors.textTertiary}
              value={newGroupName}
              onChangeText={setNewGroupName}
              autoFocus
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity style={styles.dialogButton} onPress={() => setShowCreateDialog(false)}>
                <Text style={styles.dialogButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dialogButton, styles.dialogButtonPrimary]} onPress={handleCreateGroup}>
                <Text style={styles.dialogButtonTextPrimary}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Join Dialog */}
      <Modal visible={showJoinDialog} transparent animationType="fade" onRequestClose={() => setShowJoinDialog(false)}>
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Join Group</Text>
            <TextInput
              style={styles.dialogInput}
              placeholder="Invite code"
              placeholderTextColor={colors.textTertiary}
              value={inviteCode}
              onChangeText={setInviteCode}
              autoCapitalize="characters"
              autoFocus
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity style={styles.dialogButton} onPress={() => setShowJoinDialog(false)}>
                <Text style={styles.dialogButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dialogButton, styles.dialogButtonPrimary]} onPress={handleJoinGroup}>
                <Text style={styles.dialogButtonTextPrimary}>Join</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof import('../../core/theme/useColors').useColors>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.backgroundSecondary,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: AppSizes.md,
      paddingTop: AppSizes.sm,
      paddingBottom: AppSizes.md,
    },
    title: {
      fontSize: AppSizes.fontXxxl,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    groupButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusFull,
      paddingHorizontal: AppSizes.md,
      paddingVertical: AppSizes.sm,
      gap: AppSizes.sm,
      maxWidth: 150,
    },
    groupButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.textPrimary,
      flex: 1,
    },
    weekCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      padding: AppSizes.md,
      marginHorizontal: AppSizes.md,
      marginBottom: AppSizes.md,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
    },
    weekIconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.warningMuted,
      justifyContent: 'center',
      alignItems: 'center',
    },
    weekInfo: {
      flex: 1,
      marginLeft: AppSizes.md,
    },
    weekTitle: {
      fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    weekRange: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
      marginTop: 2,
    },
    activeTag: {
      backgroundColor: colors.successMuted,
      borderRadius: AppSizes.radiusFull,
      paddingHorizontal: AppSizes.sm,
      paddingVertical: AppSizes.xs,
    },
    activeTagText: {
      fontSize: AppSizes.fontSm,
      fontWeight: '600',
      color: colors.success,
    },

    // No Group State
    noGroupContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: AppSizes.xl,
    },
    noGroupIcon: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: AppSizes.lg,
    },
    noGroupTitle: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    noGroupSubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      textAlign: 'center',
      marginTop: AppSizes.xs,
    },
    noGroupActions: {
      flexDirection: 'row',
      gap: AppSizes.md,
      marginTop: AppSizes.xl,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: AppSizes.lg,
      paddingVertical: AppSizes.md,
      borderRadius: AppSizes.radiusMd,
      backgroundColor: colors.surface,
      gap: AppSizes.sm,
    },
    actionButtonPrimary: {
      backgroundColor: colors.accent,
    },
    actionButtonText: {
      fontSize: AppSizes.fontMd,
      fontWeight: '600',
      color: colors.accent,
    },
    actionButtonTextPrimary: {
      color: '#FFFFFF',
    },

    // Empty State
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: AppSizes.xl,
    },
    emptyIcon: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: AppSizes.lg,
    },
    emptyTitle: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    emptySubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      marginTop: AppSizes.xs,
    },

    // Leaderboard
    leaderboardContent: {
      paddingHorizontal: AppSizes.md,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
    },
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
      width: 30,
      height: 30,
      borderRadius: 15,
      justifyContent: 'center',
      alignItems: 'center',
    },
    rankText: {
      fontSize: AppSizes.fontMd,
      fontWeight: '700',
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.backgroundSecondary,
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: AppSizes.md,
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
      marginLeft: AppSizes.md,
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
    winRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: AppSizes.xs,
      marginTop: 2,
    },
    winText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    },
    totalContainer: {
      alignItems: 'flex-end',
    },
    weeklyTotal: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.accent,
    },
    unitText: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    },

    // FAB
    fab: {
      position: 'absolute',
      right: AppSizes.md,
      bottom: 100,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },

    // Modals
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.3)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: AppSizes.radiusXl,
      borderTopRightRadius: AppSizes.radiusXl,
      paddingBottom: 40,
    },
    modalHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.surfaceBorder,
      alignSelf: 'center',
      marginTop: AppSizes.sm,
      marginBottom: AppSizes.md,
    },
    modalTitle: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: AppSizes.md,
    },
    groupOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: AppSizes.lg,
      paddingVertical: AppSizes.md,
    },
    groupOptionIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.backgroundSecondary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    groupOptionText: {
      flex: 1,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      marginLeft: AppSizes.md,
    },
    groupOptionTextActive: {
      color: colors.accent,
      fontWeight: '600',
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: AppSizes.lg,
      paddingVertical: AppSizes.md,
    },
    optionIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
    },
    optionInfo: {
      flex: 1,
      marginLeft: AppSizes.md,
    },
    optionTitle: {
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      fontWeight: '500',
    },
    optionSubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      marginTop: 2,
    },

    // Dialog
    dialogOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.3)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: AppSizes.lg,
    },
    dialog: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
      padding: AppSizes.lg,
    },
    dialogTitle: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.textPrimary,
      marginBottom: AppSizes.md,
    },
    dialogInput: {
      backgroundColor: colors.backgroundSecondary,
      borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      marginBottom: AppSizes.lg,
    },
    dialogActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: AppSizes.sm,
    },
    dialogButton: {
      paddingHorizontal: AppSizes.lg,
      paddingVertical: AppSizes.sm,
      borderRadius: AppSizes.radiusMd,
    },
    dialogButtonPrimary: {
      backgroundColor: colors.accent,
    },
    dialogButtonText: {
      fontSize: AppSizes.fontLg,
      color: colors.textSecondary,
    },
    dialogButtonTextPrimary: {
      fontSize: AppSizes.fontLg,
      color: '#FFFFFF',
      fontWeight: '600',
    },
  });
