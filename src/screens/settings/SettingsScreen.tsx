import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Droplets, Users, ChevronRight, Moon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';

import { AppSizes } from '../../core/theme';
import { useColors } from '../../core/theme/useColors';
import { useUserStore } from '../../stores/userStore';
import { useChallengeStore } from '../../stores/challengeStore';
import { useGroupStore } from '../../stores/groupStore';
import { useThemeStore } from '../../stores/themeStore';

export function SettingsScreen() {
  const colors = useColors();
  const { user, updateName } = useUserStore();
  const { challenges, updateGoal, loadDailyProgress } = useChallengeStore();
  const { groups } = useGroupStore();
  const { colorScheme, toggleColorScheme } = useThemeStore();

  const [showEditName, setShowEditName] = useState(false);
  const [showEditGoal, setShowEditGoal] = useState(false);
  const [newName, setNewName] = useState(user?.name ?? '');
  const [newGoal, setNewGoal] = useState('');

  const challenge = challenges.length > 0 ? challenges[0] : null;
  const isDarkMode = colorScheme === 'dark';

  const handleSaveName = async () => {
    if (!newName.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateName(newName.trim());
    setShowEditName(false);
  };

  const handleSaveGoal = async () => {
    const goal = parseInt(newGoal, 10);
    if (!goal || goal <= 0 || !challenge) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateGoal(challenge.id, goal);
    await loadDailyProgress();
    setShowEditGoal(false);
    setNewGoal('');
  };

  const handleCopyInviteCode = async (code: string) => {
    await Clipboard.setStringAsync(code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', 'Invite code copied to clipboard');
  };

  const handleToggleDarkMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleColorScheme();
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text style={styles.title}>Settings</Text>

        {/* Profile Section */}
        <Text style={styles.sectionHeader}>PROFILE</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              setNewName(user?.name ?? '');
              setShowEditName(true);
            }}
          >
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() ?? '?'}</Text>
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>{user?.name ?? 'User'}</Text>
              <Text style={styles.rowSubtitle}>Tap to edit</Text>
            </View>
            <ChevronRight size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Appearance Section */}
        <Text style={styles.sectionHeader}>APPEARANCE</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.iconContainer, { backgroundColor: colors.infoMuted }]}>
              <Moon size={20} color={colors.info} />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Dark Mode</Text>
              <Text style={styles.rowSubtitle}>{isDarkMode ? 'On' : 'Off'}</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={handleToggleDarkMode}
              trackColor={{ false: colors.surfaceBorder, true: colors.accent }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={colors.surfaceBorder}
            />
          </View>
        </View>

        {/* Hydration Section */}
        {challenge && (
          <>
            <Text style={styles.sectionHeader}>HYDRATION</Text>
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                setNewGoal(challenge.dailyGoal.toString());
                setShowEditGoal(true);
                }}
              >
                <View style={[styles.iconContainer, { backgroundColor: colors.accentMuted }]}>
                  <Droplets size={20} color={colors.accent} />
                </View>
                <View style={styles.rowContent}>
                  <Text style={styles.rowTitle}>Daily Goal</Text>
                  <Text style={styles.rowSubtitle}>{challenge.dailyGoal} ml/day</Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>
          </>
          )}

        {/* Groups Section */}
        <Text style={styles.sectionHeader}>GROUPS</Text>
        <View style={styles.card}>
          {groups.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyText}>No groups yet</Text>
            </View>
          ) : (
            groups.map((group, index) => (
              <TouchableOpacity
                key={group.id}
                style={[styles.row, index < groups.length - 1 && styles.rowBorder]}
                onPress={() => handleCopyInviteCode(group.inviteCode)}
              >
                <View style={[styles.iconContainer, { backgroundColor: colors.infoMuted }]}>
                  <Users size={20} color={colors.info} />
                </View>
                <View style={styles.rowContent}>
                  <Text style={styles.rowTitle}>{group.name}</Text>
                  <Text style={styles.rowSubtitle}>
                    {group.members.length} members • {group.inviteCode}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* About Section */}
        <Text style={styles.sectionHeader}>ABOUT</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.iconContainer, { backgroundColor: colors.accentMuted }]}>
              <Droplets size={20} color={colors.accent} />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Hydrate</Text>
              <Text style={styles.rowSubtitle}>Version 1.0.0</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Edit Name Dialog */}
      <Modal visible={showEditName} transparent animationType="fade" onRequestClose={() => setShowEditName(false)}>
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Edit Name</Text>
            <TextInput
              style={styles.dialogInput}
              placeholder="Your name"
              placeholderTextColor={colors.textTertiary}
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity style={styles.dialogButton} onPress={() => setShowEditName(false)}>
                <Text style={styles.dialogButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dialogButton, styles.dialogButtonPrimary]} onPress={handleSaveName}>
                <Text style={styles.dialogButtonTextPrimary}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Goal Dialog */}
      <Modal visible={showEditGoal} transparent animationType="fade" onRequestClose={() => setShowEditGoal(false)}>
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Daily Goal</Text>
            <View style={styles.goalInputContainer}>
              <TextInput
                style={styles.goalInput}
                placeholder="Amount"
                placeholderTextColor={colors.textTertiary}
                value={newGoal}
                onChangeText={setNewGoal}
                keyboardType="number-pad"
                autoFocus
              />
              <Text style={styles.goalSuffix}>ml</Text>
            </View>
            <View style={styles.dialogActions}>
              <TouchableOpacity style={styles.dialogButton} onPress={() => setShowEditGoal(false)}>
                <Text style={styles.dialogButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dialogButton, styles.dialogButtonPrimary]} onPress={handleSaveGoal}>
                <Text style={styles.dialogButtonTextPrimary}>Save</Text>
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
  scrollContent: {
      paddingHorizontal: AppSizes.md,
  },
  title: {
    fontSize: AppSizes.fontXxxl,
    fontWeight: '700',
      color: colors.textPrimary,
      paddingTop: AppSizes.sm,
    marginBottom: AppSizes.lg,
  },

    // Section Header
    sectionHeader: {
      fontSize: AppSizes.fontSm,
      fontWeight: '400',
      color: colors.textSecondary,
    marginBottom: AppSizes.sm,
      marginTop: AppSizes.md,
      marginLeft: AppSizes.md,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },

    // Card
    card: {
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },

    // Row
    row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: AppSizes.md,
      minHeight: 56,
    },
    rowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.surfaceBorder,
  },
    rowContent: {
    flex: 1,
      marginLeft: AppSizes.md,
  },
    rowTitle: {
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
  },
    rowSubtitle: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    marginTop: 2,
  },

    // Avatar
  avatarContainer: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.accentMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
      fontSize: AppSizes.fontXl,
    fontWeight: '600',
      color: colors.accent,
  },

    // Icon Container
  iconContainer: {
    width: 36,
    height: 36,
      borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },

    // Empty State
    emptyRow: {
    padding: AppSizes.lg,
    alignItems: 'center',
  },
  emptyText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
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
  goalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.backgroundSecondary,
    borderRadius: AppSizes.radiusMd,
    marginBottom: AppSizes.lg,
      paddingRight: AppSizes.md,
  },
  goalInput: {
    flex: 1,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      padding: AppSizes.md,
  },
  goalSuffix: {
      fontSize: AppSizes.fontLg,
      color: colors.textSecondary,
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
