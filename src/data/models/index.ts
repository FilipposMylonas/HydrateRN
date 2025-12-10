/**
 * Domain model for Challenge
 */
export interface ChallengeModel {
  id: number;
  typeId: string;
  name: string;
  icon: string;
  color: string;
  unit: string;
  dailyGoal: number;
  isActive: boolean;
  isCustom: boolean;
  createdAt: Date;
}

/**
 * Model for daily progress
 */
export interface DailyProgress {
  challenge: ChallengeModel;
  currentAmount: number;
  dailyGoal: number;
  percentage: number;
}

/**
 * Model for entry
 */
export interface EntryModel {
  id: number;
  userId: number;
  challengeId: number;
  amount: number;
  photoPath?: string;
  note?: string;
  loggedAt: Date;
  challenge?: ChallengeModel;
}

/**
 * Model for user
 */
export interface UserModel {
  id: number;
  name: string;
  email?: string;
  avatarUrl?: string;
  createdAt: Date;
}

/**
 * Model for friend group
 */
export interface FriendGroupModel {
  id: number;
  name: string;
  inviteCode: string;
  createdBy: number;
  createdAt: Date;
  members: UserModel[];
}

/**
 * Model for leaderboard entry
 */
export interface LeaderboardEntry {
  rank: number;
  user: UserModel;
  weeklyTotal: number;
  winCount: number;
  isCurrentUser: boolean;
}

/**
 * Model for weekly result
 */
export interface WeeklyResultModel {
  id: number;
  groupId: number;
  challengeId: number;
  winner: UserModel;
  weekNumber: number;
  year: number;
  totalAmount: number;
  calculatedAt: Date;
}

/**
 * Bottle preset for scan feature
 */
export interface BottlePreset {
  id: 'small' | 'medium' | 'large' | 'custom';
  label: string;
  volumeMl: number;
  displayVolume: string;
}

/**
 * Bottle settings state
 */
export interface BottleSettings {
  volumeMl: number | null;
  presetId: 'small' | 'medium' | 'large' | 'custom' | null;
  hasBeenSet: boolean;
}

/**
 * Available bottle presets (3 standard sizes + custom)
 */
export const bottlePresets: BottlePreset[] = [
  { id: 'small', label: 'Small', volumeMl: 330, displayVolume: '0.33L' },
  { id: 'medium', label: 'Medium', volumeMl: 500, displayVolume: '0.5L' },
  { id: 'large', label: 'Large', volumeMl: 1500, displayVolume: '1.5L' },
];

/**
 * Scan result from fill detection
 */
export interface ScanResult {
  fillRatio: number;
  estimatedMl: number;
  confidence: number;
  boundingBox?: { x: number; y: number; width: number; height: number };
}


